import fs from 'fs';
import path from 'path';

import { IS_DEMO_MODE, getInitialState } from '../lib/storage';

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

// 1. Inexistencia de carpetas/archivos obsoletos y existencia de opencode.json
for (const obsolete of ['lib', 'components', 'bun.lock', '.opencode.json']) {
  const p = path.join(root, obsolete);
  assert(!fs.existsSync(p), `${obsolete} no existe en la raíz del proyecto`);
}
const opencodePath = path.join(root, 'opencode.json');
assert(fs.existsSync(opencodePath), 'opencode.json existe en la raíz');
try {
  JSON.parse(fs.readFileSync(opencodePath, 'utf-8'));
  assert(true, 'opencode.json es JSON válido');
} catch {
  assert(false, 'opencode.json es JSON válido');
}

// 2. package.json dependencies
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
assert(!pkg.dependencies || !('@google/genai' in pkg.dependencies), 'package.json dependencies no contiene @google/genai');
assert(!pkg.dependencies || !('vite' in pkg.dependencies), 'package.json dependencies no contiene vite');

// 3. IS_DEMO_MODE default false
assert(IS_DEMO_MODE === false, 'IS_DEMO_MODE === false por defecto');
const state = getInitialState();
assert(state.persons.length === 0, 'getInitialState persons.length === 0');
assert(state.places.length === 0, 'getInitialState places.length === 0');
assert(state.endorsements.length === 0, 'getInitialState endorsements.length === 0');
assert(state.countries.length > 0, 'getInitialState countries.length > 0');
assert(state.professions.length > 0, 'getInitialState professions.length > 0');
assert(state.specialties.length > 0, 'getInitialState specialties.length > 0');

// 4. server.ts checks
const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf-8');
assert(serverSource.includes("camera=(self)"), 'server.ts Permissions-Policy incluye camera=(self)');
assert(serverSource.includes("geolocation=(self)"), 'server.ts Permissions-Policy incluye geolocation=(self)');
assert(!serverSource.includes('+54 9 376 400-0000'), 'server.ts no contiene +54 9 376 400-0000');
assert(!/from\s+['"]vite['"]/.test(serverSource), 'server.ts no importa estáticamente from vite');
assert(serverSource.includes('license_or_degree'), 'server.ts approve_doc distingue license_or_degree');
assert(serverSource.includes('id_front') && serverSource.includes('id_back'), 'server.ts approve_doc exige id_front/id_back');
assert(serverSource.includes('verification_level: 2'), 'server.ts asigna verification_level: 2');
assert(!serverSource.includes('count < 3'), 'server.ts confirm_level2 sin count < 3');
assert(serverSource.includes('credentials'), 'server.ts list_verifications devuelve credentials');

// 5. supabase views
for (const f of ['supabase/schema.sql', 'supabase/migrations/0014_public_places_view.sql']) {
  const src = fs.readFileSync(path.join(root, f), 'utf-8');
  const viewMatch = src.match(/CREATE OR REPLACE VIEW public\.public_places AS[\s\S]*?;/i);
  const view = viewMatch ? viewMatch[0] : '';
  assert(Boolean(view), `${f}: existe CREATE OR REPLACE VIEW public.public_places`);
  assert(view.includes('claim_status'), `${f}: public_places expone claim_status`);
  assert(view.includes('google_place'), `${f}: public_places expone google_place`);
  for (const col of ['phone', 'created_by_person_id', 'owner_person_id', 'claimed_by_person_id']) {
    assert(!view.includes(col), `${f}: public_places excluye ${col}`);
  }
}

// 6. AppContext.tsx
const appContextSource = fs.readFileSync(path.join(root, 'src/context/AppContext.tsx'), 'utf-8');
assert(appContextSource.includes('?? prev.'), 'AppContext usa ?? prev. en hidratación');
assert(appContextSource.includes('id_front') && appContextSource.includes('id_back'), 'AppContext valida ambos lados del DNI');
assert(appContextSource.includes('verification_level: 2'), 'AppContext asigna verification_level: 2 en approvePersonDoc');

console.log('\n══════════════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('══════════════════════════════════════════════════════════════════\n');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    `bloque 1 y 2 suite (${passed} assertions)`,
    () => {
      if (failed > 0) {
        throw new Error(`${failed} bloque 1 y 2 assertions failed`);
      }
    }
  );
} else if (failed > 0) {
  process.exit(1);
}