import fs from 'fs';
import path from 'path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { mergeEntitiesById, mergeEntitiesByKey } from '../lib/supabaseService';
import {
  clearOgCacheForTests,
  escapeHtmlAttr,
  injectSocialMetaIntoHtml,
  resolveRouteSocialMeta,
} from '../server/openGraph';
import { PlacesTtlCache } from '../server/placesProxy';
import {
  buildPublicRuntimeConfig,
  buildRobotsTxt,
  injectRuntimeConfigIntoHtml,
  parseTrustProxySetting,
  resolveClientIp,
  shouldBlockSearchIndexing,
} from '../server/runtimeConfig';

const root = path.resolve(new URL('../..', import.meta.url).pathname);

let passed = 0;
let failed = 0;

function assert(condition: unknown, msg: string) {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${msg}`);
  } else {
    failed += 1;
    console.error(`  ✗ FAIL: ${msg}`);
  }
}

console.log('\n─── TEST GROUP: Bloque 5 Merge & Scalability Helpers ───');

// 1. mergeEntitiesById & mergeEntitiesByKey
{
  const existing = [
    { id: 'p1', name: 'Ana', bio: 'Original' },
    { id: 'p2', name: 'Luis', bio: 'Inicial' },
  ];
  const incoming = [
    { id: 'p2', name: 'Luis', bio: 'Actualizado' },
    { id: 'p3', name: 'Sofía', bio: 'Nueva' },
  ];
  const merged = mergeEntitiesById(existing, incoming);
  assert(merged.length === 3, `mergeEntitiesById produces 3 unique rows (got ${merged.length})`);
  assert(merged[0].id === 'p1' && merged[0].bio === 'Original', 'mergeEntitiesById preserves existing order and row p1');
  assert(merged[1].id === 'p2' && merged[1].bio === 'Actualizado', 'mergeEntitiesById merges partial override for p2');
  assert(merged[2].id === 'p3' && merged[2].name === 'Sofía', 'mergeEntitiesById appends new entity p3');

  const identsA = [{ person_id: 'p1', national_id_hash: 'h1', verified: false }];
  const identsB = [
    { person_id: 'p1', national_id_hash: 'h1', verified: true },
    { person_id: 'p2', national_id_hash: 'h2', verified: false },
  ];
  const mergedIdents = mergeEntitiesByKey(identsA, identsB, (i) => i.person_id);
  assert(mergedIdents.length === 2 && mergedIdents[0].verified === true, 'mergeEntitiesByKey merges by composite/alt key without duplicates');
}

// 2. OpenGraph HTML escaping & injection
{
  const escaped = escapeHtmlAttr(`Dr. <Test> & "XSS" 'quote'`);
  assert(
    escaped === 'Dr. &lt;Test&gt; &amp; &quot;XSS&quot; &#39;quote&#39;',
    `escapeHtmlAttr escapes special HTML chars (got ${escaped})`
  );

  const baseHtml = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default desc" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default desc" /><meta property="og:type" content="website" /></head><body></body></html>`;
  const xssAttempt = `Dr. Demo"><script>alert(1)</script>`;
  const injected = injectSocialMetaIntoHtml(baseHtml, {
    title: `${xssAttempt} | Recommend.ar`,
    description: `Bio "con comillas" & <tags>`,
    canonicalUrl: `https://recommend.ar/es/p/demo`,
    imageUrl: `https://cdn.example.com/avatar.jpg?a=1&b=2`,
    ogType: 'profile',
  });

  assert(!injected.includes('<script>alert(1)</script>'), 'injectSocialMetaIntoHtml blocks raw script XSS injection');
  assert(injected.includes('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;'), 'injectSocialMetaIntoHtml safely escapes injected quotes/tags');
  assert(injected.includes('<meta property="og:type" content="profile" />'), 'injectSocialMetaIntoHtml updates og:type');
  assert(injected.includes('<link rel="canonical" href="https://recommend.ar/es/p/demo" />'), 'injectSocialMetaIntoHtml inserts canonical link');
  assert(injected.includes('<meta property="og:image" content="https://cdn.example.com/avatar.jpg?a=1&amp;b=2" />'), 'injectSocialMetaIntoHtml inserts escaped og:image');
}

