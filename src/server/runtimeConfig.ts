/**
 * Public runtime configuration injection and reverse-proxy trust helpers.
 */

export interface PublicRuntimeConfig {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_PASSWORD_PEPPER?: string;
  VITE_DEMO_MODE?: string;
}

const MAX_TRUSTED_PROXY_HOPS = 5;

/**
 * Extracts strictly allowlisted public frontend configuration from env vars.
 * Never includes server secrets (service role keys, admin credentials, tokens).
 */
export function buildPublicRuntimeConfig(env: NodeJS.ProcessEnv = process.env): PublicRuntimeConfig {
  const config: PublicRuntimeConfig = {};

  const supabaseUrl = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : '';
  if (supabaseUrl) {
    config.VITE_SUPABASE_URL = supabaseUrl;
  }

  const supabaseAnonKey =
    typeof env.VITE_SUPABASE_ANON_KEY === 'string' ? env.VITE_SUPABASE_ANON_KEY.trim() : '';
  if (supabaseAnonKey) {
    config.VITE_SUPABASE_ANON_KEY = supabaseAnonKey;
  }

  const passwordPepper =
    typeof env.VITE_PASSWORD_PEPPER === 'string' ? env.VITE_PASSWORD_PEPPER.trim() : '';
  if (passwordPepper) {
    config.VITE_PASSWORD_PEPPER = passwordPepper;
  }

  if (env.VITE_DEMO_MODE === 'true') {
    config.VITE_DEMO_MODE = 'true';
  }

  return config;
}

/**
 * Safely serializes allowlisted runtime config into a `<script>` before `</head>`.
 */
export function injectRuntimeConfigIntoHtml(baseHtml: string, config: PublicRuntimeConfig): string {
  if (Object.keys(config).length === 0) {
    return baseHtml;
  }

  const safeJson = JSON.stringify(config)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return baseHtml.replace(
    /<\/head>/i,
    `    <script>window.__RECOMMEND_CONFIG__=${safeJson};</script>\n  </head>`
  );
}

/**
 * Parses `TRUST_PROXY` into a bounded Express hop count (`1..5`) or `false`.
 * `"true"` maps to `1` hop (e.g. Cloudflare Tunnel or Caddy), avoiding unbounded trust.
 */
export function parseTrustProxySetting(raw: string | undefined): number | false {
  const normalized = (raw || '').trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  if (normalized === 'true') {
    return 1;
  }
  if (/^\d+$/.test(normalized)) {
    const hops = Number(normalized);
    if (hops <= 0) {
      return false;
    }
    return Math.min(hops, MAX_TRUSTED_PROXY_HOPS);
  }
  return false;
}

export interface ClientIpRequestLike {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}

/**
 * Resolves the caller's IP without trusting spoofable leftmost `X-Forwarded-For` hops.
 */
export function resolveClientIp(req: ClientIpRequestLike, trustProxy: number | false): string {
  if (typeof trustProxy === 'number' && trustProxy > 0) {
    const cfConnectingIp = req.headers['cf-connecting-ip'];
    const rawCfIp = Array.isArray(cfConnectingIp) ? cfConnectingIp[0] : cfConnectingIp;
    const trimmedCfIp = typeof rawCfIp === 'string' ? rawCfIp.trim() : '';
    if (trimmedCfIp) {
      return trimmedCfIp;
    }

    const expressIp = typeof req.ip === 'string' ? req.ip.trim() : '';
    if (expressIp) {
      return expressIp;
    }
  }

  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Returns true when `APP_NOINDEX=true` (recommended for dev/staging environments).
 */
export function shouldBlockSearchIndexing(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.APP_NOINDEX || '').trim().toLowerCase() === 'true';
}

/**
 * Generates `/robots.txt` dynamically according to environment indexability.
 */
export function buildRobotsTxt(blockIndexing: boolean): string {
  if (blockIndexing) {
    return 'User-agent: *\nDisallow: /\n';
  }
  return ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /dashboard', 'Disallow: /api/', ''].join('\n');
}
