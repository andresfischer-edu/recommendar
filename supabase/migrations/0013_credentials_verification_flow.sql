-- ==============================================================================
-- RECOMMEND.AR — 0013: COLUMNAS DE VERIFICACIÓN DE CREDENCIALES
-- (renumerada desde 0012 al integrar la 0012 de confirmación de correos)
-- Actualización incremental de producción (2026-09-25). Estrictamente aditivo:
-- agrega columnas faltantes a `credentials`; NO toca datos existentes.
-- Idempotente: seguro de re-ejecutar.
--
-- Por qué:
--   `verification_status` e `is_visible` existen en el schema generado
--   (scripts/generate_supabase_sql.ts) pero NO en ninguna migración incremental.
--   Una base desplegada que solo corrió 0008→0011 queda sin esas columnas, y como
--   `persistCredential()` (src/lib/supabaseService.ts) hace upsert de la fila
--   COMPLETA, el insert falla con "column does not exist" — en silencio, porque el
--   error solo va a console.error. Síntoma: las credenciales precargadas desde el
--   CV nunca se guardan y `attachCredentialDocument()` no las pasa a 'pending'.
--
-- Qué alinea:
--   1) credentials.verification_status → 'unverified' | 'pending' | 'verified'
--      (auditoría individual de matrículas/títulos, independiente del Nivel 2).
--   2) credentials.is_visible          → visibilidad pública en el perfil.
--   3) credentials.extracted_metadata  → por si la base no corrió la 0009.
--   4) Índice de cola de verificación (person_id, verification_status).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CREDENTIALS: columnas del flujo de verificación y visibilidad
-- ------------------------------------------------------------------------------
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) DEFAULT 'unverified';
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;
ALTER TABLE credentials ADD COLUMN IF NOT EXISTS extracted_metadata JSONB;

-- Normaliza estados legacy (NULL o '') a 'unverified' para que el filtro de la
-- cola del admin (verification_status = 'pending') no deje filas huérfanas.
UPDATE credentials SET verification_status = 'unverified'
WHERE verification_status IS NULL OR verification_status = '';

-- Las credenciales viejas se tratan como públicas salvo que se marque lo contrario.
UPDATE credentials SET is_visible = true WHERE is_visible IS NULL;

-- ------------------------------------------------------------------------------
-- 2. ÍNDICE DE COLA: filtrar por persona + estado de verificación
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_credentials_person_verification
  ON credentials (person_id, verification_status);