// 3. resolveRouteSocialMeta with mocked Supabase reader & TTL cache
{
  clearOgCacheForTests();
  let dbCalls = 0;

  const mockReader = {
    from(table: string) {
      dbCalls += 1;
      const chain: any = {
        _filters: {} as Record<string, unknown>,
        select() {
          return chain;
        },
        eq(col: string, val: unknown) {
          chain._filters[col] = val;
          return chain;
        },
        async maybeSingle() {
          if (table === 'public_persons') {
            return {
              data: {
                id: 'p_1',
                slug: 'ana-perez',
                first_name: 'Ana',
                last_name: 'Pérez',
                bio: 'Médica cardióloga especialista en prevención cardiovascular.',
                avatar_url: 'https://storage.recommend.ar/avatars/ana.jpg',
                declared_professions: ['prof_cardio'],
              },
              error: null,
            };
          }
          if (table === 'ref_professions') {
            return { data: { name_es: 'Cardiología' }, error: null };
          }
          if (table === 'public_places') {
            return {
              data: {
                id: 'pl_1',
                name: 'Clínica Misiones',
                type: 'Clínica',
                street: 'Av. Mitre 1200',
                slug: 'clinica-misiones',
              },
              error: null,
            };
          }
          return { data: null, error: null };
        },
        then(resolve: any) {
          if (table === 'role_metrics') {
            return Promise.resolve({
              data: [{ trust_score: 94.2, verified_endorsements: 8, has_verified: true }],
              error: null,
            }).then(resolve);
          }
          return Promise.resolve({ data: [], error: null }).then(resolve);
        },
      };
      return chain;
    },
  } as unknown as SupabaseClient;

  const profileMeta = await resolveRouteSocialMeta('/es/p/ana-perez', 'https://recommend.ar', mockReader);
  assert(profileMeta?.title === 'Ana Pérez — Cardiología | Recommend.ar', `profile OG title resolves (${profileMeta?.title})`);
  assert(profileMeta?.ogType === 'profile', 'profile OG sets ogType=profile');
  assert(profileMeta?.imageUrl === 'https://storage.recommend.ar/avatars/ana.jpg', 'profile OG resolves avatar image');
  assert((profileMeta?.description || '').includes('Trust Score 94'), 'profile OG includes Trust Score hint');

  const callsBeforeCache = dbCalls;
  const cachedMeta = await resolveRouteSocialMeta('/es/p/ana-perez', 'https://recommend.ar', mockReader);
  assert(cachedMeta?.title === profileMeta?.title && dbCalls === callsBeforeCache, 'resolveRouteSocialMeta uses TTL cache on repeated requests');

  const recMeta = await resolveRouteSocialMeta('/es/p/ana-perez/recommend', 'https://recommend.ar', mockReader);
  assert(recMeta?.title === 'Recomendar a Ana Pérez | Recommend.ar', `recommend route OG title (${recMeta?.title})`);

  const placeMeta = await resolveRouteSocialMeta('/place/clinica-misiones', 'https://recommend.ar', mockReader);
  assert(placeMeta?.title === 'Clínica Misiones — Establecimiento | Recommend.ar', `place route OG title (${placeMeta?.title})`);
  assert(placeMeta?.ogType === 'website', 'place route OG sets ogType=website');
}

// 4. PlacesTtlCache (hit, TTL expiry, LRU eviction)
{
  const cache = new PlacesTtlCache<string>(100, 2);
  cache.set('k1', 'v1');
  cache.set('k2', 'v2');
  assert(cache.get('k1') === 'v1', 'PlacesTtlCache returns hit and refreshes LRU recency');
  cache.set('k3', 'v3');
  assert(cache.size === 2, 'PlacesTtlCache enforces maxEntries=2');
  assert(cache.get('k2') === undefined && cache.get('k1') === 'v1' && cache.get('k3') === 'v3', 'PlacesTtlCache evicts least-recently-used key (k2)');

  const expiredCache = new PlacesTtlCache<string>(-1, 5);
  expiredCache.set('old', 'val');
  assert(expiredCache.get('old') === undefined && expiredCache.size === 0, 'PlacesTtlCache expires entries past TTL');
}

