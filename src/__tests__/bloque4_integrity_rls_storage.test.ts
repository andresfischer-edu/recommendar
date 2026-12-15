import fs from 'fs';
import path from 'path';

import { clampEndorsementScores, recalculateRoleMetrics } from '../lib/reputationCalc';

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

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../');

// 1. clampEndorsementScores
{
  const r = clampEndorsementScores({ punctuality: -5, communication: 150, price_quality: NaN, effectiveness: undefined } as any);
  assert(r.punctuality === 0, 'clamp punctuality <0 -> 0');
  assert(r.communication === 100, 'clamp communication >100 -> 100');
  assert(r.price_quality === 75, 'clamp NaN -> 75');
  assert(r.effectiveness === 75, 'clamp undefined -> 75');
}

// recalculateRoleMetrics 0 avales
{
  const m = recalculateRoleMetrics('p1', 'prof1', [], []);
  assert(m.trust_score === 0, '0 avales trust_score 0');
  assert(m.total_endorsements === 0, '0 avales total_endorsements 0');
}

// only none
{
  const e = { id: 'e1', voter_person_id: 'v1', person_id: 'p1', profession_id: 'prof1', scores: { punctuality: 90 } as any, is_public: false, source: 'social', verification_source: 'none', counts_toward_trust_score: false, visibility: 'public' } as any;
  const m = recalculateRoleMetrics('p1', 'prof1', [e], []);
  assert(m.trust_score === 0, 'none trust_score 0');
  assert(m.has_verified === false, 'none has_verified false');
}

// verified appointment
{
  const e = { id: 'e2', voter_person_id: 'v2', person_id: 'p1', profession_id: 'prof1', scores: { punctuality: 90 } as any, is_public: false, source: 'social', verification_source: 'appointment', counts_toward_trust_score: true, visibility: 'public' } as any;
  const m1 = recalculateRoleMetrics('p1', 'prof1', [e], [{ id: 'p1', verification_level: 1 } as any]);
  assert(m1.trust_score > 0, 'verified trust_score > 0');
  assert(m1.has_verified === true, 'verified has_verified true');
  assert(m1.breakdown.verification_score === 70, 'level1 verification_score 70');
  const m2 = recalculateRoleMetrics('p1', 'prof1', [e], [{ id: 'p1', verification_level: 2 } as any]);
  assert(m2.breakdown.verification_score === 100, 'level2 verification_score 100');
}

// existingMetricId
{
  const m = recalculateRoleMetrics('p1', 'prof1', [], [], 'existing-id');
  assert(m.id === 'existing-id', 'existingMetricId respected');
}

// 2. Static sql
const schema = fs.readFileSync(path.join(root, 'supabase/schema.sql'), 'utf-8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/0015_bloque4_integrity_rls_storage.sql'), 'utf-8');

for (const [name, content] of [['schema.sql', schema], ['migration', migration]]) {
  assert(content.includes("is_connection_owner(user_id)"), `${name} has is_connection_owner(user_id)`);
  const userConnLines = content.split('\n').filter((l) => /ON\s+user_connections\b/i.test(l) && /POLICY/i.test(l));
  assert(userConnLines.length >= 4, `${name} defines user_connections RLS policies`);
  assert(
    userConnLines.every((l) => !l.includes('is_person_owner(person_id)')),
    `${name} has no inverted is_person_owner(person_id) on user_connections`
  );
  assert(!content.includes('CREATE POLICY "Authenticated read on premium_requests"'), `${name} no Authenticated read on premium_requests`);
  assert(!content.includes('CREATE POLICY "Admin update premium_requests"'), `${name} no Admin update premium_requests`);

  for (const token of ['uq_user_connections_user_person', 'Owner read on premium_requests', 'chk_endorsements_no_self_vote', 'uq_endorsements_voter_person_prof', 'uq_role_metrics_person_prof', 'enforce_endorsement_integrity', 'recalculate_role_metrics_for', 'privacy_deletion_requests', 'avatars', 'verification-docs']) {
    assert(content.includes(token), `${name} contains ${token}`);
  }
  assert(
    content.includes('verification_docs_owner_select') &&
      !content.includes('USING (bucket_id = \'verification-docs\')') &&
      !/CREATE POLICY[^\n]*verification-docs[^\n]*USING\s*\(\s*true\s*\)/i.test(content),
    `${name} verification-docs requires owner check (no public read)`
  );
}

// schema.sql no Insert/Update own role_metrics, no policies on privacy_deletion_requests
assert(!schema.includes('Insert own role_metrics'), 'schema no Insert own role_metrics');
assert(!schema.includes('Update own role_metrics'), 'schema no Update own role_metrics');
// no SELECT/INSERT/UPDATE policies on privacy_deletion_requests
const lower = schema.toLowerCase();
// check no policy lines referencing privacy_deletion_requests with select/insert/update
const lines = schema.split('\n');
const privLines = lines.filter(l => /privacy_deletion_requests/i.test(l));
const hasPolicy = privLines.some(l => /create policy|for (select|insert|update)/i.test(l));
assert(!hasPolicy, 'schema no SELECT/INSERT/UPDATE policies on privacy_deletion_requests');

// 3. Static code
const service = fs.readFileSync(path.join(root, 'src/lib/supabaseService.ts'), 'utf-8');
assert(!service.includes(".from('role_metrics').upsert"), "supabaseService no .from('role_metrics').upsert");
assert(!service.includes('professional_person_id'), 'supabaseService no professional_person_id');

const server = fs.readFileSync(path.join(root, 'server.ts'), 'utf-8');
for (const token of ['/api/endorsements', '/api/account/delete', '/api/privacy/deletion-request', '/api/storage/upload', '/api/storage/signed-url', 'detectAllowedMime', 'purgePersonAccount', 'approve_premium_request', 'reject_premium_request', 'list_deletion_requests', 'resolve_deletion_request']) {
  assert(server.includes(token), `server.ts contains ${token}`);
}

const dispute = fs.readFileSync(path.join(root, 'src/components/views/IdentityDisputeView.tsx'), 'utf-8');
// protects handleQuickFillDemo behind IS_DEMO_MODE
assert(/IS_DEMO_MODE[\s\S]{0,200}handleQuickFillDemo|handleQuickFillDemo[\s\S]{0,200}IS_DEMO_MODE/.test(dispute), 'IdentityDisputeView protects handleQuickFillDemo with IS_DEMO_MODE');

console.log('\n══════════════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('DONE');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    `bloque 4 integrity rls storage suite (${passed} assertions)`,
    () => {
      if (failed > 0) {
        throw new Error(`${failed} bloque 4 assertions failed`);
      }
    }
  );
} else if (failed > 0) {
  process.exit(1);
}