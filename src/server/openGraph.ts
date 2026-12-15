import type { SupabaseClient } from '@supabase/supabase-js';

export interface SocialMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl?: string;
  ogType?: 'profile' | 'website';
}

const OG_CACHE_TTL_MS = 5 * 60 * 1000;
const OG_CACHE_MAX_ENTRIES = 500;
const ogCache = new Map<string, { value: SocialMeta | null; expiresAt: number }>();

export function clearOgCacheForTests(): void {
  ogCache.clear();
}

export function escapeHtmlAttr(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function injectSocialMetaIntoHtml(baseHtml: string, meta: SocialMeta): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeOgType = escapeHtmlAttr(meta.ogType || 'website');

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property=["']og:type["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:type" content="${safeOgType}" />`
    );

  const extraTags = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  ];

  if (meta.imageUrl && (meta.imageUrl.startsWith('https://') || meta.imageUrl.startsWith('http://'))) {
    const safeImage = escapeHtmlAttr(meta.imageUrl);
    extraTags.push(`<meta property="og:image" content="${safeImage}" />`);
    extraTags.push(`<meta name="twitter:image" content="${safeImage}" />`);
  }

  return html.replace(/<\/head>/i, `    ${extraTags.join('\n    ')}\n  </head>`);
}

function getCachedOg(key: string): { hit: boolean; value: SocialMeta | null } {
  const entry = ogCache.get(key);
  if (!entry) return { hit: false, value: null };
  if (Date.now() > entry.expiresAt) {
    ogCache.delete(key);
    return { hit: false, value: null };
  }
  ogCache.delete(key);
  ogCache.set(key, entry);
  return { hit: true, value: entry.value };
}

function setCachedOg(key: string, value: SocialMeta | null): void {
  if (ogCache.has(key)) ogCache.delete(key);
  while (ogCache.size >= OG_CACHE_MAX_ENTRIES) {
    const oldestKey = ogCache.keys().next().value;
    if (!oldestKey) break;
    ogCache.delete(oldestKey);
  }
  ogCache.set(key, { value, expiresAt: Date.now() + OG_CACHE_TTL_MS });
}

type ParsedSocialTarget =
  | { kind: 'profile'; slug: string; recommend: boolean }
  | { kind: 'place'; slug: string };

function parseSocialPathname(pathname: string): ParsedSocialTarget | null {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';

  let m = cleanPath.match(/^\/es\/p\/([^/]+)\/recommend$/);
  if (m) return { kind: 'profile', slug: decodeURIComponent(m[1]), recommend: true };

  m = cleanPath.match(/^\/recommend\/([^/]+)$/);
  if (m) return { kind: 'profile', slug: decodeURIComponent(m[1]), recommend: true };

  m = cleanPath.match(/^\/(?:es\/)?p\/([^/]+)$/);
  if (m) return { kind: 'profile', slug: decodeURIComponent(m[1]), recommend: false };

  m = cleanPath.match(/^\/profile\/([^/]+)$/);
  if (m) return { kind: 'profile', slug: decodeURIComponent(m[1]), recommend: false };

  m = cleanPath.match(/^\/place\/([^/]+)$/);
  if (m) return { kind: 'place', slug: decodeURIComponent(m[1]) };

  return null;
}

