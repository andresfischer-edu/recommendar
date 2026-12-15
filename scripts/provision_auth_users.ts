/**
 * Provision real Supabase Auth users for the seeded profiles (FIX #3).
 *
 * Creates auth.users rows with a known password (DEMO_PASSWORD) so that:
 *   • Claim flows using Supabase Auth OTP can match a real email account.
 *   • OAuth linking (after sign-in) resolves auth_user_id locally.
 *
 * Requirements (env via .env):
 *   SUPABASE_URL               – project API URL
 *   SUPABASE_SERVICE_ROLE_KEY  – service-role key (bypasses RLS for auth admin API)
 *   DATABASE_URL               – direct Postgres connection for the persons row update
 *
 * Run:
 *   npx tsx scripts/provision_auth_users.ts
 *
 * The script is idempotent: it skips auth users that already exist (by email) and
 * only back-fills persons.auth_user_id when the current value is NULL or differs.
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { Client } from 'pg';

const DEMO_PASSWORD = 'demo2026';

// Seed personas that are pre-claimed (have auth_user_id in the seed) and their
// primary registered email. Only these get a real auth account.
const PROVISION: Array<{ personId: string; email: string | null }> = [
  { personId: 'p_santiago',   email: 'santiago.albarracin@recommend.ar' },
  { personId: 'p_luciana',    email: 'luciana.varela@dentalnorte.com.ar' },
  { personId: 'p_florencia',  email: 'lic.moralesflorencia@gmail.com' },
  { personId: 'p_joaquin',    email: null }, // no primary email in seed
];

async function main() {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const DATABASE_URL = process.env.DATABASE_URL;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !DATABASE_URL) {
    console.error('Error: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and DATABASE_URL must all be set in .env');
    process.exit(1);
  }

  const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const pg = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  await pg.connect();
  console.log('Connected to Postgres.');

  let created = 0;
  let skipped = 0;
  let updated = 0;

  for (const { personId, email } of PROVISION) {
    if (!email) {
      console.log(`  skip ${personId}: no email configured`);
      skipped++;
      continue;
    }

    // Check if auth user already exists (by email)
    const { data: listRes, error: listErr } = await supabaseAdmin.auth.admin.listUsers();
    const existing = (listRes?.users || []).find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (listErr || !existing) {
      // Create new auth user
      const { data: createRes, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { recommend_person_id: personId },
      });
      if (createErr || !createRes?.user?.id) {
        console.error(`  fail ${personId} (${email}): ${createErr?.message}`);
        continue;
      }
      const authUserId = createRes.user.id;
      console.log(`  created auth user ${authUserId} for ${email}`);
      await pg.query(
        'UPDATE persons SET auth_user_id = $1 WHERE id = $2',
        [authUserId, personId]
      );
      console.log(`  updated persons.auth_user_id for ${personId}`);
      created++;
      updated++;
    } else {
      console.log(`  exists ${email} (${existing.id})`);
      const res = await pg.query(
        'UPDATE persons SET auth_user_id = $1 WHERE id = $2 AND (auth_user_id IS NULL OR auth_user_id != $1)',
        [existing.id, personId]
      );
      if (res.rowCount && res.rowCount > 0) {
        console.log(`  updated persons.auth_user_id for ${personId}`);
        updated++;
      }
      skipped++;
    }
  }

  await pg.end();
  console.log(`\nDone. created=${created} skipped=${skipped} rows_updated=${updated}`);
}

main().catch((e) => {
  console.error('Fatal:', e);
  process.exit(1);
});
