-- ==============================================================================
-- RECOMMEND.AR — 0012: VALIDACIÓN PROPIA DE CORREOS (person_emails.confirmed)
-- Migración aditiva e idempotente.
--
-- Contexto (docs/EMAIL_Y_NOTIFICACIONES.md): la validación de cuentas deja de
-- depender del correo de Supabase Auth. La app envía su propio correo (con
-- failover de proveedores SMTP/API) y persiste el estado de confirmación acá:
--   confirmed = false → casilla pendiente de confirmar
--   confirmed = true  → confirmada (o legado)
--
-- Backfill: todas las filas existentes se marcan confirmadas para no bloquear a
-- los usuarios ya registrados. Las filas nuevas del flujo propio nacen en false.
-- ==============================================================================

ALTER TABLE person_emails
  ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT true;

ALTER TABLE person_emails
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

-- Backfill explícito de las filas históricas (sin valor previo).
UPDATE person_emails
SET confirmed = true
WHERE confirmed IS NULL;

-- Índice para buscar por correo (case-insensitive) al reenviar/confirmar.
CREATE INDEX IF NOT EXISTS idx_person_emails_lower_email
  ON person_emails (lower(email));
