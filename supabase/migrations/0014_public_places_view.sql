-- ==============================================================================
-- RECOMMEND.AR — 0014: EXPONER claim_status Y google_place EN public_places
-- Actualización incremental idempotente.
-- Expone claim_status y google_place en public_places sin revelar PII
-- (phone, owner_person_id, created_by_person_id, claimed_by_person_id).
-- IMPORTANTE: las columnas nuevas van AL FINAL del SELECT para que PostgreSQL
-- permita CREATE OR REPLACE VIEW sin DROP.
-- ==============================================================================

CREATE OR REPLACE VIEW public.public_places AS
    SELECT
        id, name, slug, type, status, street, city_id, province_id, country_id,
        website, verification_score, needs_review, health_coverages,
        created_at, updated_at, claim_status, google_place
    FROM public.places
    WHERE status = 'active';

GRANT SELECT ON public.public_places TO anon, authenticated;
