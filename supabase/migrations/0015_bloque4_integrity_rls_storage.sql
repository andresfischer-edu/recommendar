-- ==============================================================================
-- RECOMMEND.AR — 0015: INTEGRIDAD DE REPUTACIÓN, RLS, DERECHO AL OLVIDO Y STORAGE
-- Actualización incremental idempotente (Bloque 4).
--
-- Qué hace:
--   1) Crea `privacy_deletion_requests` con RLS estricto (acceso solo service_role).
--   2) Corrige políticas invertidas y agrega índice único en `user_connections`
--      usando `public.is_connection_owner(user_id)`.
--   3) Endurece RLS de `premium_requests` (solo lectura del dueño; sin UPDATE cliente).
--   4) Endurece `endorsements` (constraint anti auto-voto, índice único por votante,
--      clampeo de puntajes y validación server-side en trigger SECURITY DEFINER)
--      y calcula `role_metrics` en SQL mediante triggers SECURITY DEFINER.
--   5) Provisiona buckets `avatars` (público) y `verification-docs` (privado) y
--      sus políticas de `storage.objects`.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. TABLA privacy_deletion_requests (DERECHO AL OLVIDO / LEY 25.326)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS privacy_deletion_requests (
    id TEXT PRIMARY KEY,
    ticket_ref VARCHAR(32) NOT NULL UNIQUE,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    profile_url_or_dni_hash TEXT NOT NULL,
    target_person_id TEXT REFERENCES persons(id) ON DELETE SET NULL,
    reason TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved_deleted' | 'rejected'
    resolved_by TEXT,
    resolved_at TIMESTAMPTZ,
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_privacy_deletion_requests_status
  ON privacy_deletion_requests(status, created_at DESC);

ALTER TABLE privacy_deletion_requests ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. CORRECCIÓN DE RLS E ÍNDICE ÚNICO EN user_connections
-- ------------------------------------------------------------------------------
DELETE FROM user_connections WHERE user_id = person_id;

DELETE FROM user_connections a
USING user_connections b
WHERE a.user_id = b.user_id
  AND a.person_id = b.person_id
  AND (
    b.created_at > a.created_at
    OR (b.created_at = a.created_at AND b.id > a.id)
  );

CREATE UNIQUE INDEX IF NOT EXISTS uq_user_connections_user_person
  ON user_connections(user_id, person_id);

CREATE OR REPLACE FUNCTION public.is_connection_owner(target_user_id TEXT)
RETURNS boolean AS $$
  SELECT auth.uid() IS NOT NULL AND (
    target_user_id = auth.uid()::text
    OR public.is_person_owner(target_user_id)
  );
$$ LANGUAGE sql STABLE;

DROP POLICY IF EXISTS "Owner read on user_connections" ON user_connections;
DROP POLICY IF EXISTS "Insert own user_connections" ON user_connections;
DROP POLICY IF EXISTS "Update own user_connections" ON user_connections;
DROP POLICY IF EXISTS "Delete own user_connections" ON user_connections;

CREATE POLICY "Owner read on user_connections" ON user_connections
  FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id));

CREATE POLICY "Insert own user_connections" ON user_connections
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_connection_owner(user_id)
    AND user_id <> person_id
  );

CREATE POLICY "Update own user_connections" ON user_connections
  FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id))
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_connection_owner(user_id)
    AND user_id <> person_id
  );

CREATE POLICY "Delete own user_connections" ON user_connections
  FOR DELETE USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id));

-- ------------------------------------------------------------------------------
-- 3. ENDURECIMIENTO DE RLS EN premium_requests
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated read on premium_requests" ON premium_requests;
DROP POLICY IF EXISTS "Admin update premium_requests" ON premium_requests;
DROP POLICY IF EXISTS "Owner read on premium_requests" ON premium_requests;
DROP POLICY IF EXISTS "Insert own premium_requests" ON premium_requests;

CREATE POLICY "Owner read on premium_requests" ON premium_requests
  FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));

CREATE POLICY "Insert own premium_requests" ON premium_requests
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND public.is_person_owner(person_id)
    AND COALESCE(status, 'pending') = 'pending'
  );

-- ------------------------------------------------------------------------------
-- 4. INTEGRIDAD DE endorsements Y CÁLCULO SECURITY DEFINER DE role_metrics
-- ------------------------------------------------------------------------------
DELETE FROM endorsements
WHERE voter_person_id IS NOT NULL AND voter_person_id = person_id;