function truncateDescription(raw: string, maxLen = 180): string {
  const normalized = (raw || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
}

export async function resolveRouteSocialMeta(
  pathname: string,
  baseUrl: string,
  readerClient: SupabaseClient | null
): Promise<SocialMeta | null> {
  const target = parseSocialPathname(pathname);
  if (!target) return null;

  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = (pathname || '/').startsWith('/') ? pathname : `/${pathname}`;
  const cacheKey = `${cleanBase}${cleanPath}`;
  const cached = getCachedOg(cacheKey);
  if (cached.hit) return cached.value;

  const fallbackLogo = `${cleanBase}/recommendcolors.svg`;

  if (!readerClient) {
    if (target.kind === 'profile') {
      const slugLabel = target.slug.replace(/-/g, ' ');
      const value: SocialMeta = {
        title: target.recommend
          ? `Recomendar a ${slugLabel} | Recommend.ar`
          : `${slugLabel} — Perfil Verificado | Recommend.ar`,
        description:
          'Identidad y reputación profesional verificada en Recommend.ar basada en recomendaciones reales y Trust Score en 10 dimensiones.',
        canonicalUrl: `${cleanBase}${cleanPath}`,
        imageUrl: fallbackLogo,
        ogType: 'profile',
      };
      setCachedOg(cacheKey, value);
      return value;
    }

    const placeLabel = target.slug.replace(/-/g, ' ');
    const value: SocialMeta = {
      title: `${placeLabel} — Establecimiento | Recommend.ar`,
      description: 'Establecimiento y equipo profesional en Recommend.ar.',
      canonicalUrl: `${cleanBase}${cleanPath}`,
      imageUrl: fallbackLogo,
      ogType: 'website',
    };
    setCachedOg(cacheKey, value);
    return value;
  }

  try {
    if (target.kind === 'profile') {
      const { data: person } = await readerClient
        .from('public_persons')
        .select('id, first_name, last_name, bio, avatar_url, declared_professions, slug')
        .eq('slug', target.slug)
        .eq('is_public', true)
        .maybeSingle();

      if (!person) {
        setCachedOg(cacheKey, null);
        return null;
      }

      const fullName = `${person.first_name || ''} ${person.last_name || ''}`.trim() || target.slug;
      const firstProfId = Array.isArray(person.declared_professions) ? person.declared_professions[0] : undefined;

      const [profRes, metricsRes] = await Promise.all([
        firstProfId
          ? readerClient.from('ref_professions').select('name_es').eq('id', firstProfId).maybeSingle()
          : Promise.resolve({ data: null }),
        readerClient
          .from('role_metrics')
          .select('trust_score, verified_endorsements, has_verified')
          .eq('person_id', person.id),
      ]);

      const profName = (profRes.data as { name_es?: string } | null)?.name_es;
      const metricsRows = (metricsRes.data || []) as Array<{
        trust_score?: number;
        verified_endorsements?: number;
        has_verified?: boolean;
      }>;
      const bestMetric = metricsRows.find((m) => m.has_verified && (m.verified_endorsements || 0) > 0) || metricsRows[0];
      const trustHint =
        bestMetric && bestMetric.trust_score
          ? `Trust Score ${Math.round(bestMetric.trust_score)} (${bestMetric.verified_endorsements || 0} avales verificados). `
          : '';

      const rawBio = typeof person.bio === 'string' && person.bio.trim() ? person.bio.trim() : '';
      const desc = truncateDescription(
        target.recommend
          ? `Dejá tu recomendación profesional para ${fullName}${profName ? ` (${profName})` : ''} en Recommend.ar.`
          : `${profName ? `${profName}. ` : ''}${trustHint}${rawBio || 'Perfil profesional verificado en Recommend.ar.'}`
      );

      const avatar = typeof person.avatar_url === 'string' ? person.avatar_url.trim() : '';
      const imageUrl =
        avatar.startsWith('https://') || avatar.startsWith('http://') ? avatar : fallbackLogo;

      const meta: SocialMeta = {
        title: target.recommend
          ? `Recomendar a ${fullName} | Recommend.ar`
          : `${fullName} — ${profName || 'Perfil Verificado'} | Recommend.ar`,
        description: desc,
        canonicalUrl: `${cleanBase}${cleanPath}`,
        imageUrl,
        ogType: 'profile',
      };
      setCachedOg(cacheKey, meta);
      return meta;
    }

    const { data: place } = await readerClient
      .from('public_places')
      .select('id, name, type, street, slug')
      .eq('slug', target.slug)
      .maybeSingle();

    if (!place) {
      setCachedOg(cacheKey, null);
      return null;
    }

    const meta: SocialMeta = {
      title: `${place.name} — Establecimiento | Recommend.ar`,
      description: truncateDescription(
        `${place.type || 'Establecimiento'}${place.street ? ` · ${place.street}` : ''}. Profesionales y recomendaciones verificadas en Recommend.ar.`
      ),
      canonicalUrl: `${cleanBase}${cleanPath}`,
      imageUrl: fallbackLogo,
      ogType: 'website',
    };
    setCachedOg(cacheKey, meta);
    return meta;
  } catch (err) {
    console.warn('[OpenGraph] Failed to resolve social meta:', err);
    return null;
  }
}
