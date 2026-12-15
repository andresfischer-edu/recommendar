-- ==============================================================================
-- RECOMMEND.AR — 0011: DEDUPLICACIÓN E INTEGRIDAD DE PERSON_EMAILS
-- Migración de producción (2026-09-24). Corrige la causa raíz de los duplicados:
-- persistPersonEmail (client) y el registro (server) hacían insert con id nuevo
-- (`em_<Date.now()>`) en cada sesión/login, acumulando N filas idénticas por persona.
--
-- Qué hace:
--   1) Borra filas duplicadas por (person_id, email, case-insensitive), conservando
--      la más antigua (created_at menor; empate -> id menor).
--   2) Garantiza al menos un is_primary=true por persona con emails.
--   3) Índice UNIQUE (person_id, email): a partir de ahora la base impide duplicados;
--      los upserts con onConflict='person_id,email' se resuelven actualizando en vez
--      de insertar.
--
-- Idempotente y aditivo; seguro de re-ejecutar.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DEDUPE: conservar la fila más antigua por (person_id, email) sin distinguir caja
-- ------------------------------------------------------------------------------
DELETE FROM person_emails a
USING person_emails b
WHERE a.person_id = b.person_id
  AND lower(a.email) = lower(b.email)
  AND (
    b.created_at < a.created_at
    OR (b.created_at = a.created_at AND b.id < a.id)
  );

-- ------------------------------------------------------------------------------
-- 2. ASEGURAR PRIMARIO: toda persona con emails conserva al menos un is_primary
-- ------------------------------------------------------------------------------
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY person_id
           ORDER BY created_at ASC, id ASC
         ) AS rn
  FROM person_emails
)
UPDATE person_emails pe
SET is_primary = true
FROM ranked r
WHERE pe.id = r.id
  AND r.rn = 1;

-- ------------------------------------------------------------------------------
-- 3. BLOQUEO ESTRUCTURAL: índice único por (person_id, email)
-- ------------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uq_person_emails_person_id_email
  ON person_emails (person_id, email);