DELETE FROM endorsements a
USING endorsements b
WHERE a.voter_person_id IS NOT NULL
  AND a.voter_person_id = b.voter_person_id
  AND a.person_id = b.person_id
  AND a.profession_id = b.profession_id
  AND (
    b.created_at > a.created_at
    OR (b.created_at = a.created_at AND b.id > a.id)
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_endorsements_no_self_vote'
  ) THEN
    ALTER TABLE endorsements
      ADD CONSTRAINT chk_endorsements_no_self_vote
      CHECK (voter_person_id IS NULL OR voter_person_id <> person_id);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_endorsements_voter_person_prof
  ON endorsements(voter_person_id, person_id, profession_id)
  WHERE voter_person_id IS NOT NULL;

DELETE FROM role_metrics a
USING role_metrics b
WHERE a.person_id = b.person_id
  AND a.profession_id = b.profession_id
  AND (
    b.updated_at > a.updated_at
    OR (b.updated_at = a.updated_at AND b.id < a.id)
  );

CREATE UNIQUE INDEX IF NOT EXISTS uq_role_metrics_person_prof
  ON role_metrics(person_id, profession_id);

CREATE OR REPLACE FUNCTION public._clamp_score_val(v JSONB)
RETURNS INT AS $$
DECLARE
  txt TEXT;
  n NUMERIC;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) NOT IN ('number', 'string') THEN
    RETURN 75;
  END IF;
  txt := trim(both '"' from v::text);
  IF txt ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    n := txt::NUMERIC;
    IF n < 0 THEN RETURN 0; END IF;
    IF n > 100 THEN RETURN 100; END IF;
    RETURN ROUND(n)::INT;
  END IF;
  RETURN 75;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.enforce_endorsement_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_apt_id TEXT;
  v_eval_req_id TEXT;