// 5. Architectural & Scalability Invariants
{
  const serviceSource = fs.readFileSync(path.join(root, 'src/lib/supabaseService.ts'), 'utf-8');
  for (const sym of [
    'PersistResult',
    'mergeEntitiesById',
    'mergeEntitiesByKey',
    'hydratePersonBySlug',
    'hydratePlaceBySlug',
    'searchPublicDirectory',
    'loadAuthenticatedUserDataFromSupabase',
  ]) {
    assert(serviceSource.includes(sym), `supabaseService.ts exports/defines ${sym}`);
  }
  assert(serviceSource.includes('.range('), 'supabaseService.ts paginates directory queries with .range(');
  const loadStateSlice = serviceSource.slice(
    serviceSource.indexOf('export async function loadStateFromSupabase'),
    serviceSource.indexOf('export async function hydratePersonBySlug')
  );
  assert(
    !loadStateSlice.includes("from('person_identities')") &&
      !loadStateSlice.includes("from('admin_users')") &&
      !loadStateSlice.includes("from('endorsements')"),
    'loadStateFromSupabase does not run private/heavy table dumps unconditionally on boot'
  );

  const dashboardTabs = [
    'DashboardAuthViews.tsx',
    'OverviewTab.tsx',
    'SchedulesTab.tsx',
    'PlanBillingTab.tsx',
    'CredentialsTab.tsx',
    'PlacesTab.tsx',
    'EndorsementsTab.tsx',
    'ProfileIdentityTab.tsx',
  ];
  for (const tabFile of dashboardTabs) {
    assert(
      fs.existsSync(path.join(root, 'src/components/dashboard', tabFile)),
      `src/components/dashboard/${tabFile} exists`
    );
  }

  const dashboardViewSrc = fs.readFileSync(path.join(root, 'src/components/views/DashboardView.tsx'), 'utf-8');
  const dashboardLineCount = dashboardViewSrc.split('\n').length;
  assert(dashboardLineCount < 1500, `DashboardView.tsx lines < 1500 (got ${dashboardLineCount})`);

  const profileTabSrc = fs.readFileSync(path.join(root, 'src/components/dashboard/ProfileIdentityTab.tsx'), 'utf-8');
  assert(
    !dashboardViewSrc.includes('import { processDocumentClientSide') &&
      !dashboardViewSrc.includes('import { extractPDFTextLayer') &&
      !profileTabSrc.includes('import { processDocumentClientSide') &&
      !profileTabSrc.includes('import { extractPDFTextLayer'),
    'DashboardView and ProfileIdentityTab have no static document-extraction imports'
  );

  const domainFiles = [
    'selectorsDomain.ts',
    'appointmentsQuotesDomain.ts',
    'placesCredentialsConnectionsDomain.ts',
  ];
  for (const df of domainFiles) {
    assert(
      fs.existsSync(path.join(root, 'src/context/domains', df)),
      `src/context/domains/${df} exists`
    );
  }

  const appContextLines = fs.readFileSync(path.join(root, 'src/context/AppContext.tsx'), 'utf-8').split('\n').length;
  assert(appContextLines < 3600, `AppContext.tsx lines < 3600 (got ${appContextLines})`);
}

