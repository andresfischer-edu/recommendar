-- ==============================================================================
-- RECOMMEND.AR — DIAGNÓSTICO READ-ONLY (sin modificaciones)
-- Pega todo este bloque en el SQL Editor de Supabase y copia el resultado único.
-- ==============================================================================

WITH expected_tables(t) AS (VALUES
  ('ref_countries'),('ref_id_types'),('ref_provinces'),('ref_cities'),('ref_branches'),
  ('ref_professions'),('ref_specialties'),('places'),('place_verifications'),('persons'),
  ('person_identities'),('person_emails'),('person_verification_docs'),('roles'),
  ('work_schedules'),('blocked_availabilities'),('credentials'),('endorsements'),
  ('role_metrics'),('evaluation_requests'),('appointment_requests'),('quote_requests'),
  ('user_connections'),('admin_users'),('profile_disputes'),('dispute_audit_logs'),
  ('premium_requests'),('privacy_deletion_requests')
),
expected_columns(tbl, col) AS (VALUES
  ('persons','origin'),('persons','identity_locked'),('persons','identity_verified_method'),
  ('persons','identity_verified_at'),('persons','auth_user_id'),
  ('places','created_by_person_id'),('places','owner_person_id'),('places','claimed_by_person_id'),
  ('places','claimed_at'),('places','claim_status'),('places','claim_details'),('places','google_place'),
  ('credentials','extracted_metadata'),('credentials','verification_status'),
  ('credentials','is_visible'),
  ('person_emails','confirmed'),
  ('profile_disputes','extraction_warnings'),('profile_disputes','target_person_id'),
  ('profile_disputes','claimant_auth_user_id'),
  ('person_verification_docs','extracted_metadata'),
  ('premium_requests','id'),('premium_requests','person_id'),('premium_requests','requester_name'),
  ('premium_requests','notes'),('premium_requests','status'),('premium_requests','created_at'),
  ('premium_requests','reviewed_by'),('premium_requests','reviewed_at')
)
SELECT
  jsonb_build_object(
    'missing_tables', (
      SELECT jsonb_agg(t.t ORDER BY t.t)
      FROM expected_tables t
      LEFT JOIN information_schema.tables it
        ON it.table_schema='public' AND it.table_type='BASE TABLE' AND it.table_name=t.t
      WHERE it.table_name IS NULL
    ),
    'missing_columns', (
      SELECT jsonb_agg(ec.tbl || '.' || ec.col ORDER BY ec.tbl, ec.col)
      FROM expected_columns ec
      LEFT JOIN information_schema.columns ic
        ON ic.table_schema='public' AND ic.table_name=ec.tbl AND ic.column_name=ec.col
      WHERE ic.column_name IS NULL
    ),
    'rls_disabled', (
      SELECT jsonb_agg(c.relname ORDER BY c.relname)
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      LEFT JOIN expected_tables t ON t.t=c.relname
      WHERE n.nspname='public' AND c.relkind='r' AND t.t IS NOT NULL AND c.relrowsecurity=false
    ),
    'functions_missing', (
      SELECT jsonb_agg(fn ORDER BY fn) FROM (
        SELECT unnest(ARRAY[
          'is_person_owner',
          'is_place_owner',
          'is_connection_owner',
          'enforce_endorsement_integrity',
          'recalculate_role_metrics_for'
        ]) AS fn
        EXCEPT
        SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public'
      ) x
    ),
    'buckets_missing', (
      SELECT jsonb_agg(b.id ORDER BY b.id) FROM (
        SELECT unnest(ARRAY['avatars','verification-docs','dispute-documents']) AS id
        EXCEPT
        SELECT id FROM storage.buckets
      ) b
    ),
    'profile_disputes_id_type', (
      SELECT data_type FROM information_schema.columns
      WHERE table_schema='public' AND table_name='profile_disputes' AND column_name='id'
      LIMIT 1
    ),
    'dispute_audit_log_name', (
      SELECT string_agg(table_name::text, ', ' ORDER BY table_name::text) FROM information_schema.tables
      WHERE table_schema='public' AND table_type='BASE TABLE'
        AND table_name IN ('dispute_audit_log','dispute_audit_logs')
    ),
    'public_places_columns', (
      SELECT jsonb_agg(column_name::text ORDER BY ordinal_position)
      FROM information_schema.columns
      WHERE table_schema='public' AND table_name='public_places'
    ),
    'policy_counts', (
      SELECT jsonb_object_agg(p.tablename, p.n ORDER BY p.tablename) FROM (
        SELECT tablename, count(*) n FROM pg_policies WHERE schemaname='public' GROUP BY tablename
      ) p
    )
  ) AS diagnosis;

-- Nota: si falta profile_disputes completa, también indicá acá los conteos por tabla:
-- SELECT 'premium_requests' t, count(*) FROM premium_requests
-- UNION ALL SELECT 'profile_disputes', count(*) FROM profile_disputes
-- UNION ALL SELECT 'places', count(*) FROM places
-- UNION ALL SELECT 'persons', count(*) FROM persons;