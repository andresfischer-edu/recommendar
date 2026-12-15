/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RECOMMEND.AR — Security Hardening Tests
 * Validates the five critical security fixes:
 *   1. Server-side admin auth (HMAC token validation)
 *   2. OTP challenge enforcement (no bypass without active challenge)
 *   3. Secure OTP generation (cryptographic randomness)
 *   4. SHA-256 identity hashing (one-way, deterministic)
 *   5. Admin credential isolation (no hardcoded password on client)
 */

import { hashIdentitySha256, hashIdentity, isModernIdentityHash, generateSecureOtp, hashPassword, secureId } from '../lib/storage';
import { DEMO_PASSWORD, DEMO_PASSWORD_HASH } from '../data/seedData';
import { checkAdminSession, adminLogin, adminLogout, runAdminAction, ADMIN_DEFAULT_EMAIL } from '../lib/adminAuth';
import {
  parseMailFrom,
  normalizeProviderKey,
  loadMailConfig,
  sendMail,
  MailDeliveryError,
  __resetMailCooldowns,
} from '../server/mailer';
import {
  createConfirmToken,
  verifyConfirmToken,
  resolveEmailSecret,
  renderConfirmationEmail,
} from '../server/emailValidation';

// ─── Helpers ────────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (!condition) {
    failed++;
    console.error(`  ✗ FAIL: ${message}`);
  } else {
    passed++;
    console.log(`  ✓ ${message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string) {
  if (actual !== expected) {
    failed++;
    console.error(`  ✗ FAIL: ${message} — got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  } else {
    passed++;
    console.log(`  ✓ ${message}`);
  }
}