console.log('\n─── TEST GROUP: Runtime Config Injection & Trust Proxy Hardening ───');
{
  const runtimeCfg = buildPublicRuntimeConfig({
    VITE_SUPABASE_URL: ' https://demo.supabase.co ',
    VITE_SUPABASE_ANON_KEY: 'anon-key-123',
    VITE_PASSWORD_PEPPER: 'pepper-abc',
    VITE_DEMO_MODE: 'true',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret',
    ADMIN_PASSWORD: 'admin-secret-password',
    CLOUDFLARED_TUNNEL_TOKEN: 'tunnel-secret-token',
  });
  assert(
    runtimeCfg.VITE_SUPABASE_URL === 'https://demo.supabase.co' &&
      runtimeCfg.VITE_SUPABASE_ANON_KEY === 'anon-key-123' &&
      runtimeCfg.VITE_PASSWORD_PEPPER === 'pepper-abc' &&
      runtimeCfg.VITE_DEMO_MODE === 'true',
    'buildPublicRuntimeConfig extracts trimmed allowlisted VITE_* variables'
  );
  assert(
    !('SUPABASE_SERVICE_ROLE_KEY' in runtimeCfg) &&
      !('ADMIN_PASSWORD' in runtimeCfg) &&
      !('CLOUDFLARED_TUNNEL_TOKEN' in runtimeCfg),
    'buildPublicRuntimeConfig never leaks server secrets'
  );

  const nonDemoCfg = buildPublicRuntimeConfig({
    VITE_SUPABASE_URL: 'https://prod.supabase.co',
    VITE_DEMO_MODE: 'false',
  });
  assert(nonDemoCfg.VITE_DEMO_MODE === undefined, 'buildPublicRuntimeConfig omits VITE_DEMO_MODE when not "true"');

  const html = '<!doctype html><html><head><title>App</title></head><body></body></html>';
  const emptyInjected = injectRuntimeConfigIntoHtml(html, {});
  assert(emptyInjected === html, 'injectRuntimeConfigIntoHtml leaves HTML untouched when config is empty');

  const injected = injectRuntimeConfigIntoHtml(html, {
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_PASSWORD_PEPPER: '</script><script>alert(1)</script>',
  });
  assert(
    injected.includes('window.__RECOMMEND_CONFIG__=') &&
      injected.includes('"VITE_SUPABASE_URL":"https://demo.supabase.co"'),
    'injectRuntimeConfigIntoHtml injects window.__RECOMMEND_CONFIG__ before </head>'
  );
  assert(
    !injected.includes('</script><script>alert(1)</script>') && injected.includes('\\u003c/script\\u003e'),
    'injectRuntimeConfigIntoHtml escapes < and > to block script tag breakout XSS'
  );

  assert(parseTrustProxySetting('true') === 1, 'parseTrustProxySetting("true") resolves to 1 hop');
  assert(parseTrustProxySetting('2') === 2, 'parseTrustProxySetting("2") resolves to 2 hops');
  assert(parseTrustProxySetting('99') === 5, 'parseTrustProxySetting("99") clamps to max 5 hops');
  assert(parseTrustProxySetting('false') === false, 'parseTrustProxySetting("false") disables proxy trust');
  assert(parseTrustProxySetting('0') === false, 'parseTrustProxySetting("0") disables proxy trust');
  assert(parseTrustProxySetting(undefined) === false, 'parseTrustProxySetting(undefined) disables proxy trust');

  assert(
    resolveClientIp(
      {
        headers: {
          'cf-connecting-ip': '203.0.113.10',
          'x-forwarded-for': '1.2.3.4, 203.0.113.10',
        },
        ip: '172.18.0.2',
        socket: { remoteAddress: '172.18.0.2' },
      },
      1
    ) === '203.0.113.10',
    'resolveClientIp prioritizes cf-connecting-ip when trustProxy is enabled'
  );
  assert(
    resolveClientIp(
      {
        headers: {
          'x-forwarded-for': '1.2.3.4, 198.51.100.7',
        },
        ip: '198.51.100.7',
        socket: { remoteAddress: '172.18.0.2' },
      },
      1
    ) === '198.51.100.7',
    'resolveClientIp falls back to req.ip instead of spoofable leftmost x-forwarded-for'
  );
  assert(
    resolveClientIp(
      {
        headers: {
          'cf-connecting-ip': '203.0.113.10',
          'x-forwarded-for': '1.2.3.4',
        },
        ip: '1.2.3.4',
        socket: { remoteAddress: '10.0.0.5' },
      },
      false
    ) === '10.0.0.5',
    'resolveClientIp ignores forwarding headers when trustProxy is false'
  );

  assert(shouldBlockSearchIndexing({ APP_NOINDEX: 'true' }) === true, 'shouldBlockSearchIndexing returns true for APP_NOINDEX=true');
  assert(shouldBlockSearchIndexing({ APP_NOINDEX: 'false' }) === false, 'shouldBlockSearchIndexing returns false for APP_NOINDEX=false');
  assert(shouldBlockSearchIndexing({}) === false, 'shouldBlockSearchIndexing defaults to false');

  const blockedRobots = buildRobotsTxt(true);
  const publicRobots = buildRobotsTxt(false);
  assert(blockedRobots.includes('Disallow: /') && !blockedRobots.includes('Allow: /'), 'buildRobotsTxt(true) blocks entire site');
  assert(publicRobots.includes('Allow: /') && publicRobots.includes('Disallow: /admin'), 'buildRobotsTxt(false) allows root while hiding /admin');
}

console.log('\n─── TEST GROUP: CI/CD Supply Chain & Container Hardening ───');
{
  const requiredCiFiles = [
    '.github/workflows/ci.yml',
    '.github/workflows/deploy.yml',
    '.github/dependabot.yml',
    'docker-compose.staging.yml',
    'scripts/deploy_remote.sh',
  ];
  for (const relPath of requiredCiFiles) {
    assert(fs.existsSync(path.join(root, relPath)), `${relPath} exists`);
  }

  for (const wf of ['.github/workflows/ci.yml', '.github/workflows/deploy.yml']) {
    const wfContent = fs.readFileSync(path.join(root, wf), 'utf-8');
    const usesLines = wfContent
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^(- )?uses:\s*/.test(l));
    assert(usesLines.length > 0, `${wf} declares GitHub Actions uses: steps`);
    const allPinned = usesLines.every((l) => /@[a-f0-9]{40}\b/.test(l));
    assert(allPinned, `All actions in ${wf} are pinned to 40-char commit SHAs`);
  }

  const baseCompose = fs.readFileSync(path.join(root, 'docker-compose.yml'), 'utf-8');
  assert(baseCompose.includes('no-new-privileges:true'), 'docker-compose.yml enforces no-new-privileges:true');
  assert(baseCompose.includes('cap_drop:') && baseCompose.includes('- ALL'), 'docker-compose.yml drops ALL capabilities');
  assert(baseCompose.includes('read_only: true'), 'docker-compose.yml sets read_only: true root filesystem');
}

console.log('\n══════════════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('══════════════════════════════════════════════════════════════════\n');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    `bloque 5 scalability modular seo suite (${passed} assertions)`,
    () => {
      if (failed > 0) {
        throw new Error(`${failed} bloque 5 assertions failed`);
      }
    }
  );
} else if (failed > 0) {
  process.exit(1);
}
