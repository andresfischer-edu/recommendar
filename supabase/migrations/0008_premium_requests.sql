-- 0008_premium_requests.sql
-- Planes profesionales: solo premium accede a turnero, presupuestos, reclamo de
-- lugares y personalización de la página pública. Los profesionales solicitan
-- el upgrade y la administración lo aprueba cambiando la suscripción.
--
-- 1) Columnas de reclamo en `places` (idempotente: agrega solo si faltan).
-- 2) Tabla `premium_requests` + índice + políticas RLS.

-- ------------------------------------------------------------------------------
-- 1. PLACES: COLUMNAS DE RECLAMO DE LUGAR
-- ------------------------------------------------------------------------------
ALTER TABLE places ADD COLUMN IF NOT EXISTS owner_person_id TEXT;
ALTER TABLE places ADD COLUMN IF NOT EXISTS claimed_by_person_id TEXT;
ALTER TABLE places ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE places ADD COLUMN IF NOT EXISTS claim_status VARCHAR(30) DEFAULT 'unclaimed'; -- 'unclaimed' | 'pending' | 'claimed'
ALTER TABLE places ADD COLUMN IF NOT EXISTS claim_details JSONB DEFAULT '{}'::jsonb;
ALTER TABLE places ADD COLUMN IF NOT EXISTS google_place JSONB;

CREATE INDEX IF NOT EXISTS idx_places_claim_status ON places(claim_status);
CREATE INDEX IF NOT EXISTS idx_places_owner ON places(owner_person_id);
CREATE INDEX IF NOT EXISTS idx_places_claimed_by ON places(claimed_by_person_id);

-- ------------------------------------------------------------------------------
-- 2. PREMIUM REQUEST: SOLICITUDES DE UPGRADE A PLAN PREMIUM
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS premium_requests (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    requester_name TEXT,
    notes TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
    created_at TIMESTAMPTZ DEFAULT now(),
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_premium_requests_person ON premium_requests(person_id, status);

ALTER TABLE premium_requests ENABLE ROW LEVEL SECURITY;

-- Helper de propiedad requerido por las políticas de abajo. Se define aquí para
-- que la migración sea autocontenida incluso si supabase/complete_setup.sql
-- no se ha ejecutado en la base de datos (idempotente con CREATE OR REPLACE).
CREATE OR REPLACE FUNCTION public.is_person_owner(target_person_id TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM persons p
    WHERE p.id = target_person_id AND p.auth_user_id = auth.uid()::text
  );
$$ LANGUAGE sql STABLE;

-- Lectura autenticada (la administración revisa todas) e inserción propia.
-- PostgreSQL no admite `CREATE POLICY IF NOT EXISTS`, por eso se guarda cada
-- policy consultando pg_policies antes de crearla (idempotente y sin drop).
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