BEGIN
  IF NEW.voter_person_id IS NOT NULL AND NEW.voter_person_id = NEW.person_id THEN
    RAISE EXCEPTION 'Auto-endorsement forbidden';
  END IF;

  IF NEW.scores IS NULL OR jsonb_typeof(NEW.scores) <> 'object' THEN
    NEW.scores := '{}'::jsonb;
  END IF;

  NEW.scores := jsonb_build_object(
    'punctuality', public._clamp_score_val(NEW.scores -> 'punctuality'),
    'communication', public._clamp_score_val(NEW.scores -> 'communication'),
    'price_quality', public._clamp_score_val(NEW.scores -> 'price_quality'),
    'effectiveness', public._clamp_score_val(NEW.scores -> 'effectiveness'),
    'treatment', public._clamp_score_val(NEW.scores -> 'treatment'),
    'transparency', public._clamp_score_val(NEW.scores -> 'transparency'),
    'expertise', public._clamp_score_val(NEW.scores -> 'expertise'),
    'availability', public._clamp_score_val(NEW.scores -> 'availability'),
    'organization', public._clamp_score_val(NEW.scores -> 'organization'),
    'retention', public._clamp_score_val(NEW.scores -> 'retention')
  );

  -- Si la escritura viene directamente de un cliente autenticado, el servidor SQL
  -- recalcula de forma autoritativa el respaldo (Camino A o Camino B).
  IF auth.uid() IS NOT NULL THEN
    IF NEW.voter_person_id IS NULL OR NOT public.is_person_owner(NEW.voter_person_id) THEN
      RAISE EXCEPTION 'Voter ownership required';
    END IF;

    SELECT a.id INTO v_apt_id
    FROM public.appointment_requests a
    WHERE a.professional_person_id = NEW.person_id
      AND a.requester_person_id = NEW.voter_person_id
      AND a.status IN ('approved', 'completed')
    ORDER BY a.created_at DESC
    LIMIT 1;

    IF v_apt_id IS NOT NULL THEN
      NEW.verification_source := 'appointment';
      NEW.appointment_id := v_apt_id;
      NEW.evaluation_request_id := NULL;
      NEW.counts_toward_trust_score := true;
    ELSE
      SELECT er.id INTO v_eval_req_id
      FROM public.evaluation_requests er
      WHERE er.status = 'confirmed'
        AND (
          (er.requester_id = NEW.person_id AND (
            er.invited_evaluator_id = NEW.voter_person_id
            OR EXISTS (
              SELECT 1 FROM public.person_emails pe
              WHERE pe.person_id = NEW.voter_person_id
                AND lower(pe.email) = lower(COALESCE(er.invited_email, ''))
            )
          ))
          OR (er.requester_id = NEW.voter_person_id AND (
            er.invited_evaluator_id = NEW.person_id
            OR EXISTS (
              SELECT 1 FROM public.person_emails pe
              WHERE pe.person_id = NEW.person_id
                AND lower(pe.email) = lower(COALESCE(er.invited_email, ''))
            )
          ))
        )
      ORDER BY er.created_at DESC
      LIMIT 1;

      IF v_eval_req_id IS NOT NULL THEN
        NEW.verification_source := 'confirmed_relationship';
        NEW.evaluation_request_id := v_eval_req_id;
        NEW.appointment_id := NULL;
        NEW.counts_toward_trust_score := true;
      ELSE
        NEW.verification_source := 'none';
        NEW.counts_toward_trust_score := false;
        NEW.appointment_id := NULL;
        NEW.evaluation_request_id := NULL;
      END IF;
    END IF;
  ELSE
    NEW.counts_toward_trust_score := COALESCE(NEW.verification_source, 'none') IN ('appointment', 'confirmed_relationship');
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalculate_role_metrics_for(
  p_person_id TEXT,
  p_profession_id TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_metric_id TEXT;
  v_verif_level INT;
  v_verif_score INT;
  v_total INT := 0;
  v_verified INT := 0;
  v_unique INT := 0;
  v_would_pct NUMERIC(5, 2) := NULL;
  v_public_endorsers JSONB := '[]'::jsonb;

  v_avg_punct NUMERIC(4, 2) := 0;
  v_avg_comm NUMERIC(4, 2) := 0;
  v_avg_price NUMERIC(4, 2) := 0;
  v_avg_eff NUMERIC(4, 2) := 0;
  v_avg_treat NUMERIC(4, 2) := 0;
  v_avg_trans NUMERIC(4, 2) := 0;
  v_avg_exp NUMERIC(4, 2) := 0;
  v_avg_avail NUMERIC(4, 2) := 0;
  v_avg_org NUMERIC(4, 2) := 0;
  v_avg_ret NUMERIC(4, 2) := 0;

  v_dim_score NUMERIC := 0;
  v_vol_score INT := 0;
  v_rec_avg NUMERIC := 1.0;
  v_trust NUMERIC(5, 2) := 0;
  v_has_verified BOOLEAN := false;
  v_breakdown JSONB;
  v_top JSONB := '[]'::jsonb;
  v_bottom JSONB := '[]'::jsonb;
  v_c CONSTANT NUMERIC := 3.0;
  v_mu0 CONSTANT NUMERIC := 75.0;
BEGIN
  IF p_person_id IS NULL OR p_profession_id IS NULL THEN
    RETURN;
  END IF;

  SELECT rm.id INTO v_metric_id
  FROM public.role_metrics rm
  WHERE rm.person_id = p_person_id AND rm.profession_id = p_profession_id
  LIMIT 1;

  IF v_metric_id IS NULL THEN
    v_metric_id := 'rm_' || p_person_id || '_' || p_profession_id;
  END IF;

  SELECT COALESCE(p.verification_level, 1) INTO v_verif_level
  FROM public.persons p
  WHERE p.id = p_person_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_verif_score := CASE WHEN v_verif_level >= 2 THEN 100 WHEN v_verif_level = 1 THEN 70 ELSE 30 END;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (
      WHERE e.counts_toward_trust_score IS TRUE
         OR e.verification_source IN ('appointment', 'confirmed_relationship')
    ),
    COUNT(DISTINCT COALESCE(e.voter_person_id, 'anon:' || e.id)),
    CASE
      WHEN COUNT(*) FILTER (WHERE e.would_work_again IS NOT NULL) > 0
      THEN ROUND(
        (COUNT(*) FILTER (WHERE e.would_work_again IS TRUE))::NUMERIC * 100.0
        / (COUNT(*) FILTER (WHERE e.would_work_again IS NOT NULL))::NUMERIC
      )::NUMERIC(5, 2)
      ELSE NULL
    END
  INTO v_total, v_verified, v_unique, v_would_pct
  FROM public.endorsements e
  WHERE e.person_id = p_person_id AND e.profession_id = p_profession_id;

  IF v_total = 0 THEN
    v_breakdown := jsonb_build_object(
      'dimensions_score', 0,
      'volume_score', 0,
      'verification_score', v_verif_score,
      'verified_count', 0,
      'social_count', 0,
      'has_verified', false
    );

    INSERT INTO public.role_metrics (
      id, person_id, profession_id,
      avg_punctuality, avg_communication, avg_price_quality, avg_effectiveness,
      avg_treatment, avg_transparency, avg_expertise, avg_availability,
      avg_organization, avg_retention, trust_score, has_verified, breakdown,
      total_endorsements, verified_endorsements, unique_endorsers,
      would_work_again_pct, top_strengths, bottom_areas, public_endorsers, updated_at
    ) VALUES (
      v_metric_id, p_person_id, p_profession_id,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, v_breakdown,
      0, 0, 0, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, now()
    )
    ON CONFLICT (person_id, profession_id) DO UPDATE SET
      avg_punctuality = EXCLUDED.avg_punctuality,
      avg_communication = EXCLUDED.avg_communication,
      avg_price_quality = EXCLUDED.avg_price_quality,
      avg_effectiveness = EXCLUDED.avg_effectiveness,
      avg_treatment = EXCLUDED.avg_treatment,
      avg_transparency = EXCLUDED.avg_transparency,
      avg_expertise = EXCLUDED.avg_expertise,
      avg_availability = EXCLUDED.avg_availability,
      avg_organization = EXCLUDED.avg_organization,
      avg_retention = EXCLUDED.avg_retention,
      trust_score = EXCLUDED.trust_score,
      has_verified = EXCLUDED.has_verified,
      breakdown = EXCLUDED.breakdown,
      total_endorsements = EXCLUDED.total_endorsements,
      verified_endorsements = EXCLUDED.verified_endorsements,
      unique_endorsers = EXCLUDED.unique_endorsers,
      would_work_again_pct = EXCLUDED.would_work_again_pct,
      top_strengths = EXCLUDED.top_strengths,
      bottom_areas = EXCLUDED.bottom_areas,
      public_endorsers = EXCLUDED.public_endorsers,
      updated_at = now();
    RETURN;
  END IF;

  SELECT COALESCE(jsonb_agg(sub.obj ORDER BY sub.first_seen DESC), '[]'::jsonb)
  INTO v_public_endorsers
  FROM (
    SELECT
      p.id,
      MAX(e.created_at) AS first_seen,
      jsonb_build_object(
        'person_id', p.id,
        'first_name', p.first_name,
        'last_name', p.last_name,
        'avatar_url', p.avatar_url,
        'profile_url', '/es/p/' || p.slug
      ) AS obj
    FROM public.endorsements e
    JOIN public.persons p ON p.id = e.voter_person_id
    WHERE e.person_id = p_person_id
      AND e.profession_id = p_profession_id
      AND e.is_public IS TRUE
      AND e.voter_person_id IS NOT NULL
    GROUP BY p.id, p.first_name, p.last_name, p.avatar_url, p.slug
  ) sub;

  IF v_verified = 0 THEN
    SELECT
      ROUND(AVG(public._clamp_score_val(e.scores -> 'punctuality'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'communication'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'price_quality'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'effectiveness'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'treatment'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'transparency'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'expertise'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'availability'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'organization'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'retention'))::NUMERIC, 1)
    INTO
      v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff, v_avg_treat,
      v_avg_trans, v_avg_exp, v_avg_avail, v_avg_org, v_avg_ret
    FROM public.endorsements e
    WHERE e.person_id = p_person_id AND e.profession_id = p_profession_id;

    v_has_verified := false;
    v_trust := 0;
    v_breakdown := jsonb_build_object(
      'dimensions_score', 0,
      'volume_score', 0,
      'verification_score', v_verif_score,
      'verified_count', 0,
      'social_count', v_total,
      'has_verified', false
    );
  ELSE
    WITH weighted AS (
      SELECT
        GREATEST(
          0.70::NUMERIC,
          LEAST(
            1.0::NUMERIC,
            1.0::NUMERIC - (
              GREATEST(0.0::NUMERIC, EXTRACT(EPOCH FROM (now() - COALESCE(e.ended_at, e.created_at))) / 86400.0::NUMERIC)
              / 365.0::NUMERIC
            ) * 0.15::NUMERIC
          )
        ) AS w,
        public._clamp_score_val(e.scores -> 'punctuality')::NUMERIC AS punctuality,
        public._clamp_score_val(e.scores -> 'communication')::NUMERIC AS communication,
        public._clamp_score_val(e.scores -> 'price_quality')::NUMERIC AS price_quality,
        public._clamp_score_val(e.scores -> 'effectiveness')::NUMERIC AS effectiveness,
        public._clamp_score_val(e.scores -> 'treatment')::NUMERIC AS treatment,
        public._clamp_score_val(e.scores -> 'transparency')::NUMERIC AS transparency,
        public._clamp_score_val(e.scores -> 'expertise')::NUMERIC AS expertise,
        public._clamp_score_val(e.scores -> 'availability')::NUMERIC AS availability,
        public._clamp_score_val(e.scores -> 'organization')::NUMERIC AS organization,
        public._clamp_score_val(e.scores -> 'retention')::NUMERIC AS retention
      FROM public.endorsements e
      WHERE e.person_id = p_person_id
        AND e.profession_id = p_profession_id
        AND (e.counts_toward_trust_score IS TRUE OR e.verification_source IN ('appointment', 'confirmed_relationship'))
    ),
    agg AS (
      SELECT
        SUM(w) AS sw,
        AVG(w) AS avg_w,
        SUM(w * punctuality) AS spunct,
        SUM(w * communication) AS scomm,
        SUM(w * price_quality) AS sprice,
        SUM(w * effectiveness) AS seff,
        SUM(w * treatment) AS streat,
        SUM(w * transparency) AS strans,
        SUM(w * expertise) AS sexp,
        SUM(w * availability) AS savail,
        SUM(w * organization) AS sorg,
        SUM(w * retention) AS sret
      FROM weighted
    )
    SELECT
      ROUND(((v_c * v_mu0 + spunct) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + scomm) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sprice) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + seff) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + streat) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + strans) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sexp) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + savail) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sorg) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sret) / (v_c + sw))::NUMERIC, 1),
      avg_w
    INTO
      v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff, v_avg_treat,
      v_avg_trans, v_avg_exp, v_avg_avail, v_avg_org, v_avg_ret, v_rec_avg
    FROM agg;

    v_dim_score := (
      v_avg_punct + v_avg_comm + v_avg_price + v_avg_eff + v_avg_treat +
      v_avg_trans + v_avg_exp + v_avg_avail + v_avg_org + v_avg_ret
    ) / 10.0;
    v_vol_score := LEAST(100, ROUND(25.0 + 75.0 * LEAST(1.0::NUMERIC, v_verified::NUMERIC / 10.0::NUMERIC)))::INT;
    v_has_verified := true;
    v_trust := ROUND((0.70 * v_dim_score + 0.15 * v_vol_score + 0.15 * v_verif_score)::NUMERIC, 1);
    v_breakdown := jsonb_build_object(
      'dimensions_score', ROUND(v_dim_score, 1),
      'volume_score', v_vol_score,
      'verification_score', v_verif_score,
      'verified_count', v_verified,
      'social_count', GREATEST(0, v_total - v_verified),
      'has_verified', true,
      'recency_weight_avg', ROUND(v_rec_avg, 2)
    );
  END IF;

  WITH ranked(metric, label, avg_val) AS (
    VALUES
      ('punctuality', 'Puntualidad y Cumplimiento', v_avg_punct),
      ('communication', 'Claridad en la Comunicación', v_avg_comm),
      ('price_quality', 'Relación Precio / Calidad', v_avg_price),
      ('effectiveness', 'Efectividad y Resultados', v_avg_eff),
      ('treatment', 'Trato Humano y Empatía', v_avg_treat),
      ('transparency', 'Transparencia y Honestidad', v_avg_trans),
      ('expertise', 'Idoneidad y Conocimiento Técnico', v_avg_exp),
      ('availability', 'Disponibilidad y Accesibilidad', v_avg_avail),
      ('organization', 'Organización e Instalaciones', v_avg_org),
      ('retention', 'Fidelización y Recomendación', v_avg_ret)
  )
  SELECT
    COALESCE((SELECT jsonb_agg(jsonb_build_object('metric', t.metric, 'label', t.label, 'avg', t.avg_val) ORDER BY t.avg_val DESC, t.metric ASC) FROM (SELECT * FROM ranked ORDER BY avg_val DESC, metric ASC LIMIT 3) t), '[]'::jsonb),
    COALESCE((SELECT jsonb_agg(jsonb_build_object('metric', b.metric, 'label', b.label, 'avg', b.avg_val) ORDER BY b.avg_val ASC, b.metric DESC) FROM (SELECT * FROM ranked ORDER BY avg_val ASC, metric DESC LIMIT 2) b), '[]'::jsonb)
  INTO v_top, v_bottom;

  INSERT INTO public.role_metrics (
    id, person_id, profession_id,
    avg_punctuality, avg_communication, avg_price_quality, avg_effectiveness,
    avg_treatment, avg_transparency, avg_expertise, avg_availability,
    avg_organization, avg_retention, trust_score, has_verified, breakdown,
    total_endorsements, verified_endorsements, unique_endorsers,
    would_work_again_pct, top_strengths, bottom_areas, public_endorsers, updated_at
  ) VALUES (
    v_metric_id, p_person_id, p_profession_id,
    v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff,
    v_avg_treat, v_avg_trans, v_avg_exp, v_avg_avail,
    v_avg_org, v_avg_ret, v_trust, v_has_verified, v_breakdown,
    v_total, v_verified, v_unique,
    v_would_pct, v_top, v_bottom, v_public_endorsers, now()
  )
  ON CONFLICT (person_id, profession_id) DO UPDATE SET
    avg_punctuality = EXCLUDED.avg_punctuality,
    avg_communication = EXCLUDED.avg_communication,
    avg_price_quality = EXCLUDED.avg_price_quality,
    avg_effectiveness = EXCLUDED.avg_effectiveness,
    avg_treatment = EXCLUDED.avg_treatment,
    avg_transparency = EXCLUDED.avg_transparency,
    avg_expertise = EXCLUDED.avg_expertise,
    avg_availability = EXCLUDED.avg_availability,
    avg_organization = EXCLUDED.avg_organization,
    avg_retention = EXCLUDED.avg_retention,
    trust_score = EXCLUDED.trust_score,
    has_verified = EXCLUDED.has_verified,
    breakdown = EXCLUDED.breakdown,
    total_endorsements = EXCLUDED.total_endorsements,
    verified_endorsements = EXCLUDED.verified_endorsements,
    unique_endorsers = EXCLUDED.unique_endorsers,
    would_work_again_pct = EXCLUDED.would_work_again_pct,
    top_strengths = EXCLUDED.top_strengths,
    bottom_areas = EXCLUDED.bottom_areas,
    public_endorsers = EXCLUDED.public_endorsers,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_endorsements_recalc_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_role_metrics_for(OLD.person_id, OLD.profession_id);
    RETURN OLD;
  END IF;

  PERFORM public.recalculate_role_metrics_for(NEW.person_id, NEW.profession_id);

  IF TG_OP = 'UPDATE' AND (OLD.person_id IS DISTINCT FROM NEW.person_id OR OLD.profession_id IS DISTINCT FROM NEW.profession_id) THEN
    PERFORM public.recalculate_role_metrics_for(OLD.person_id, OLD.profession_id);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_persons_verif_recalc_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT DISTINCT profession_id FROM public.role_metrics WHERE person_id = NEW.id
    UNION
    SELECT DISTINCT profession_id FROM public.endorsements WHERE person_id = NEW.id
  LOOP
    PERFORM public.recalculate_role_metrics_for(NEW.id, r.profession_id);
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_endorsements_enforce_integrity ON public.endorsements;
CREATE TRIGGER trg_endorsements_enforce_integrity
  BEFORE INSERT OR UPDATE ON public.endorsements
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_endorsement_integrity();

