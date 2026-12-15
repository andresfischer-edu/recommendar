-- ==============================================================================
-- RECOMMEND.AR — Migration 0007: Identity Disputes & Ownership Claims v2
-- Separates civil identity verification from professional credentials (matrícula).
-- Direct claim is restricted to seeded profiles never claimed (origin='seeded' AND identity_locked=false).
-- All other claims or contested profiles proceed via administrative dispute.
-- ==============================================================================

-- 1. Extend persons table with origin and identity lock tracking
ALTER TABLE persons
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'self_registered'
    CHECK (origin IN ('seeded', 'self_registered')),
  ADD COLUMN IF NOT EXISTS identity_locked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS identity_verified_method text
    CHECK (identity_verified_method IN ('padron_otp', 'admin_review') OR identity_verified_method IS NULL),
  ADD COLUMN IF NOT EXISTS identity_verified_at timestamptz;

COMMENT ON COLUMN persons.origin IS 'Source of the profile: seeded (from official registry/CSV) or self_registered (created by user). Immutable.';
COMMENT ON COLUMN persons.identity_locked IS 'True once identity is proven via padron_otp or approved dispute. Prevents direct takeover.';
COMMENT ON COLUMN persons.identity_verified_method IS 'Method used to authenticate civil identity: padron_otp or admin_review.';

-- 2. Create profile_disputes table
CREATE TABLE IF NOT EXISTS profile_disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_person_id uuid NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  claimant_first_name text NOT NULL,
  claimant_last_name text NOT NULL,
  claimant_email text NOT NULL,
  claimant_phone text NOT NULL,
  claimant_dni text NOT NULL,
  claimant_auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'approved', 'rejected')),
  documents jsonb NOT NULL DEFAULT '{}'::jsonb,
  explanation text NOT NULL,
  admin_notes text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_disputes_target ON profile_disputes(target_person_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON profile_disputes(status);
CREATE INDEX IF NOT EXISTS idx_disputes_claimant_auth ON profile_disputes(claimant_auth_user_id);

-- 3. Create dispute_audit_log (Immutable audit trail)
CREATE TABLE IF NOT EXISTS dispute_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id uuid NOT NULL REFERENCES profile_disputes(id) ON DELETE CASCADE,
  target_person_id uuid NOT NULL,
  previous_auth_user_id uuid,
  new_auth_user_id uuid,
  action text NOT NULL CHECK (action IN ('approved_transfer', 'rejected')),
  admin_id uuid NOT NULL,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_dispute ON dispute_audit_log(dispute_id);
CREATE INDEX IF NOT EXISTS idx_audit_target ON dispute_audit_log(target_person_id);

-- 4. Row Level Security (RLS)
ALTER TABLE profile_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_audit_log ENABLE ROW LEVEL SECURITY;

-- Disputes: Claimants can view and insert their own disputes
DROP POLICY IF EXISTS disputes_select_own ON profile_disputes;
CREATE POLICY disputes_select_own ON profile_disputes
  FOR SELECT
  USING (auth.uid() = claimant_auth_user_id);

DROP POLICY IF EXISTS disputes_insert_own ON profile_disputes;
CREATE POLICY disputes_insert_own ON profile_disputes
  FOR INSERT
  WITH CHECK (auth.uid() = claimant_auth_user_id);

-- dispute_audit_log: Only service role can access
-- (No public policies created, default deny all for anon/authenticated)

-- 5. Storage Bucket for dispute documents (Private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('dispute-documents', 'dispute-documents', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dispute_docs_claimant_insert"
ON storage.objects;
CREATE POLICY "dispute_docs_claimant_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'dispute-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "dispute_docs_claimant_select"
ON storage.objects;
CREATE POLICY "dispute_docs_claimant_select"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'dispute-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 6. RPC: resolve_profile_dispute (Transactional ownership transfer or rejection)
CREATE OR REPLACE FUNCTION resolve_profile_dispute(
  dispute_id uuid,
  admin_id uuid,
  decision text,
  admin_notes text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_dispute profile_disputes%ROWTYPE;
  v_previous_auth_user_id uuid;
BEGIN
  -- Validate decision input
  IF decision NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid decision. Must be approve or reject.';
  END IF;

  -- Lock and fetch the dispute
  SELECT * INTO v_dispute
  FROM profile_disputes
  WHERE id = dispute_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dispute not found: %', dispute_id;
  END IF;

  IF v_dispute.status IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Dispute % is already resolved with status: %', dispute_id, v_dispute.status;
  END IF;

  -- 1. Rejection Branch
  IF decision = 'reject' THEN
    UPDATE profile_disputes
    SET status = 'rejected',
        resolved_by = admin_id,
        resolved_at = now(),
        admin_notes = resolve_profile_dispute.admin_notes
    WHERE id = dispute_id;

    INSERT INTO dispute_audit_log (
      dispute_id,
      target_person_id,
      previous_auth_user_id,
      new_auth_user_id,
      action,
      admin_id,
      admin_notes
    ) VALUES (
      dispute_id,
      v_dispute.target_person_id,
      NULL,
      NULL,
      'rejected',
      admin_id,
      resolve_profile_dispute.admin_notes
    );

    RETURN;
  END IF;

  -- 2. Approval Branch (Ownership Transfer)
  -- Read target person's current auth_user_id
  SELECT auth_user_id INTO v_previous_auth_user_id
  FROM persons
  WHERE id = v_dispute.target_person_id
  FOR UPDATE;

  -- Update target person ownership and lock civil identity
  UPDATE persons
  SET auth_user_id = v_dispute.claimant_auth_user_id,
      identity_locked = true,
      identity_verified_method = 'admin_review',
      identity_verified_at = now()
  WHERE id = v_dispute.target_person_id;

  -- Update dispute status
  UPDATE profile_disputes
  SET status = 'approved',
      resolved_by = admin_id,
      resolved_at = now(),
      admin_notes = resolve_profile_dispute.admin_notes
  WHERE id = dispute_id;

  -- Insert immutable audit trail
  INSERT INTO dispute_audit_log (
    dispute_id,
    target_person_id,
    previous_auth_user_id,
    new_auth_user_id,
    action,
    admin_id,
    admin_notes
  ) VALUES (
    dispute_id,
    v_dispute.target_person_id,
    v_previous_auth_user_id,
    v_dispute.claimant_auth_user_id,
    'approved_transfer',
    admin_id,
    resolve_profile_dispute.admin_notes
  );

END;
$$;
