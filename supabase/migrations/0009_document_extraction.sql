-- ==============================================================================
-- RECOMMEND.AR — Migration 0009: Client-Side Document Extraction Metadata
-- Stores extracted client-side OCR/barcode metadata and non-blocking warnings
-- All extraction occurs 100% in-browser; zero external LLMs or third-party OCR APIs.
-- ==============================================================================

-- 1. Credentials: store extracted metadata (institution, degree, hours, signatories, etc.)
ALTER TABLE IF EXISTS credentials 
ADD COLUMN IF NOT EXISTS extracted_metadata JSONB DEFAULT NULL;

COMMENT ON COLUMN credentials.extracted_metadata IS 
'Client-side extracted metadata (institution, degree, year, signatories, confidence) generated in-browser.';

-- 2. Profile Disputes: store non-blocking extraction warnings for audit review
ALTER TABLE IF EXISTS profile_disputes 
ADD COLUMN IF NOT EXISTS extraction_warnings JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN profile_disputes.extraction_warnings IS 
'Non-blocking extraction warnings (e.g. OCR/PDF417 cross-check mismatches or DNI discrepancy).';

-- 3. Person Verification Docs: store extracted metadata (DNI fields, dates, PDF417 cross-check)
ALTER TABLE IF EXISTS person_verification_docs 
ADD COLUMN IF NOT EXISTS extracted_metadata JSONB DEFAULT NULL;

COMMENT ON COLUMN person_verification_docs.extracted_metadata IS 
'Client-side extracted metadata from identity documents (DNI front/back) for admin verification review.';
