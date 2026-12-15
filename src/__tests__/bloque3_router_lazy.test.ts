import fs from 'fs';
import path from 'path';

import { parseLocationToRoute, buildUrlFromRoute, getRouteDocumentTitle } from '../lib/router';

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

// 1. Roundtrips
function rt(pathname: string, search: string = '', expectedRoute?: any, expectedBuild?: string) {
  const route = parseLocationToRoute(pathname, search);
  if (expectedRoute) {
    assert(JSON.stringify(route) === JSON.stringify(expectedRoute), `parse ${pathname}${search} -> ${JSON.stringify(expectedRoute)}`);
  }
  const built = buildUrlFromRoute(route, search);
  if (expectedBuild) {
    assert(built === expectedBuild, `build ${pathname}${search} -> ${expectedBuild} (got ${built})`);
  }
  return { route, built };
}

rt('/', '', { view: 'home' }, '/');
rt('/auth/callback', '?code=xyz', { view: 'home' }, '/');
// auth/callback parses to home; build -> '/'

rt('/about', '', { view: 'about' }, '/about');

// search
{
  const route = parseLocationToRoute('/search', '?q=cardio&city=city_pos');
  assert(JSON.stringify(route) === JSON.stringify({ view: 'search', param: 'q=cardio&city=city_pos' }), 'parse /search?q=cardio&city=city_pos');
  const built = buildUrlFromRoute(route);
  assert(built === '/search?q=cardio&city=city_pos', `build search -> /search?q=cardio&city=city_pos (got ${built})`);
}

// profile es/p and p
for (const p of ['/es/p/santiago-albarracin', '/p/santiago-albarracin']) {
  const route = parseLocationToRoute(p);
  assert(JSON.stringify(route) === JSON.stringify({ view: 'profile', param: 'santiago-albarracin' }), `parse ${p} -> profile santiago-albarracin`);
}
{
  const route = { view: 'profile', param: 'santiago-albarracin' };
  const built = buildUrlFromRoute(route as any);
  assert(built === '/es/p/santiago-albarracin', `build profile -> /es/p/santiago-albarracin (got ${built})`);
}

// recommend
for (const p of ['/es/p/santiago-albarracin/recommend?role=role_1', '/recommend/santiago-albarracin?role=role_1']) {
  // parse with search
  const search = '?role=role_1';
  const pathname = p.split('?')[0];
  const route = parseLocationToRoute(pathname, search);
  assert(JSON.stringify(route) === JSON.stringify({ view: 'recommend', param: 'santiago-albarracin?role=role_1' }), `parse ${p} -> recommend santiago-albarracin?role=role_1`);
}
{
  const route = { view: 'recommend', param: 'santiago-albarracin?role=role_1' };
  const built = buildUrlFromRoute(route as any);
  assert(built === '/es/p/santiago-albarracin/recommend?role=role_1', `build recommend -> /es/p/santiago-albarracin/recommend?role=role_1 (got ${built})`);
}

rt('/places', '', { view: 'places' }, '/places');
rt('/place/clinica-norte', '', { view: 'place', param: 'clinica-norte' }, '/place/clinica-norte');

rt('/claim', '', { view: 'claim' }, '/claim');
rt('/claim/martin-benitez', '', { view: 'claim', param: 'martin-benitez' }, '/claim/martin-benitez');

rt('/dispute/martin-benitez', '', { view: 'dispute', param: 'martin-benitez' }, '/dispute/martin-benitez');

rt('/register', '', { view: 'register' }, '/register');

rt('/dashboard', '', { view: 'dashboard' }, '/dashboard');
rt('/dashboard/plan', '', { view: 'dashboard', param: 'plan' }, '/dashboard/plan');

rt('/admin', '', { view: 'admin' }, '/admin');

rt('/derecho-al-olvido', '', { view: 'derecho-al-olvido' }, '/derecho-al-olvido');

// dbg preservation
{
  const route = parseLocationToRoute('/about');
  const built = buildUrlFromRoute(route, '?dbg=1');
  assert(built.includes('dbg=1'), `build preserves dbg=1 (got ${built})`);
}

// ignore emailConfirmed
{
  const route = parseLocationToRoute('/search', '?emailConfirmed=1&q=medico');
  assert(JSON.stringify(route) === JSON.stringify({ view: 'search', param: 'q=medico' }), `parse ignores emailConfirmed (got ${JSON.stringify(route)})`);
}

// 2. getRouteDocumentTitle
{
  const t1 = getRouteDocumentTitle({ view: 'profile' }, { personName: 'Dr. Santiago Albarracín' });
  assert(t1 === 'Dr. Santiago Albarracín — Perfil Verificado | Recommend.ar', `title profile (got ${t1})`);
  const t2 = getRouteDocumentTitle({ view: 'place' }, { placeName: 'Clínica Norte' });
  assert(t2 === 'Clínica Norte — Establecimiento | Recommend.ar', `title place (got ${t2})`);
}

// 3. Static checks
const appSource = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf-8');
assert(appSource.includes('lazy('), 'App.tsx contains lazy(');
assert(appSource.includes('Suspense'), 'App.tsx contains Suspense');
assert(appSource.includes('popstate'), 'App.tsx contains popstate');
assert(appSource.includes('pushState'), 'App.tsx contains pushState');

for (const f of ['src/components/views/DashboardView.tsx', 'src/components/views/IdentityDisputeView.tsx']) {
  const src = fs.readFileSync(path.join(root, f), 'utf-8');
  assert(!src.includes('import { processDocumentClientSide'), `${f} no static import processDocumentClientSide`);
  assert(!src.includes('import { extractPDFTextLayer'), `${f} no static import extractPDFTextLayer`);
}

// 4. dist/assets
const assetsDir = path.join(root, 'dist/assets');
if (fs.existsSync(assetsDir)) {
  const files = fs.readdirSync(assetsDir);
  const jsChunks = files.filter((f) => f.endsWith('.js'));
  assert(jsChunks.length >= 5, `dist/assets has >=5 js chunks (got ${jsChunks.length})`);
  const entry = files.find((f) => /^index-.*\.js$/.test(f));
  if (entry) {
    const stat = fs.statSync(path.join(assetsDir, entry));
    assert(stat.size < 650 * 1024, `entry chunk < 650KB (got ${stat.size})`);
  }
}

console.log('\n══════════════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('══════════════════════════════════════════════════════════════════\n');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    `bloque 3 router lazy suite (${passed} assertions)`,
    () => {
      if (failed > 0) {
        throw new Error(`${failed} bloque 3 assertions failed`);
      }
    }
  );
} else if (failed > 0) {
  process.exit(1);
}