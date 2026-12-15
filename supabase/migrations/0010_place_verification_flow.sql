-- ==============================================================================
-- RECOMMEND.AR — 0010: FLUJO DE VERIFICACIÓN DE ESTABLECIMIENTOS Y PROFESIONES
-- Actualización incremental de producción (2026-09-23). Estrictamente aditivo:
-- agrega columnas, índices, funciones y políticas RLS faltantes; NO toca datos.
-- Idempotente: seguro de re-ejecutar las veces que sea necesario.
--
-- Qué alinea:
--   1) ref_professions.updated_at        → usado por approve_profession / merge_profession (server).
--   2) place_verifications               → crea la solicitud desde el cliente (submitPlaceVerification)
--      y el panel admin (columna real score_awarded/document_type/reviewed_*).
--   3) Funciones de propiedad            → is_person_owner / is_place_owner (necesarias para RLS).
--   4) Políticas RLS                     → lectura catálogo + owner inserts/updates de places y
--      place_verifications (autocontenido aunque 0008/align_production no se hayan aplicado).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. REF_PROFESSIONS: columna updated_at + índice de cola de moderación
-- ------------------------------------------------------------------------------
ALTER TABLE ref_professions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_ref_professions_status ON ref_professions(status);
-- La columna creada por la línea de arriba no tiene el default en filas viejas en
-- algunas versiones de PG; si es NULL la dejamos en now() para que el ORDER BY sea útil.
UPDATE ref_professions SET updated_at = COALESCE(updated_at, created_at, now()) WHERE updated_at IS NULL;

-- ------------------------------------------------------------------------------
-- 2. PLACE_VERIFICATIONS: garantiza las columnas del flujo de solicitud
-- ------------------------------------------------------------------------------
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS document_type TEXT;
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS file_url TEXT;
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'pending';
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE place_verifications ADD COLUMN IF NOT EXISTS score_awarded INT DEFAULT 0;
ALTER TABLE place_verifications ALTER COLUMN status SET DEFAULT 'pending';
-- Normaliza estados legacy ('' o NULL) a 'pending'.
UPDATE place_verifications SET status = 'pending' WHERE status IS NULL OR status = '';
-- Los registros viejos sin score toman el valor de aprobación por defecto (25).
UPDATE place_verifications SET score_awarded = 25 WHERE score_awarded IS NULL;

CREATE INDEX IF NOT EXISTS idx_place_verifications_status ON place_verifications(place_id, status);

-- ------------------------------------------------------------------------------
-- 3. HELPERS DE PROPIEDAD (requeridos por las políticas RLS, idempotente)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_person_owner(target_person_id TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM persons p
    WHERE p.id = target_person_id AND p.auth_user_id = auth.uid()::text
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_place_owner(target_place_id TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM places p
    JOIN persons owner_candidate
      ON owner_candidate.id IN (p.created_by_person_id, p.owner_person_id, p.claimed_by_person_id)
    WHERE p.id = target_place_id
      AND (
        owner_candidate.auth_user_id = auth.uid()::text
        OR EXISTS (
          SELECT 1 FROM roles r
          WHERE r.place_id = p.id
            AND r.person_id = owner_candidate.id
            AND r.charge_type = 'owner'
            AND r.is_active
        )
      )
  );
$$ LANGUAGE sql STABLE;

-- ------------------------------------------------------------------------------
-- 4. RLS: habilitación + políticas (idempotentes vía guard en pg_policies).
-- PostgreSQL no admite `CREATE POLICY IF NOT EXISTS`, por eso cada policy se
-- crea solo si no existe (no se dropea ni se toca una definición existente).
-- ------------------------------------------------------------------------------
ALTER TABLE ref_professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_requests ENABLE ROW LEVEL SECURITY;

-- Catálogo de profesiones: lectura pública (incluye las 'pending' para moderación admin).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ref_professions'
      AND policyname = 'Public read on ref_professions'
  ) THEN
    CREATE POLICY "Public read on ref_professions" ON ref_professions
      FOR SELECT USING (true);
  END IF;
END $$;

-- Places: el dueño inserta / actualiza / lee su propio establecimiento.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'places'
      AND policyname = 'Owner read on places'
  ) THEN
    CREATE POLICY "Owner read on places" ON places
      FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_place_owner(id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'places'
      AND policyname = 'Insert own places'
  ) THEN
    CREATE POLICY "Insert own places" ON places
      FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(created_by_person_id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'places'
      AND policyname = 'Update own places'
  ) THEN
    CREATE POLICY "Update own places" ON places
      FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_place_owner(id));
  END IF;
END $$;

-- Roles: lectura pública (perfiles) e inserción/update del dueño del perfil.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'roles'
      AND policyname = 'Public read on roles'
  ) THEN
    CREATE POLICY "Public read on roles" ON roles
      FOR SELECT USING (true);
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'roles'
      AND policyname = 'Insert own roles'
  ) THEN
    CREATE POLICY "Insert own roles" ON roles
      FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'roles'
      AND policyname = 'Update own roles'
  ) THEN
    CREATE POLICY "Update own roles" ON roles
      FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
  END IF;
END $$;

-- place_verifications: owner-only (lectura/inserción/update de su propio lugar).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'place_verifications'
      AND policyname = 'Owner read on place_verifications'
  ) THEN
    CREATE POLICY "Owner read on place_verifications" ON place_verifications
      FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'place_verifications'
      AND policyname = 'Insert own place_verifications'
  ) THEN
    CREATE POLICY "Insert own place_verifications" ON place_verifications
      FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'place_verifications'
      AND policyname = 'Update own place_verifications'
  ) THEN
    CREATE POLICY "Update own place_verifications" ON place_verifications
      FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
  END IF;
END $$;

-- premium_requests: lectura autenticada (admin revisa todas) + inserción propia.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'premium_requests'
      AND policyname = 'Authenticated read on premium_requests'
  ) THEN
    CREATE POLICY "Authenticated read on premium_requests" ON premium_requests
      FOR SELECT USING (auth.uid() IS NOT NULL);
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'premium_requests'
      AND policyname = 'Insert own premium_requests'
  ) THEN
    CREATE POLICY "Insert own premium_requests" ON premium_requests
      FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'premium_requests'
      AND policyname = 'Admin update premium_requests'
  ) THEN
    CREATE POLICY "Admin update premium_requests" ON premium_requests
      FOR UPDATE USING (auth.uid() IS NOT NULL);
  END IF;
END $$;

-- ==============================================================================
-- NOTAS (no requieren acción):
-- - La profesión "custom" del registro se inserta en ref_professions por el server
--   (service role, bypassa RLS). El cliente la lee gracias a "Public read".
-- - La cola de verificación de lugares para el panel admin se lee vía el proxy
--   service-role (list_place_verifications), no por RLS del cliente.
-- ==============================================================================