function assertNotEqual(actual: unknown, unexpected: unknown, message: string) {
  if (actual === unexpected) {
    failed++;
    console.error(`  ✗ FAIL: ${message} — got ${JSON.stringify(actual)} which should NOT equal ${JSON.stringify(unexpected)}`);
  } else {
    passed++;
    console.log(`  ✓ ${message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: SHA-256 Identity Hashing ───');

{
  // 1. Deterministic: same input always yields same output
  const a = await hashIdentitySha256('32456789');
  const b = await hashIdentitySha256('32456789');
  assertEqual(a, b, 'hashIdentitySha256 is deterministic for same input');

  // 2. Output has sha256$ prefix
  assert(a.startsWith('sha256$'), 'Output starts with sha256$ prefix');

  // 3. Hex portion is exactly 64 chars (SHA-256 = 32 bytes = 64 hex chars)
  const hex = a.replace('sha256$', '');
  assertEqual(hex.length, 64, 'Hex portion is exactly 64 characters');

  // 4. Different inputs produce different hashes
  const c = await hashIdentitySha256('99999999');
  assertNotEqual(a, c, 'Different inputs produce different hashes');

  // 5. Empty input yields empty string
  const empty = await hashIdentitySha256('');
  assertEqual(empty, '', 'Empty input yields empty string');

  // 6. Case-insensitive: normalizes to lowercase digits
  const upper = await hashIdentitySha256('ABC123');
  const lower = await hashIdentitySha256('abc123');
  assertEqual(upper, lower, 'Case-insensitive (normalized to lowercase)');

  // 7. Matches known seed hash for DNI 32456789
  assertEqual(
    a,
    'sha256$dbf88de32b392543efda9fd397d481af0ddbeea7c3c6dd231f64e7e94b55be26',
    'Matches precomputed seed hash for DNI 32456789'
  );

  // 8. isModernIdentityHash correctly identifies hashes
  assert(isModernIdentityHash('sha256$abcdef...') === true, 'isModernIdentityHash returns true for sha256$ prefix');
  assert(isModernIdentityHash('hmac_12345678_sec') === false, 'isModernIdentityHash returns false for legacy hmac_ prefix');
  assert(isModernIdentityHash(null) === false, 'isModernIdentityHash returns false for null');
  assert(isModernIdentityHash(undefined) === false, 'isModernIdentityHash returns false for undefined');
  assert(isModernIdentityHash('') === false, 'isModernIdentityHash returns false for empty string');

  // 9. Legacy hashIdentity still works (backward compat)
  const legacy = hashIdentity('32456789');
  assert(legacy.startsWith('hmac_'), 'Legacy hashIdentity still produces hmac_ prefix');
  assertEqual(legacy, 'hmac_32456789_sec', 'Legacy hashIdentity output matches expected format');

  // 10. Hash is NOT reversible: cannot recover input from hash
  assert(!a.includes('32456789'), 'Hash does not contain the original value (not reversible)');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Secure OTP Generation ───');

{
  // 1. Returns exactly 6 digits
  for (let i = 0; i < 20; i++) {
    const otp = generateSecureOtp();
    assertEqual(otp.length, 6, `OTP is exactly 6 digits (iteration ${i})`);
    assert(/^\d{6}$/.test(otp), `OTP contains only digits (iteration ${i})`);
  }

  // 2. Never generates the old backdoor '123456'
  let found123456 = false;
  for (let i = 0; i < 10000; i++) {
    if (generateSecureOtp() === '123456') { found123456 = true; break; }
  }
  assert(!found123456, 'generateSecureOtp never returns "123456" across 10,000 calls');

  // 3. Never generates the old default '481920'
  let found481920 = false;
  for (let i = 0; i < 10000; i++) {
    if (generateSecureOtp() === '481920') { found481920 = true; break; }
  }
  assert(!found481920, 'generateSecureOtp never returns "481920" across 10,000 calls');

  // 4. Distribution is not trivially uniform (sanity: not all the same value)
  const values = new Set<string>();
  for (let i = 0; i < 1000; i++) values.add(generateSecureOtp());
  assert(values.size > 100, `OTP distribution has reasonable entropy (${values.size} unique values in 1000 calls)`);

  // 5. Range is within [100000, 999999]
  for (let i = 0; i < 100; i++) {
    const otp = generateSecureOtp();
    const n = parseInt(otp, 10);
    assert(n >= 100000 && n <= 999999, `OTP ${otp} is in valid range [100000, 999999]`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Admin Auth API (Client-side contract) ───');

{
  // 1. adminLogin returns error when server is unreachable (unit test, no server running)
  const loginResult = await adminLogin('admin', 'test');
  assert(loginResult.success === false, 'adminLogin returns failure when no server is running');
  assert(typeof loginResult.error === 'string', 'adminLogin returns an error message string');

  // 2. checkAdminSession returns isAdmin: false when no valid cookie
  const session = await checkAdminSession();
  assert(session.isAdmin === false, 'checkAdminSession returns isAdmin: false with no valid cookie');

  // 3. adminLogout reports honest failure when no server is running (not always success)
  const logoutResult = await adminLogout();
  assertEqual(logoutResult.success, false, 'adminLogout returns failure when server is unreachable');
  assert(typeof logoutResult.error === 'string', 'adminLogout returns an error string on failure');

  // 4. runAdminAction returns error without valid session
  const actionResult = await runAdminAction('approve_doc', { docId: 'test' });
  assert(actionResult.success === false, 'runAdminAction fails with no valid session');

  // 5. No hardcoded password on client
  // adminAuth.ts should NOT export getAdminPassword or contain 'AdminRecommend2026'
  const adminAuthModule = await import('../lib/adminAuth');
  assert(!('getAdminPassword' in adminAuthModule), 'getAdminPassword is NOT exported from adminAuth (no client-side password access)');

  // 6. ADMIN_DEFAULT_EMAIL constant exists and is correct
  assertEqual(ADMIN_DEFAULT_EMAIL, 'admin@recommend.ar', 'ADMIN_DEFAULT_EMAIL is correct');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Admin Server Token Validation ───');
{
  // Test the token HMAC logic by testing it through the /api/auth/admin/session
  // endpoint which is only reachable when the server is running.
  // In unit tests, we validate the contract: checkAdminSession returns false
  // when there's no valid cookie.
  const session = await checkAdminSession();
  assert(session.isAdmin === false, 'No admin session without server (prevents client-only admin elevation)');

  // Verify that attempting to call runAdminAction without auth is denied
  const result = await runAdminAction('approve_doc', { docId: 'x' });
  assert(result.success === false, 'Admin action denied without valid server session');
  assert(typeof result.error === 'string', 'Error message provided');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: OTP Challenge Enforcement ───');
{
  // This tests the AppContext verifyClaimOtp logic at the contract level.
  // Without importing AppContext (which requires React), we validate that:
  //
  // 1. The old bypass pattern (cleanOtp.length === 6) no longer exists in verifyClaimOtp
  // 2. Challenge consumption is implemented (verified by code review grep below)

  // Verify by reading the source that the bypass was removed
  const fs = await import('fs');
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );

  // The old bypass: `if (cleanOtp.length === 6) { return { success: true }; }`
  const hasNoopBypass = /cleanOtp\.length\s*===\s*6[\s\S]*return\s*\{\s*success:\s*true/.test(appContextSource);
  assert(!hasNoopBypass, 'verifyClaimOtp no longer has the 6-digit no-op bypass');

  // The old backdoor: `'123456'` in verifyClaimOtp function
  const verifyClaimOtpFn = appContextSource.substring(
    appContextSource.indexOf('const verifyClaimOtp = '),
    appContextSource.indexOf('const completeClaimWithEmail = ')
  );
  assert(!verifyClaimOtpFn.includes("'123456'"), 'verifyClaimOtp does not contain the 123456 backdoor');
  assert(!verifyClaimOtpFn.includes('"123456"'), 'verifyClaimOtp does not contain the 123456 backdoor (double-quoted)');

  // Challenge consumption: code should delete the challenge on success
  assert(verifyClaimOtpFn.includes('delete rest[slug]'), 'verifyClaimOtp consumes challenge on success (prevents replay)');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Client Admin Bypass Removal ───');
{
  const fs = await import('fs');

  // 1. AdminPanelView no longer calls setCurrentUser('admin')
  const adminPanelSource = fs.readFileSync(
    new URL('../components/views/AdminPanelView.tsx', import.meta.url).pathname,
    'utf-8'
  );
  assert(!adminPanelSource.includes("setCurrentUser('admin')"), 'AdminPanelView does not call setCurrentUser("admin")');
  assert(!adminPanelSource.includes('setCurrentUser("admin")'), 'AdminPanelView does not call setCurrentUser("admin") (double-quoted)');
  assert(adminPanelSource.includes('Ingresar como Super Admin'), 'AdminPanelView has a real login button');

  // 2. AppContext setCurrentUser('admin') branch is a no-op
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );
  const setCurrentUserFn = appContextSource.substring(
    appContextSource.indexOf('const setCurrentUser = '),
    appContextSource.indexOf('const loginUser = ')
  );
  assert(setCurrentUserFn.includes("return;"), 'setCurrentUser admin branch returns early (no-op)');

  // 3. No VITE_ADMIN_PASSWORD anywhere in source
  const allFiles = fs.readdirSync(new URL('../', import.meta.url).pathname, { recursive: true })
    .filter((f: any) => typeof f === 'string' && (f.endsWith('.ts') || f.endsWith('.tsx')) && !f.includes('__tests__/'));
  for (const file of allFiles as string[]) {
    const content = fs.readFileSync(new URL(`../${file}`, import.meta.url).pathname, 'utf-8');
    assert(!content.includes('VITE_ADMIN_PASSWORD'), `${file} does not contain VITE_ADMIN_PASSWORD`);
  }

  // 4. Hardcoded password 'AdminRecommend2026' is gone from adminAuth
  const adminAuthSource = fs.readFileSync(
    new URL('../lib/adminAuth.ts', import.meta.url).pathname,
    'utf-8'
  );
  assert(!adminAuthSource.includes('AdminRecommend2026'), 'adminAuth.ts does not contain hardcoded password');
  assert(!adminAuthSource.includes('hmac_'), 'adminAuth.ts has no client-side hashing logic');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: RegisterProfessionalView Backdoor Removal ───');
{
  const fs = await import('fs');
  const source = fs.readFileSync(
    new URL('../components/views/RegisterProfessionalView.tsx', import.meta.url).pathname,
    'utf-8'
  );

  // No '123456' backdoor
  assert(!source.includes("'123456'"), 'RegisterProfessionalView does not contain the 123456 backdoor (single)');
  assert(!source.includes('"123456"'), 'RegisterProfessionalView does not contain the 123456 backdoor (double)');

  // No hardcoded default OTP '481920'
  assert(!source.includes("'481920'"), 'RegisterProfessionalView does not contain hardcoded default OTP 481920');
  assert(!source.includes('"481920"'), 'RegisterProfessionalView does not contain hardcoded default OTP 481920 (double)');

  // Uses generateSecureOtp
  assert(source.includes('generateSecureOtp'), 'RegisterProfessionalView uses generateSecureOtp');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Admin Hardening (guards, session recheck) ───');
{
  const fs = await import('fs');
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );
  const adminAuthSource = fs.readFileSync(
    new URL('../lib/adminAuth.ts', import.meta.url).pathname,
    'utf-8'
  );
  const adminPanelSource = fs.readFileSync(
    new URL('../components/views/AdminPanelView.tsx', import.meta.url).pathname,
    'utf-8'
  );

  // 1. Admin status is never derived from a profile slug
  assert(
    !/role:\s*person\.slug === 'admin' \? 'admin' : 'person'/.test(appContextSource),
    'AppContext does NOT derive admin role from person.slug'
  );

  // 2. Admin-only actions are guarded server-session-side
  assert(
    /const mergeProfession = [\s\S]*?if \(!isAdmin\)/.test(appContextSource),
    'mergeProfession is guarded by isAdmin'
  );
  assert(
    /const unblockClaim = [\s\S]*?if \(!isAdmin\)/.test(appContextSource),
    'unblockClaim is guarded by isAdmin'
  );

  // 3. adminLogout is honest (only success if the server cleared the cookie)
  assert(adminAuthSource.includes('success: false'), 'adminLogout can report failure');

  // 4. AdminPanelView re-validates the server session on mount and clears the password
  assert(adminPanelSource.includes('checkAdminSession()'), 'AdminPanelView re-checks the admin session on mount');
  assert(adminPanelSource.includes("setAdminPassword('')"), 'AdminPanelView clears the admin password after a successful login');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: server.ts Admin Endpoints ───');
{
  const fs = await import('fs');
  const serverSource = fs.readFileSync(
    new URL('../../server.ts', import.meta.url).pathname,
    'utf-8'
  );

  assert(serverSource.includes('/api/auth/admin/login'), 'server.ts defines POST /api/auth/admin/login');
  assert(serverSource.includes('/api/auth/admin/logout'), 'server.ts defines POST /api/auth/admin/logout');
  assert(serverSource.includes('/api/auth/admin/session'), 'server.ts defines GET /api/auth/admin/session');
  assert(serverSource.includes('/api/admin/action'), 'server.ts defines POST /api/admin/action (service-role proxy)');
  assert(serverSource.includes('timingSafeEqual'), 'server.ts uses crypto.timingSafeEqual for token comparison');
  assert(serverSource.includes('HttpOnly'), 'server.ts sets HttpOnly on admin cookie');
  assert(serverSource.includes('SameSite=Lax'), 'server.ts sets SameSite=Lax on admin cookie');
  assert(serverSource.includes('process.env.ADMIN_PASSWORD'), 'server.ts reads ADMIN_PASSWORD from env');
  assert(!serverSource.includes('process.env.VITE_ADMIN_PASSWORD'), 'server.ts does NOT read VITE_ADMIN_PASSWORD');

  // Hardening batch: no raw Supabase error messages leaked to clients
  assert(
    !/return res\.status\(500\)\.json\(\{ error: [A-Za-z]+\.message \}\)/.test(serverSource),
    'server.ts does NOT leak raw Supabase error messages on 500s'
  );
  assert(
    serverSource.includes('timingSafeEqual(pwdBuf, expectedBuf)'),
    'server.ts uses timingSafeEqual for the admin password comparison'
  );
  // Admin cookie is Secure when served over TLS
  assert(
    serverSource.includes('secure || process.env.NODE_ENV === \'production\''),
    'server.ts marks admin cookie Secure over TLS / production'
  );
  assert(
    serverSource.includes('TRUST_PROXY'),
    'server.ts gates X-Forwarded-For behind an explicit TRUST_PROXY flag'
  );
  assert(
    serverSource.includes('crypto.randomUUID()'),
    'server.ts uses crypto.randomUUID for audit log IDs (no Math.random)'
  );
  assert(
    /case 'resolve_dispute':[\s\S]*?decision !== 'approve' && decision !== 'reject'/.test(serverSource),
    'server.ts resolve_dispute accepts only approve/reject decisions'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: RLS Policy Tightening ───');
{
  const fs = await import('fs');
  const schemaSource = fs.readFileSync(
    new URL('../../supabase/schema.sql', import.meta.url).pathname,
    'utf-8'
  );

  // person_identities, person_emails, person_verification_docs should NOT have public read
  assert(
    !schemaSource.includes('Public read on person_identities'),
    'person_identities has no public read policy'
  );
  assert(
    !schemaSource.includes('Public read on person_emails'),
    'person_emails has no public read policy'
  );
  assert(
    !schemaSource.includes('Public read on person_verification_docs'),
    'person_verification_docs has no public read policy'
  );
  assert(
    !schemaSource.includes('Public read on admin_users'),
    'admin_users has no public read policy'
  );

  // Owner-scoped read policies exist
  assert(
    schemaSource.includes('Owner read on person_identities'),
    'person_identities has owner-scoped read policy'
  );
  assert(
    schemaSource.includes('Owner read on person_emails'),
    'person_emails has owner-scoped read policy'
  );

  // Helper functions exist
  assert(
    schemaSource.includes('is_person_owner'),
    'is_person_owner helper function exists'
  );
  assert(
    schemaSource.includes('is_place_owner'),
    'is_place_owner helper function exists'
  );

  // Write policies require auth.uid()
  assert(
    schemaSource.includes('auth.uid() IS NOT NULL'),
    'Write policies require authenticated users'
  );

  // No unchecked writes remain for PII tables
  const insertIdentity = schemaSource.substring(
    schemaSource.indexOf('"Insert own person_identities"'),
    schemaSource.indexOf('"Insert own person_identities"') + 200
  );
  assert(
    insertIdentity.includes('is_person_owner'),
    'Person identity inserts are owner-scoped'
  );

  // FIX #2: Endorsement policies must be voter-based (NOT the endorsed target)
  assert(
    schemaSource.includes('USING (visibility = \'public\' OR public.is_person_owner(voter_person_id) OR public.is_person_owner(person_id))'),
    'Endorsement reads are restricted by visibility (no full public read)'
  );
  assert(
    /"Insert own endorsements"[\s\S]*?is_person_owner\(voter_person_id\)/.test(schemaSource),
    'Endorsement INSERT allows only the voter (voter_person_id)'
  );
  assert(
    /"Update own endorsements"[\s\S]*?is_person_owner\(voter_person_id\)/.test(schemaSource),
    'Endorsement UPDATE allows only the voter (voter_person_id)'
  );
  assert(
    /"Delete own endorsements"[\s\S]*?is_person_owner\(voter_person_id\)/.test(schemaSource),
    'Endorsement DELETE allows only the voter (voter_person_id)'
  );

  // The old inverted policy must be gone (is_person_owner(person_id) — target as owner)
  const endorsementInsertLine = schemaSource
    .split('\n')
    .find((l) => l.includes('"Insert own endorsements"'));
  assert(
    !!endorsementInsertLine && endorsementInsertLine.includes('is_person_owner(voter_person_id)') && !endorsementInsertLine.includes('is_person_owner(person_id)'),
    'No endorsement INSERT policy checks is_person_owner(person_id) (target self-endorsement removed)'
  );

  // FIX #3: role_metrics is read-only for clients (no INSERT/UPDATE policies)
  assert(
    !schemaSource.includes('Insert own role_metrics'),
    'role_metrics has no client INSERT policy (trust score is not self-writable)'
  );
  assert(
    !schemaSource.includes('Update own role_metrics'),
    'role_metrics has no client UPDATE policy (trust score is not self-writable)'
  );

  // FIX: dispute_audit_logs is service-role only (no client INSERT)
  assert(
    !schemaSource.includes('Insert dispute_audit_logs'),
    'dispute_audit_logs has no client INSERT policy (audit trail is server-side)'
  );

  // FIX: evaluation_requests grants the invited evaluator access
  assert(
    schemaSource.includes('is_person_owner(invited_evaluator_id)'),
    'evaluation_requests grants the invited evaluator read/update access'
  );

  // FIX #1: persons/places have NO public base-table read — PII (auth_user_id,
  // phones, addresses, created_by_person_id) is only reachable via redaction views
  // or owner-scoped policies.
  assert(
    !schemaSource.includes('Public read on persons'),
    'persons base table has no public read policy'
  );
  assert(
    !schemaSource.includes('Public read on places'),
    'places base table has no public read policy'
  );
  assert(
    schemaSource.includes('Owner read on persons'),
    'persons has owner-scoped read policy (full own row for editing)'
  );
  assert(
    schemaSource.includes('Owner read on places'),
    'places has owner-scoped read policy (full own row for editing)'
  );
  assert(
    schemaSource.includes('CREATE OR REPLACE VIEW public.public_persons AS'),
    'public.public_persons redaction view exists'
  );
  assert(
    schemaSource.includes('CREATE OR REPLACE VIEW public.public_places AS'),
    'public.public_places redaction view exists'
  );
  assert(
    /GRANT SELECT ON public\.public_persons TO anon, authenticated/.test(schemaSource),
    'public_persons view grants SELECT to anon/authenticated'
  );
  assert(
    /GRANT SELECT ON public\.public_places TO anon, authenticated/.test(schemaSource),
    'public_places view grants SELECT to anon/authenticated'
  );
  const publicPersonsView = schemaSource.substring(
    schemaSource.indexOf('VIEW public.public_persons'),
    schemaSource.indexOf('VIEW public.public_persons') + 600
  );
  for (const piiColumn of ['auth_user_id', 'home_address', 'work_address', 'phones', 'identity_locked', 'identity_verified_method', 'origin']) {
    assert(
      !publicPersonsView.includes(piiColumn),
      `public_persons view excludes PII column: ${piiColumn}`
    );
  }
  const publicPlacesView = schemaSource.substring(
    schemaSource.indexOf('VIEW public.public_places'),
    schemaSource.indexOf('VIEW public.public_places') + 800
  );
  for (const piiColumn of ['phone', 'created_by_person_id']) {
    assert(
      !publicPlacesView.includes(piiColumn),
      `public_places view excludes PII column: ${piiColumn}`
    );
  }

  // FIX #4: appointment/quote requests no longer allow the requester to approve
  // their own request — the UPDATE policies are split (professional vs cancel-only).
  assert(
    schemaSource.includes('"Professional update appointment_requests"'),
    'appointment_requests has professional-scoped UPDATE policy'
  );
  assert(
    schemaSource.includes('"Requester cancel appointment_requests"'),
    'appointment_requests requester UPDATE is cancel-only'
  );
  assert(
    schemaSource.includes('NEW.status = \'cancelled\''),
    'requester cancel policies restrict status to cancelled'
  );
  assert(
    !schemaSource.includes('"Update own appointment_requests"'),
    'old appointment_requests UPDATE-own policy removed'
  );
  assert(
    schemaSource.includes('"Professional update quote_requests"'),
    'quote_requests has professional-scoped UPDATE policy'
  );
  assert(
    schemaSource.includes('"Requester cancel quote_requests"'),
    'quote_requests requester UPDATE is cancel-only'
  );
  assert(
    !schemaSource.includes('"Update own quote_requests"'),
    'old quote_requests UPDATE-own policy removed'
  );

  // FIX #6: is_place_owner also recognizes staff/owner roles, not only created_by
  assert(
    schemaSource.includes("r.charge_type = 'owner'"),
    'is_place_owner honors active owner roles'
  );
  assert(
    schemaSource.includes('owner_candidate.id IN (p.created_by_person_id, p.owner_person_id, p.claimed_by_person_id)'),
    'is_place_owner checks created_by/owner/claimed_by identities'
  );

  // FIX #8: raw DNI/CUIT columns are never seeded in the DB
  const seedSql = fs.readFileSync(
    new URL('../../supabase/seed.sql', import.meta.url).pathname,
    'utf-8'
  );
  const identityInsert = seedSql.substring(
    seedSql.indexOf('INSERT INTO person_identities'),
    seedSql.indexOf('INSERT INTO person_identities') + 700
  );
  assert(
    !/national_id_raw,\s*'/.test(identityInsert),
    'national_id_raw seed values are NULL (never raw DNI)'
  );
  assert(
    !/tax_id_raw,\s*'/.test(identityInsert),
    'tax_id_raw seed values are NULL (never raw CUIT)'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Password Hashing ───');
{
  // 1. Deterministic
  const a = await hashPassword('demo2026');
  const b = await hashPassword('demo2026');
  assertEqual(a, b, 'hashPassword is deterministic for same input');

  // 2. sha256pw$ prefix + 64 hex chars
  assert(a.startsWith('sha256pw$'), 'hashPassword output starts with sha256pw$ prefix');
  assertEqual(a.replace('sha256pw$', '').length, 64, 'Hex portion is exactly 64 chars');

  // 3. Matches the documented demo password hash
  assertEqual(a, DEMO_PASSWORD_HASH, `hashPassword("demo2026") matches DEMO_PASSWORD_HASH`);

  // 4. Demo password constant is consistent
  assertEqual(DEMO_PASSWORD, 'demo2026', 'DEMO_PASSWORD constant is "demo2026"');
  assertEqual(await hashPassword(DEMO_PASSWORD), DEMO_PASSWORD_HASH, 'DEMO_PASSWORD hashes to DEMO_PASSWORD_HASH');

  // 5. Different passwords differ
  assertNotEqual(await hashPassword('demo2027'), a, 'Different passwords produce different hashes');

  // 6. Distinct domain from identity hashing (no cross-app collisions)
  assertNotEqual(await hashPassword('32456789'), await hashIdentitySha256('32456789'), 'Password and identity hashing are domain-separated');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Person Login Impersonation Removed ───');
{
  const fs = await import('fs');

  // 1. loginUser (AppContext) now requires a password_hash for person accounts
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );
  const loginUserFn = appContextSource.substring(
    appContextSource.indexOf('const loginUser = '),
    appContextSource.indexOf('const logoutUser = ')
  );
  assert(loginUserFn.includes('password_hash'), 'loginUser verifies the person password_hash before login');
  assert(loginUserFn.includes('hashPassword'), 'loginUser computes the password hash via hashPassword');
  assert(
    loginUserFn.includes('Credenciales inválidas'),
    'loginUser returns invalid-credentials on password mismatch'
  );
  assert(
    !loginUserFn.includes('return em === q || hasEm;\n    });\n\n    if (found) {\n      setCurrentUser(found.id);'),
    'loginUser no longer auto-logs-in any person by email only'
  );

  // 2. registerUser no longer auto-logs-in an existing email
  const registerUserFn = appContextSource.substring(
    appContextSource.indexOf('const registerUser = '),
    appContextSource.indexOf('const submitEndorsement = ')
  );
  assert(
    registerUserFn.includes('password_hash') && registerUserFn.includes('La contraseña no coincide'),
    'registerUser verifies existing accounts with a password (no silent takeover)'
  );

  // 3. EndorseFlowView must NOT bypass loginUser (previously setCurrentUser(found.id) with partial email match)
  const endorseSource = fs.readFileSync(
    new URL('../components/views/EndorseFlowView.tsx', import.meta.url).pathname,
    'utf-8'
  );
  assert(!endorseSource.includes('email.includes(q)'), 'EndorseFlowView no longer matches logins by partial email substring');
  assert(endorseSource.includes('loginUser(q, loginPassword)'), 'EndorseFlowView logs in through loginUser with a password');
  assert(endorseSource.includes('setCurrentUser(\'guest\')'), 'EndorseFlowView only calls setCurrentUser for the guest persona');

  // 4. All seed persons carry a password_hash (demo credential)
  const seedSource = fs.readFileSync(
    new URL('../data/seedData.ts', import.meta.url).pathname,
    'utf-8'
  );
  const personAuthLines = seedSource.match(/auth_user_id: '(user_[a-z_]+|null)',\s*\n\s*password_hash: DEMO_PASSWORD_HASH,/g) || [];
  assert(personAuthLines.length >= 9, `Seed persons carry DEMO_PASSWORD_HASH (found ${personAuthLines.length})`);
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Seed Data Integrity ───');
{
  const fs = await import('fs');
  const seedSource = fs.readFileSync(
    new URL('../../src/data/seedData.ts', import.meta.url).pathname,
    'utf-8'
  );

  // All national_id_hash values should start with sha256$
  const hashMatches = seedSource.match(/national_id_hash:\s*'([^']+)'/g) || [];
  assert(hashMatches.length > 0, `Found ${hashMatches.length} seed national_id_hash entries`);
  for (const match of hashMatches) {
    const hash = match.match(/national_id_hash:\s*'([^']+)'/)?.[1] || '';
    assert(
      hash.startsWith('sha256$'),
      `Seed hash "${hash.slice(0, 30)}..." uses sha256$ prefix`
    );
  }

  // Verify exact hashes for known DNIs
  const santiagoHash = 'sha256$dbf88de32b392543efda9fd397d481af0ddbeea7c3c6dd231f64e7e94b55be26';
  assert(seedSource.includes(santiagoHash), 'p_santiago DNI hash matches expected sha256');

  // Legacy hmac_ hashes have been migrated to sha256$ (FIX #7)
  assert(!seedSource.includes('hmac_'), 'No legacy hmac_ hashes remain in the seed data');
  const licenseHashMatches = seedSource.match(/license_number_hash:\s*'(?:[^']+)'/g) || [];
  assert(licenseHashMatches.length > 0, `Found ${licenseHashMatches.length} seed license_number_hash entries`);
  for (const match of licenseHashMatches) {
    const hash = match.match(/license_number_hash:\s*'([^']+)'/)?.[1] || '';
    assert(
      hash.startsWith('sha256$'),
      `Seed license hash "${hash.slice(0, 30)}..." uses sha256$ prefix`
    );
  }

  // Password hashing is pepper-keyed (FIX #7): the pepper constant exists in storage
  const storageSource = fs.readFileSync(
    new URL('../lib/storage.ts', import.meta.url).pathname,
    'utf-8'
  );
  assert(
    storageSource.includes('PASSWORD_PEPPER') && storageSource.includes("recommend.ar:password:"),
    'pepper-variable password hashing present'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Crypto Hardening (ids, OTP, session) ───');
{
  const fs = await import('fs');

  // FIX #12: generateSecureOtp uses rejection sampling — no Math.random/modulo bias
  for (let i = 0; i < 50; i++) {
    const otp = generateSecureOtp();
    assert(/^\d{6}$/.test(otp), `OTP is a 6-digit string (got "${otp}")`);
    const asNum = Number(otp);
    assert(asNum >= 100000 && asNum <= 999999, `OTP in [100000, 999999] (got ${asNum})`);
  }

  // FIX #10: secureId produces unique, prefixed, alphanumeric ids
  const seen = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const id = secureId('person_');
    assert(id.startsWith('person_'), `secureId keeps the prefix (got "${id}")`);
    assert(/^[0-9a-zA-Z_]+$/.test(id), `secureId suffix is alphanumeric (got "${id}")`);
    assert(!seen.has(id), `secureId is unique (collision at #${i})`);
    seen.add(id);
  }

  // No Math.random() remains in the app logic paths
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );
  const sansComments = appContextSource
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  assert(!sansComments.includes('Math.random'), 'AppContext no longer uses Math.random()');

  // profile_disputes claimant_dni is hashed client-side, not stored raw (FIX #5)
  assert(
    appContextSource.includes('hashIdentitySha256(cleanDni)'),
    'submitProfileDispute hashes claimant_dni before storing'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Cloud Persistence Wiring (registrations) ───');
{
  const fs = await import('fs');

  // New registrations must create a REAL Supabase Auth identity so RLS
  // (auth_user_id = auth.uid()) lets the profile rows persist.
  const serviceSource = fs.readFileSync(
    new URL('../lib/supabaseService.ts', import.meta.url).pathname,
    'utf-8'
  );
  assert(
    serviceSource.includes('export async function createAuthIdentity'),
    'supabaseService exposes createAuthIdentity()'
  );
  assert(
    serviceSource.includes('supabase.auth.signUp'),
    'createAuthIdentity signs up through Supabase Auth'
  );
  assert(
    serviceSource.includes('recommend_person_id'),
    'signUp metadata tags the app person for later linking'
  );

  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );
  assert(
    /const registerUser[\s\S]*createAuthIdentity\(/.test(appContextSource),
    'registerUser creates a Supabase Auth identity so rows persist'
  );
  assert(
    /const registerNewProfessional[\s\S]*createAuthIdentity\(/.test(appContextSource),
    'registerNewProfessional creates a Supabase Auth identity so rows persist'
  );

  // Local password login must survive a reload even though the public view omits
  // password_hash: registerUser keeps a hashed-identity registry on the device.
  const storageSource = fs.readFileSync(
    new URL('../lib/storage.ts', import.meta.url).pathname,
    'utf-8'
  );
  assert(
    storageSource.includes('export function saveRegisteredIdentity') &&
      storageSource.includes('export function getRegisteredIdentities') &&
      storageSource.includes('password_hash'),
    'storage exposes a local registered-identity registry (hash only, never plaintext)'
  );
  assert(
    /const registerUser[\s\S]*getRegisteredIdentities\(\)[\s\S]*password_hash/.test(appContextSource) &&
      /const registerUser[\s\S]*saveRegisteredIdentity\(/.test(appContextSource),
    'registerUser records the device credential and login can recover it'
  );
  assert(
    /const loginUser[\s\S]*effectiveHash[\s\S]*\.password_hash/.test(appContextSource),
    'loginUser recovers password_hash from the device registry when the view omits it'
  );

  // Real cross-device password login: verified by Supabase Auth (server-side),
  // with the local sha256pw check kept ONLY as an offline/demo fallback.
  assert(
    serviceSource.includes('export async function signInWithSupabasePassword') &&
      serviceSource.includes('supabase.auth.signInWithPassword'),
    'login verifies passwords through Supabase Auth (works from any device)'
  );
  assert(
    serviceSource.includes('export async function resendSupabaseEmailConfirmation') &&
      serviceSource.includes("resend({ type: 'signup'"),
    'unconfirmed login can re-request the confirmation email'
  );
  assert(
    /const loginUser[\s\S]*signInWithSupabasePassword\(/.test(appContextSource),
    'loginUser delegates person password verification to Supabase Auth'
  );
  assert(
    appContextSource.includes('needsEmailConfirmation') &&
      /const loginUser[\s\S]*needsEmailConfirmation/.test(appContextSource),
    'loginUser surfaces the unconfirmed-email state so the UI can offer a resend link'
  );
  assert(
    appContextSource.includes('materializeConfirmedAuthProfile'),
    'a confirmed auth user materializes the deferred profile row (metadata-stamped)'
  );

  // Consolidated professional registration: real password + device registry +
  // the server is allowed to pre-confirm the auth identity (email already proved
  // via OTP) so the professional can log back in by password immediately.
  const serverSource = fs.readFileSync(
    new URL('../../server.ts', import.meta.url).pathname,
    'utf-8'
  );
  const regProfessionalViewSource = fs.readFileSync(
    new URL('../components/views/RegisterProfessionalView.tsx', import.meta.url).pathname,
    'utf-8'
  );
  assert(
    serverSource.includes('supabaseEmailConfirm = cleanEmailConfirm || ownValidation'),
    'the server honours email_confirm (pre-confirm for professionals)'
  );
  assert(
    /email_confirm: params\.emailConfirm === true/.test(serviceSource) ||
      /params\.emailConfirm === true.*email_confirm/s.test(serviceSource),
    'registerViaServer forwards the emailConfirm flag to the server'
  );
  assert(
    appContextSource.includes('emailConfirm: true'),
    'registerNewProfessional requests a pre-confirmed auth identity'
  );
  assert(
    /const registerNewProfessional[\s\S]*password_hash: passwordHash/.test(appContextSource),
    'registerNewProfessional stores a peppered sha256pw hash locally'
  );
  assert(
    /const registerNewProfessional[\s\S]*saveRegisteredIdentity\(/.test(appContextSource),
    'registerNewProfessional records the device credential for later login'
  );
  assert(
    !/const registerNewProfessional[\s\S]*setupPassword[\s\S]{0,40}randomUUID/.test(appContextSource),
    'registerNewProfessional no longer throws away a random password'
  );
  assert(
    regProfessionalViewSource.includes('type="password"') &&
      regProfessionalViewSource.includes('password: password'),
    'the professional registration form asks for a real password'
  );

  // Server-side registration endpoint: persisting auth + profile rows
  assert(
    serverSource.includes("app.post('/api/auth/register'") &&
      serverSource.includes('auth.admin.createUser') &&
      /from\('persons'\)\.upsert/.test(serverSource) &&
      /from\('person_emails'\)\.(upsert|insert)/.test(serverSource),
    'the server registers the auth user + profile rows by service-role upsert (persists even unconfirmed)'
  );
  assert(
    serverSource.includes('SUPABASE_SERVICE_ROLE_KEY'),
    'the server uses the service-role key, never a client token'
  );
  assert(
    serviceSource.includes('export async function registerViaServer') &&
      serviceSource.includes("fetch('/api/auth/register'"),
    'supabaseService calls the app server to register accounts'
  );
  assert(
    /const registerUser[\s\S]*registerViaServer\(/.test(appContextSource),
    'registerUser tries the server-side persistence path first'
  );
  assert(
    /const registerNewProfessional[\s\S]*registerViaServer\(/.test(appContextSource),
    'registerNewProfessional tries the server-side persistence path first'
  );
  assert(
    serviceSource.includes('__SERVER_UNREACHABLE__') &&
      /const registerUser[\s\S]*createAuthIdentity\(/.test(appContextSource),
    'client falls back to local-only registration when the Node server is down'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Profile persistence composes (no stale-closure clobber) ───');
{
  const fs = await import('fs');
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );

  // Profile persistence helpers are often chained in one submit handler
  // (e.g. updateBasicInfo + updatePhones). They must read the freshest state
  // via `stateRef.current`; rebuilding the row from the render-time `state`
  // snapshot made the second call discard the first call's fields.
  assert(
    appContextSource.includes('const stateRef = useRef<AppState>(state);') &&
      appContextSource.includes('stateRef.current = state;'),
    'AppContext keeps a stateRef mirroring the latest committed state'
  );

  const refreshReads = (appContextSource.match(/const refreshed = stateRef\.current;/g) || []).length;
  assert(
    refreshReads >= 6,
    `all profile persistence helpers read the freshest state (found ${refreshReads})`
  );

  assert(
    /const updatePhones[\s\S]*?const refreshed = stateRef\.current;[\s\S]*?const target = refreshed\.persons\.find/.test(
      appContextSource
    ),
    'updatePhones merges into the latest person instead of the stale snapshot'
  );
  assert(
    /const updateBasicInfo[\s\S]*?const refreshed = stateRef\.current;[\s\S]*?const target = refreshed\.persons\.find/.test(
      appContextSource
    ),
    'updateBasicInfo merges into the latest person instead of the stale snapshot'
  );
  assert(
    /const updateQuoteRequestsEnabled[\s\S]*?persistPerson\(updatedPerson\)/.test(appContextSource),
    'updateQuoteRequestsEnabled persists the toggle to Supabase'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: persistPerson whitelists real DB columns ───');
{
  const fs = await import('fs');
  const serviceSource = fs.readFileSync(
    new URL('../lib/supabaseService.ts', import.meta.url).pathname,
    'utf-8'
  );

  // The in-memory Person carries client-only fields (cv_attachment, password_hash)
  // that have no DB column. Sending them makes PostgREST reject the whole upsert
  // (PGRST204), silently losing photo/phones/names. persistPerson must whitelist.
  assert(
    serviceSource.includes('const PERSONS_COLUMNS = ['),
    'persistPerson declares the whitelist of persons columns'
  );
  assert(
    /for \(const column of PERSONS_COLUMNS\)[\s\S]*?payload\[column\] =/.test(serviceSource),
    'persistPerson builds the upsert payload from the column whitelist'
  );
  assert(
    !/from\('persons'\)\.upsert\(payload\)[\s\S]{0,40}cv_attachment/.test(serviceSource) &&
      !/\{ password_hash: _pw, \.\.\.payload \}/.test(serviceSource),
    'persistPerson no longer spreads client-only fields into the upsert'
  );
  assert(
    !serviceSource.includes("'cv_attachment',") && serviceSource.includes("'updated_at',"),
    'the persons whitelist excludes cv_attachment but includes updated_at'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: auth sync never clobbers an existing profile ───');
{
  const fs = await import('fs');
  const appContextSource = fs.readFileSync(
    new URL('../context/AppContext.tsx', import.meta.url).pathname,
    'utf-8'
  );

  // Regression: on login the auth listener (getSession/INITIAL_SESSION) can fire
  // BEFORE loadStateFromSupabase resolves. The old code materialized a profile
  // from auth metadata (unsplash avatar, empty phones, default bio) and persisted
  // it, overwriting the real DB row on every login — so saved photo/phones were
  // silently lost. The sync path must read the real row first and only fall back
  // to materializing when the row genuinely does not exist.
  const syncFn = appContextSource.substring(
    appContextSource.indexOf('const syncSupabaseAuthUser'),
    appContextSource.indexOf('// Listen to Supabase Auth state changes')
  );

  assert(
    syncFn.includes('fetchOwnPersonWithSession()'),
    'syncSupabaseAuthUser reads the real own row from the DB before materializing'
  );
  assert(
    /const own = await fetchOwnPersonWithSession\(\);[\s\S]*?if \(own\?\.person\)/.test(syncFn),
    'syncSupabaseAuthUser adopts the existing DB row instead of metadata defaults'
  );
  assert(
    /if \(own === null\)[\s\S]*?return;[\s\S]*?materializeConfirmedAuthProfile/.test(syncFn),
    'syncSupabaseAuthUser only materializes when the DB read succeeded and found no row'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Mailer con failover (agnóstico del proveedor) ───');

{
  // 1. Parseo del remitente.
  assertEqual(parseMailFrom('Recommend.ar <no-reply@recommend.ar>').email, 'no-reply@recommend.ar', 'parseMailFrom extrae el email entre <>');
  assertEqual(parseMailFrom('Recommend.ar <no-reply@recommend.ar>').name, 'Recommend.ar', 'parseMailFrom extrae el nombre');
  assertEqual(parseMailFrom('solo@dominio.com').email, 'solo@dominio.com', 'parseMailFrom acepta una dirección sola');

  // 2. Normalización de claves.
  assertEqual(normalizeProviderKey('brevo'), 'BREVO', 'normalizeProviderKey pasa a mayúsculas');
  assertEqual(normalizeProviderKey('mi-smtp'), 'MI_SMTP', 'normalizeProviderKey reemplaza caracteres inválidos');

  // 3. Config: orden de proveedores, defaults e ignora incompletos.
  const cfg = loadMailConfig({
    MAIL_FROM: 'Recommend.ar <no-reply@recommend.ar>',
    MAIL_PROVIDERS: 'brevo, gmail, roto',
    MAIL_BREVO_TYPE: 'smtp',
    MAIL_BREVO_HOST: 'smtp-relay.brevo.com',
    MAIL_GMAIL_TYPE: 'smtp',
    MAIL_GMAIL_HOST: 'smtp.gmail.com',
    MAIL_GMAIL_PORT: '465',
  } as NodeJS.ProcessEnv);
  assertEqual(cfg.providers.map((p) => p.name).join(','), 'BREVO,GMAIL', 'loadMailConfig respeta el orden y descarta proveedores incompletos');
  assertEqual(cfg.providers[0].port, 587, 'SMTP sin PORT toma 587 por defecto');
  assertEqual(cfg.providers[1].secure, true, 'SMTP en puerto 465 habilita secure por defecto');
  assertEqual(cfg.from.email, 'no-reply@recommend.ar', 'loadMailConfig resuelve el remitente');

  // 4. Failover: el primario falla y el secundario entrega.
  const fakeTransport = (name: string, behavior: 'ok' | 'fail') => {
    const state = { calls: 0 };
    return {
      name,
      get calls() {
        return state.calls;
      },
      async send() {
        state.calls += 1;
        if (behavior === 'fail') throw new Error(`${name} caído`);
        return { id: `${name}-id` };
      },
    };
  };
  const mailConfig = { from: { name: 'R', email: 'r@recommend.ar' }, providers: [], timeoutMs: 500 };
  const message = { to: 'u@test.com', subject: 'Hola', html: '<p>Hola</p>' };

  __resetMailCooldowns();
  const primary = fakeTransport('PRIMARY', 'fail');
  const secondary = fakeTransport('SECONDARY', 'ok');
  const okRes = await sendMail(message, { config: mailConfig, transports: [primary, secondary], useCooldown: false });
  assertEqual(okRes.provider, 'SECONDARY', 'sendMail entrega por el secundario cuando el primario falla');
  assertEqual(okRes.attempts.length, 2, 'sendMail registra un intento por proveedor');
  assertEqual(primary.calls, 1, 'sendMail intenta el primario primero');
  assertEqual(secondary.calls, 1, 'sendMail cae al secundario tras el fallo');

  // 5. Todos fallan → MailDeliveryError con el detalle de intentos.
  __resetMailCooldowns();
  const failA = fakeTransport('A', 'fail');
  const failB = fakeTransport('B', 'fail');
  let allFailed = false;
  let attemptsCount = 0;
  try {
    await sendMail(message, { config: mailConfig, transports: [failA, failB], useCooldown: false });
  } catch (err: any) {
    allFailed = err instanceof MailDeliveryError;
    attemptsCount = err?.attempts?.length || 0;
  }
  assert(allFailed, 'sendMail lanza MailDeliveryError si todos los proveedores fallan');
  assertEqual(attemptsCount, 2, 'MailDeliveryError incluye el detalle de cada intento');

  // 6. Sin proveedores configurados → error explícito.
  let noProviders = false;
  try {
    await sendMail(message, { config: mailConfig, transports: [] });
  } catch (err: any) {
    noProviders = err instanceof MailDeliveryError;
  }
  assert(noProviders, 'sendMail falla explícitamente sin proveedores');

  // 7. Circuit breaker: tras 3 fallos el proveedor caído se saltea.
  __resetMailCooldowns();
  const flaky = fakeTransport('FLAKY', 'fail');
  const solid = fakeTransport('SOLID', 'ok');
  for (let i = 0; i < 3; i += 1) {
    await sendMail(message, { config: mailConfig, transports: [flaky, solid] });
  }
  const cooldownRes = await sendMail(message, { config: mailConfig, transports: [flaky, solid] });
  assertEqual(cooldownRes.provider, 'SOLID', 'el circuit breaker saltea un proveedor caído');
  assertEqual(cooldownRes.attempts.length, 1, 'el proveedor en cooldown no se reintenta');
  __resetMailCooldowns();
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Validación de correo (tokens HMAC stateless) ───');

{
  const secret = 'x'.repeat(32);

  // 1. Roundtrip válido y normalización del email.
  const token = createConfirmToken({ pid: 'p_1', em: 'User@Example.COM' }, secret, 1000, 1_000);
  const verified = verifyConfirmToken(token, secret, 1_500);
  assert(verified.ok, 'verifyConfirmToken acepta un token recién emitido');
  assertEqual(verified.payload?.pid, 'p_1', 'el token conserva el person_id');
  assertEqual(verified.payload?.em, 'user@example.com', 'el token normaliza el email a minúsculas');

  // 2. Expirado.
  assertEqual(verifyConfirmToken(token, secret, 5_000).reason, 'expired', 'verifyConfirmToken rechaza tokens vencidos');

  // 3. Firma inválida (otro secreto) y payload adulterado.
  assertEqual(verifyConfirmToken(token, 'y'.repeat(32), 1_500).reason, 'signature', 'verifyConfirmToken rechaza otra clave');
  const parts = token.split('.');
  parts[1] = Buffer.from(JSON.stringify({ pid: 'hack', em: 'h@x.com', purpose: 'signup', iat: 1, exp: 9e12 })).toString('base64url');
  assertEqual(verifyConfirmToken(parts.join('.'), secret, 1_500).reason, 'signature', 'verifyConfirmToken rechaza un payload adulterado');

  // 4. Malformado y sin secreto.
  assertEqual(verifyConfirmToken('no-es-un-token', secret).reason, 'malformed', 'verifyConfirmToken rechaza tokens malformados');
  assertEqual(verifyConfirmToken(token, null).reason, 'secret', 'verifyConfirmToken exige un secreto configurado');

  // 5. Resolución del secreto (mínimo 16 caracteres, con prioridad).
  assertEqual(resolveEmailSecret({ EMAIL_TOKEN_SECRET: 'corto' } as NodeJS.ProcessEnv), null, 'resolveEmailSecret ignora secretos cortos');
  assertEqual(resolveEmailSecret({ EMAIL_TOKEN_SECRET: 'a'.repeat(20) } as NodeJS.ProcessEnv), 'a'.repeat(20), 'resolveEmailSecret usa EMAIL_TOKEN_SECRET');
  assertEqual(resolveEmailSecret({ ADMIN_PASSWORD: 'b'.repeat(20) } as NodeJS.ProcessEnv), 'b'.repeat(20), 'resolveEmailSecret cae a ADMIN_PASSWORD');

  // 6. Plantilla: el enlace aparece en HTML y texto.
  const mail = renderConfirmationEmail({ name: 'Ana', url: 'https://app.test/api/auth/confirm-email?token=abc', expiresHours: 24 });
  assert(mail.html.includes('https://app.test/api/auth/confirm-email?token=abc'), 'el HTML del correo incluye el enlace de confirmación');
  assert(mail.text.includes('https://app.test/api/auth/confirm-email?token=abc'), 'el texto plano del correo incluye el enlace');
  assert(mail.subject.toLowerCase().includes('cuenta'), 'el asunto menciona la confirmación de la cuenta');
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n─── TEST GROUP: Validación propia cableada en el servidor y la app ───');

{
  const fs = await import('fs');
  const serverSource = fs.readFileSync(new URL('../../server.ts', import.meta.url).pathname, 'utf-8');
  const appContextSource = fs.readFileSync(new URL('../context/AppContext.tsx', import.meta.url).pathname, 'utf-8');

  assert(serverSource.includes('ownEmailValidationActive'), 'el server activa la validación propia solo con mailer + secreto + migración');
  assert(serverSource.includes('supabaseEmailConfirm = cleanEmailConfirm || ownValidation'), 'el registro crea la identidad pre-confirmada cuando validamos nosotros');
  assert(serverSource.includes("app.get('/api/auth/confirm-email'"), 'existe el endpoint de confirmación por enlace');
  assert(serverSource.includes("app.post('/api/auth/resend-confirmation'"), 'existe el endpoint de reenvío propio');
  assert(serverSource.includes("app.post('/api/mail/test'"), 'existe un endpoint admin de prueba de correo');
  assert(
    /if \(primaryEmail && primaryEmail\.confirmed === false\)/.test(appContextSource),
    'el login bloquea solo cuando la casilla está explícitamente sin confirmar'
  );
  assert(
    appContextSource.includes('resendOwnEmailConfirmation'),
    'el reenvío intenta primero el servicio propio y cae a Supabase'
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n══════════════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('══════════════════════════════════════════════════════════════════\n');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    `security suite (${passed} assertions)`,
    () => {
      if (failed > 0) {
        throw new Error(`${failed} security assertions failed`);
      }
    }
  );
} else if (failed > 0) {
  process.exit(1);
}