DROP TRIGGER IF EXISTS trg_endorsements_recalc_metrics ON public.endorsements;
CREATE TRIGGER trg_endorsements_recalc_metrics
  AFTER INSERT OR UPDATE OR DELETE ON public.endorsements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_endorsements_recalc_metrics();

DROP TRIGGER IF EXISTS trg_persons_verif_recalc_metrics ON public.persons;
CREATE TRIGGER trg_persons_verif_recalc_metrics
  AFTER UPDATE OF verification_level ON public.persons
  FOR EACH ROW
  WHEN (OLD.verification_level IS DISTINCT FROM NEW.verification_level)
  EXECUTE FUNCTION public.trg_fn_persons_verif_recalc_metrics();

-- ------------------------------------------------------------------------------
-- 5. SUPABASE STORAGE: BUCKETS (avatars público, verification-docs privado)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('avatars', 'avatars', true)
    ON CONFLICT (id) DO UPDATE SET public = true;

    INSERT INTO storage.buckets (id, name, public)
    VALUES ('verification-docs', 'verification-docs', false)
    ON CONFLICT (id) DO UPDATE SET public = false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects';

    EXECUTE 'CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT USING (bucket_id = ''avatars'')';
    EXECUTE 'CREATE POLICY "avatars_owner_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "avatars_owner_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "avatars_owner_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';

    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_select" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_insert" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_update" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_delete" ON storage.objects';

    EXECUTE 'CREATE POLICY "verification_docs_owner_select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
  END IF;
END $$;
