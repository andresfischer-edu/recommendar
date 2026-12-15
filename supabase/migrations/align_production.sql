-- ==============================================================================
-- RECOMMEND.AR — ALINEACIÓN DE PRODUCCIÓN (solo aditivo, no toca datos)
-- Diagnóstico 2026-09-17: única función faltante = is_place_owner.
-- Idempotente: seguro de re-ejecutar.
-- ==============================================================================

-- Helper de propiedad de lugares. Requerido por las policies RLS de
-- places / place_verifications (SELECT y UPDATE del dueño). Sin esta función,
-- cualquier consulta autenticada sobre esas tablas falla.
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

-- ==============================================================================
-- NOTAS (no requieren acción):
-- - premium_requests, claim columns, origin/identity_*, extracted_metadata ya existen.
-- - profile_disputes.id es TEXT (schema actual) y dispute_audit_logs (plural). OK.
-- - RLS habilitado en todas las tablas esperadas. OK.
-- - Bucket storage 'dispute-documents' falta pero el código actual NO lo usa
--   (ninguna referencia en src/ ni server.ts); es herencia de la migración 0007
--   legada. No hace falta crearlo.
-- - Tablas legacy 'appointments' y 'claim_attempts' siguen presentes pero el
--   código actual no las consulta (la app usa appointment_requests). Inofensivas;
--   pueden dejarse o dropearse manualmente si se desea limpiar.
-- ==============================================================================