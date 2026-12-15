import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { createClient as createSupabaseClient, SupabaseClient } from '@supabase/supabase-js';
import { recalculateRoleMetrics, clampEndorsementScores } from './src/lib/reputationCalc';
import { sendMail, isMailerConfigured, describeMailProviders, MailDeliveryError } from './src/server/mailer';
import {
  createConfirmToken,
  verifyConfirmToken,
  confirmTokenTtlMs,
  resolveEmailSecret,
  buildConfirmationUrl,
  renderConfirmationEmail,
} from './src/server/emailValidation';
import { injectSocialMetaIntoHtml, resolveRouteSocialMeta } from './src/server/openGraph';
import { registerGooglePlacesRoutes } from './src/server/placesProxy';
import {
  buildPublicRuntimeConfig,
  buildRobotsTxt,
  injectRuntimeConfigIntoHtml,
  parseTrustProxySetting,
  resolveClientIp,
  shouldBlockSearchIndexing,
} from './src/server/runtimeConfig';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const APP_NOINDEX = shouldBlockSearchIndexing(process.env);
const APP_VERSION = (process.env.APP_VERSION || '').trim();

// Detrás de Cloudflare/Tunnel/Caddy el servidor recibe conexiones HTTP internas;
// TRUST_PROXY acepta "true" (1 salto) o un entero 1..5 para confiar de forma acotada
// en X-Forwarded-* y CF-Connecting-IP sin abrir spoofing arbitrario.
const TRUST_PROXY = parseTrustProxySetting(process.env.TRUST_PROXY);
if (TRUST_PROXY) {
  app.set('trust proxy', TRUST_PROXY);
}

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // X-Frame-Options is intentionally omitted so the applet can render inside AI Studio's preview iframe
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self), payment=()');
  if (APP_NOINDEX) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// In production, redirect plain HTTP to HTTPS (safe only when sitting behind a TLS
// terminator that sets X-Forwarded-Proto; app.use order matters, so register first).
app.use((req, res, next) => {
  // Los probes de salud (Docker/Caddy/k8s) llegan por HTTP plano dentro de la red
  // privada; redirigirlos a HTTPS haría fallar el healthcheck. Se exceptúa.
  if (req.path === '/api/health') return next();
  if (
    process.env.NODE_ENV === 'production' &&
    !req.secure &&
    req.headers['x-forwarded-proto'] !== 'https'
  ) {
    const host = req.headers.host;
    if (host) return res.redirect(`https://${host}${req.originalUrl}`);
  }
  next();
});

// JSON body parser with strict size limits to prevent body-inflation attacks
app.use(express.json({ limit: '100kb' }));

// Simple in-memory sliding window rate limiter for API endpoints.
// X-Forwarded-For is ONLY trusted when explicitly behind a known reverse proxy;
// otherwise an attacker can spoof it to reset their own limit.
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 60; // 60 requests/min

const getClientIp = (req: express.Request): string => resolveClientIp(req, TRUST_PROXY);

const apiRateLimiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const clientData = rateLimitMap.get(ip);

  if (!clientData || now > clientData.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  if (clientData.count >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({ error: 'Demasiadas solicitudes. Por favor intente más tarde.' });
  }

  clientData.count += 1;
  next();
};

app.use('/api', apiRateLimiter);

// Periodically drop expired rate-limit entries to avoid a slow memory leak
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of rateLimitMap) {
    if (now > data.resetTime) rateLimitMap.delete(ip);
  }
}, RATE_LIMIT_WINDOW_MS * 5).unref();


// ------------------------------------------------------------------------------
// ADMIN AUTH (server-side session, never trusted from the client)
// ------------------------------------------------------------------------------
const ADMIN_EMAIL = 'admin@recommend.ar';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Super Administrador Recommend.ar';
const ADMIN_COOKIE = 'recommend_admin_session';
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
// The session signing secret. ADMIN_PASSWORD doubles as the secret (it's already
// server-only), but a dedicated ADMIN_SESSION_SECRET is preferred.
const ADMIN_SESSION_SECRET = (process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '').trim();
const adminAuthEnabled = ADMIN_SESSION_SECRET.length >= 16;

// Supabase service-role client used ONLY on the server for admin mutations.
// Never expose the service role key to the frontend.
const supabaseAdmin: SupabaseClient | null = (() => {
  const url = (process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (url && serviceKey) {
    return createSupabaseClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return null;
})();

const supabasePublicReader: SupabaseClient | null = (() => {
  const url = (process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (url && anonKey) {
    return createSupabaseClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return null;
})();

// Startup configuration validation: surface broken/missing server-only config
// loudly instead of degrading silently at runtime.
{
  const warnings: string[] = [];
  if (!(process.env.ADMIN_PASSWORD || '').trim()) warnings.push('ADMIN_PASSWORD is not set — admin login disabled.');
  if (ADMIN_SESSION_SECRET.length < 16) warnings.push('ADMIN_SESSION_SECRET/ADMIN_PASSWORD too short (<16 chars) — admin login disabled.');
  if (!(process.env.VITE_SUPABASE_URL || '').trim() || !(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()) {
    warnings.push('VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing — admin mutations unavailable.');
  }
  if (warnings.length) {
    console.error('[server] Configuration warnings:\n  - ' + warnings.join('\n  - '));
  }
}

const readCookies = (req: express.Request): Record<string, string> => {
  const out: Record<string, string> = {};
  const header = req.headers.cookie || '';
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      out[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  });
  return out;
};

const createAdminToken = (): string => {
  const payload = Buffer.from(`${ADMIN_EMAIL}.${Date.now() + ADMIN_SESSION_TTL_MS}`).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
};

const validateAdminToken = (token: string): boolean => {
  if (!adminAuthEnabled || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  const decoded = Buffer.from(payload, 'base64url').toString('utf-8');
  const dotIdx = decoded.lastIndexOf('.');
  if (dotIdx <= 0) return false;
  const email = decoded.slice(0, dotIdx);
  const exp = Number(decoded.slice(dotIdx + 1));
  return email === ADMIN_EMAIL && Number.isFinite(exp) && Date.now() < exp;
};

const isAdminRequest = (req: express.Request): boolean => {
  return validateAdminToken(readCookies(req)[ADMIN_COOKIE]);
};

const adminCookieOptions = (maxAgeSeconds: number, secure: boolean): string => {
  const flags = [
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  // Always mark Secure when the request arrived over TLS so the session token is
  // never sent in the clear; only skip it on plain-HTTP (local dev) connections.
  if (secure || process.env.NODE_ENV === 'production') flags.push('Secure');
  return `${ADMIN_COOKIE}=${maxAgeSeconds <= 0 ? '' : createAdminToken()}; ${flags.join('; ')}`;
};

const isSecureRequest = (req: express.Request): boolean =>
  req.secure || req.headers['x-forwarded-proto'] === 'https';

// ------------------------------------------------------------------------------
// BLOQUE 4 HELPERS: AUTH, STORAGE SIGNED URLS & ACCOUNT PURGE
// ------------------------------------------------------------------------------
const resolveAuthenticatedPerson = async (req: express.Request) => {
  if (!supabaseAdmin) return null;
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;
  const { data: persons, error: pErr } = await supabaseAdmin
    .from('persons')
    .select('*')
    .eq('auth_user_id', data.user.id)
    .order('created_at', { ascending: true })
    .limit(1);
  if (pErr || !persons || persons.length === 0) return null;
  return {
    authUserId: data.user.id,
    email: data.user.email || '',
    person: persons[0],
  };
};

let storageBucketsEnsured = false;
const ensureStorageBuckets = async () => {
  if (!supabaseAdmin || storageBucketsEnsured) return;
  try {
    const { data: existing } = await supabaseAdmin.storage.listBuckets();
    const names = new Set((existing || []).map((b) => b.name || b.id));
    if (!names.has('avatars')) {
      await supabaseAdmin.storage.createBucket('avatars', {
        public: true,
        fileSizeLimit: 2 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      });
    }
    if (!names.has('verification-docs')) {
      await supabaseAdmin.storage.createBucket('verification-docs', {
        public: false,
        fileSizeLimit: 8 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      });
    }
    storageBucketsEnsured = true;
  } catch (err) {
    console.warn('[storage] ensureStorageBuckets warn:', err instanceof Error ? err.message : err);
  }
};

const detectAllowedMime = (buf: Buffer): { mime: string; ext: string } | null => {
  if (!buf || buf.length < 5) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mime: 'application/pdf', ext: 'pdf' };
  }
  return null;
};

const parseStorageUri = (uri: string): { bucket: string; objectPath: string } | null => {
  if (typeof uri !== 'string' || !uri.startsWith('storage://')) return null;
  const rest = uri.slice('storage://'.length);
  const slashIdx = rest.indexOf('/');
  if (slashIdx <= 0) return null;
  const bucket = rest.slice(0, slashIdx);
  const objectPath = rest.slice(slashIdx + 1);
  if (bucket !== 'verification-docs' && bucket !== 'dispute-documents') return null;
  if (
    !objectPath ||
    objectPath.startsWith('/') ||
    objectPath.includes('..') ||
    objectPath.includes('\\') ||
    /[\x00-\x1f]/.test(objectPath)
  ) {
    return null;
  }
  return { bucket, objectPath };
};

const signStorageUri = async (uri?: string | null, ttlSec = 900): Promise<string | null> => {
  if (!supabaseAdmin || !uri) return null;
  const parsed = parseStorageUri(uri);
  if (!parsed) return null;
  try {
    const { data, error } = await supabaseAdmin.storage.from(parsed.bucket).createSignedUrl(parsed.objectPath, ttlSec);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
};

const hashServerIdentity = (rawValue: string): string => {
  const cleaned = rawValue.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleaned) return '';
  return 'sha256$' + crypto.createHash('sha256').update(`recommend.ar:identity:${cleaned}`).digest('hex');
};

const recalculateRoleMetricsInDb = async (personId: string, professionId: string) => {
  if (!supabaseAdmin) return null;
  const [endsRes, personRes, existingMetricRes] = await Promise.all([
    supabaseAdmin
      .from('endorsements')
      .select('*')
      .eq('person_id', personId)
      .eq('profession_id', professionId),
    supabaseAdmin
      .from('persons')
      .select('id, first_name, last_name, avatar_url, slug, verification_level')
      .eq('id', personId)
      .single(),
    supabaseAdmin
      .from('role_metrics')
      .select('id')
      .eq('person_id', personId)
      .eq('profession_id', professionId)
      .limit(1),
  ]);
  if (personRes.error || !personRes.data) return null;
  const allEnds = (endsRes.data || []) as any[];
  const voterIds = Array.from(
    new Set(allEnds.map((e) => e.voter_person_id).filter((v): v is string => typeof v === 'string' && v.length > 0))
  );
  let votersList: any[] = [];
  if (voterIds.length > 0) {
    const { data: voters } = await supabaseAdmin
      .from('persons')
      .select('id, first_name, last_name, avatar_url, slug, verification_level')
      .in('id', voterIds);
    votersList = voters || [];
  }
  const personsForCalc = [personRes.data as any, ...votersList];
  const existingMetricId = existingMetricRes.data?.[0]?.id as string | undefined;
  const computed = recalculateRoleMetrics(personId, professionId, allEnds, personsForCalc, existingMetricId);
  const { error: upsertErr } = await supabaseAdmin.from('role_metrics').upsert(computed);
  if (upsertErr) {
    console.error('[recalculateRoleMetricsInDb] upsert warn:', upsertErr.message);
  }
  return computed;
};

const purgePersonAccount = async (personId: string): Promise<{ found: boolean }> => {
  if (!supabaseAdmin) throw new Error('Supabase admin not configured');
  const now = new Date().toISOString();
  const { data: targetPerson, error: findErr } = await supabaseAdmin
    .from('persons')
    .select('id, auth_user_id, slug')
    .eq('id', personId)
    .single();
  if (findErr || !targetPerson) {
    return { found: false };
  }

  // 1. Anonymize authored endorsements while preserving aggregate statistical accuracy
  const { data: authoredEnds } = await supabaseAdmin
    .from('endorsements')
    .select('person_id, profession_id')
    .eq('voter_person_id', personId);
  const affectedPairs = new Map<string, { personId: string; professionId: string }>();
  for (const row of authoredEnds || []) {
    if (row.person_id && row.profession_id) {
      affectedPairs.set(`${row.person_id}::${row.profession_id}`, {
        personId: row.person_id,
        professionId: row.profession_id,
      });
    }
  }
  if ((authoredEnds || []).length > 0) {
    await supabaseAdmin
      .from('endorsements')
      .update({
        voter_person_id: null,
        evaluator_name: 'Usuario eliminado',
        is_public: false,
      })
      .eq('voter_person_id', personId);

    for (const pair of affectedPairs.values()) {
      await recalculateRoleMetricsInDb(pair.personId, pair.professionId);
    }
  }

  // 2. Unlink places owned/claimed/created by this person
  await supabaseAdmin
    .from('places')
    .update({
      owner_person_id: null,
      claimed_by_person_id: null,
      claimed_at: null,
      claim_details: null,
      claim_status: 'unclaimed',
      updated_at: now,
    })
    .eq('owner_person_id', personId);

  await supabaseAdmin
    .from('places')
    .update({
      claimed_by_person_id: null,
      claimed_at: null,
      claim_details: null,
      claim_status: 'unclaimed',
      updated_at: now,
    })
    .eq('claimed_by_person_id', personId);

  await supabaseAdmin
    .from('places')
    .update({ created_by_person_id: null, updated_at: now })
    .eq('created_by_person_id', personId);

  // 3. Best-effort cleanup of storage files belonging to the person
  for (const [bucket, prefix] of [
    ['avatars', personId],
    ['verification-docs', personId],
    ['verification-docs', `disputes/${personId}`],
  ] as const) {
    try {
      const { data: files } = await supabaseAdmin.storage.from(bucket).list(prefix, { limit: 100 });
      if (files && files.length > 0) {
        const paths = files.map((f) => `${prefix}/${f.name}`);
        await supabaseAdmin.storage.from(bucket).remove(paths);
      }
    } catch {
      // best-effort storage cleanup
    }
  }

  // 4. Delete connections & cascade delete person
  await supabaseAdmin.from('user_connections').delete().eq('user_id', personId);
  await supabaseAdmin.from('user_connections').delete().eq('person_id', personId);
  if (targetPerson.auth_user_id) {
    await supabaseAdmin.from('user_connections').delete().eq('user_id', targetPerson.auth_user_id);
  }

  const { error: delErr } = await supabaseAdmin.from('persons').delete().eq('id', personId);
  if (delErr) throw delErr;

  if (
    targetPerson.auth_user_id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetPerson.auth_user_id)
  ) {
    try {
      await supabaseAdmin.auth.admin.deleteUser(targetPerson.auth_user_id);
    } catch (err) {
      console.warn('[purgePersonAccount] auth deleteUser warn:', err instanceof Error ? err.message : err);
    }
  }

  return { found: true };
};

// ------------------------------------------------------------------------------
// EMAIL: capa de correo propia (independiente de Supabase).
// Ver docs/EMAIL_Y_NOTIFICACIONES.md. La validación de cuentas usa tokens HMAC
// stateless y se entrega por el mailer con failover (src/server/mailer.ts).
// ------------------------------------------------------------------------------

/** URL pública de la app para armar los enlaces de los correos. */
const getAppBaseUrl = (req: express.Request): string => {
  const strip = (v: string) => v.trim().replace(/\/+$/, '');
  const explicit = (process.env.APP_PUBLIC_URL || '').trim();
  if (explicit) return strip(explicit);
  // En producción preferimos APP_URL (URL canónica conocida); en dev usamos el
  // origen real de la request para que los enlaces apunten a localhost.
  const appUrl = (process.env.APP_URL || '').trim();
  if (process.env.NODE_ENV === 'production' && appUrl) return strip(appUrl);
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
};

/**
 * Detecta (una sola vez, y cachea) si la columna `person_emails.confirmed`
 * existe. Si la migración 0012 no está aplicada, la validación propia queda
 * desactivada y el registro cae al comportamiento legado de Supabase, sin
 * romper nada.
 */
let confirmedColumnAvailable: boolean | null = null;
const checkConfirmedColumn = async (): Promise<boolean> => {
  if (confirmedColumnAvailable !== null) return confirmedColumnAvailable;
  if (!supabaseAdmin) {
    confirmedColumnAvailable = false;
    return false;
  }
  const { error } = await supabaseAdmin.from('person_emails').select('confirmed').limit(1);
  confirmedColumnAvailable = !error;
  if (error) {
    console.warn('[mail] person_emails.confirmed no disponible (¿falta aplicar la migración 0012?):', error.message);
  }
  return confirmedColumnAvailable;
};

/** La validación propia está activa con mailer + secreto + columna `confirmed`. */
const ownEmailValidationActive = async (): Promise<boolean> =>
  isMailerConfigured() && resolveEmailSecret() !== null && (await checkConfirmedColumn());

/**
 * Genera un token de confirmación y envía el correo por el mailer con failover.
 * Devuelve `true` si algún proveedor aceptó el mensaje.
 */
const issueConfirmationEmail = async (params: {
  personId: string;
  email: string;
  name: string;
  baseUrl: string;
}): Promise<boolean> => {
  const secret = resolveEmailSecret();
  if (!secret || !isMailerConfigured()) return false;
  const ttl = confirmTokenTtlMs();
  const token = createConfirmToken({ pid: params.personId, em: params.email, purpose: 'signup' }, secret, ttl);
  const url = buildConfirmationUrl(params.baseUrl, token);
  const expiresHours = Math.max(1, Math.round(ttl / (60 * 60 * 1000)));
  const { subject, html, text } = renderConfirmationEmail({ name: params.name, url, expiresHours });
  try {
    const result = await sendMail({ to: params.email, subject, html, text });
    console.log(`[mail] Correo de confirmación enviado a ${params.email} vía ${result.provider}.`);
    return true;
  } catch (err) {
    const detail = err instanceof MailDeliveryError ? JSON.stringify(err.attempts) : err;
    console.error('[mail] No se pudo enviar el correo de confirmación:', detail);
    return false;
  }
};

// POST /api/auth/admin/login
app.post('/api/auth/admin/login', (req, res) => {
  if (!adminAuthEnabled) {
    return res.status(503).json({ error: 'Acceso de administrador no configurado en el servidor.' });
  }
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  if (cleanEmail !== ADMIN_EMAIL && cleanEmail !== 'admin') {
    return res.status(401).json({ error: 'Credenciales inválidas.' });
  }
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const pwdBuf = Buffer.from(cleanPassword);
  const expectedBuf = Buffer.from(adminPassword);
  const lengthsMatch = pwdBuf.length === expectedBuf.length && pwdBuf.length > 0;
  // Constant-time comparison avoids leaking password length/timing differences.
  if (
    !adminPassword ||
    cleanPassword.length === 0 ||
    !lengthsMatch ||
    !crypto.timingSafeEqual(pwdBuf, expectedBuf)
  ) {
    return res.status(401).json({ error: 'Credenciales inválidas.' });
  }
  res.setHeader('Set-Cookie', adminCookieOptions(ADMIN_SESSION_TTL_MS / 1000, isSecureRequest(req)));
  return res.json({ success: true, admin: { email: ADMIN_EMAIL, name: ADMIN_NAME } });
});

// POST /api/auth/admin/logout
app.post('/api/auth/admin/logout', (req, res) => {
  const cookie = adminCookieOptions(0, isSecureRequest(req));
  res.setHeader('Set-Cookie', cookie);
  return res.json({ success: true });
});

// GET /api/auth/admin/session
app.get('/api/auth/admin/session', (req, res) => {
  if (isAdminRequest(req)) {
    return res.json({ success: true, isAdmin: true, email: ADMIN_EMAIL, name: ADMIN_NAME });
  }
  return res.json({ success: true, isAdmin: false });
});

// POST /api/auth/register — creates the auth user + profile rows server-side
// via the service-role client so the data persists to the DB even when email
// confirmation is enabled (the client would have no session to pass RLS).
app.post('/api/auth/register', async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio de registro no disponible.', __SERVER_UNREACHABLE__: true });
  }

  const { email, password, first_name, last_name, phone, national_id_hash, license_number_hash, profession_id, profile_type, email_confirm, custom_profession_name, branch_id } = (req.body || {}) as Record<string, any>;
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  const cleanFirst = typeof first_name === 'string' ? first_name.trim() : '';
  const cleanLast = typeof last_name === 'string' ? last_name.trim() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
  const cleanNationalIdHash = typeof national_id_hash === 'string' ? national_id_hash.trim() : undefined;
  const cleanLicenseHash = typeof license_number_hash === 'string' ? license_number_hash.trim() : undefined;
  const cleanProfessionId = typeof profession_id === 'string' ? profession_id.trim() : undefined;
  const cleanCustomProfessionName = typeof custom_profession_name === 'string' ? custom_profession_name.trim() : undefined;
  const cleanBranchId = typeof branch_id === 'string' && branch_id.trim() ? branch_id.trim() : undefined;
  const cleanProfileType = profile_type === 'professional' ? 'professional' : 'client';
  // The professional flow already proved email ownership via OTP in the app, so
  // it may request a pre-confirmed auth identity (email_confirm: true). Keep it
  // strictly boolean so a truthy string can't slip through.
  const cleanEmailConfirm = email_confirm === true;

  // Validación propia de correo (docs/EMAIL_Y_NOTIFICACIONES.md): con mailer +
  // secreto configurados creamos la identidad de Auth YA confirmada (Supabase no
  // manda correo) y enviamos nuestro propio enlace. El gate de login pasa a ser
  // `person_emails.confirmed`.
  const ownValidation = await ownEmailValidationActive();
  const supabaseEmailConfirm = cleanEmailConfirm || ownValidation;
  // La casilla queda pendiente sólo cuando la validamos nosotros y el flujo no
  // la probó antes (el profesional ya la probó por OTP).
  const awaitingOwnConfirmation = ownValidation && !cleanEmailConfirm;

  if (!cleanEmail || !cleanPassword || cleanPassword.length < 6 || !cleanFirst) {
    return res.status(400).json({ error: 'Faltan campos obligatorios o la contraseña es muy corta.' });
  }

  // 1. Create the Supabase Auth user. The project-level "Confirm email" toggle
  //    still governs unconfirmed signups; a confirmed request (professional flow
  //    with OTP-verified email) is honoured via email_confirm: true.
  const personId = `p_user_${Date.now()}`;
  const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password: cleanPassword,
    email_confirm: supabaseEmailConfirm, // pre-confirmed when the OTP already proved the email
    user_metadata: { recommend_person_id: personId, first_name: cleanFirst, last_name: cleanLast, profile_type: cleanProfileType },
  });

  if (createErr) {
    const msg = createErr.message || 'No se pudo crear la cuenta.';
    if (msg.toLowerCase().includes('already registered')) {
      return res.status(409).json({ error: 'Este correo ya está registrado.' });
    }
    console.error('[register] createUser error:', msg);
    return res.status(500).json({ error: 'No se pudo crear la cuenta.' });
  }

  const authUserId = created.user?.id || `user_${personId}`;
  const nowIso = new Date().toISOString();

  // 2. Insert the profile row + primary email + optional hashed DNI.
  const slug =
    `${cleanFirst}-${cleanLast}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-') || 'usuario';

  const personRow = {
    id: personId,
    first_name: cleanFirst,
    last_name: cleanLast,
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
    bio: 'Usuario registrado de la comunidad Recommend.ar.',
    slug: `${slug}-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`,
    profile_type: cleanProfileType,
    is_public: true,
    plan: 'free',
    plan_expires_at: null,
    profile_status: 'registered',
    verification_level: 1,
    auth_user_id: authUserId,
    claimed_at: null,
    phones: cleanPhone ? [{ number: cleanPhone, type: 'whatsapp', is_public: true }] : [],
    declared_professions: cleanProfessionId ? [cleanProfessionId] : [],
    declared_specialties: [],
    cta_preference: 'whatsapp',
    allow_appointments: cleanProfileType === 'professional',
    created_at: nowIso,
    updated_at: nowIso,
  };

  const emailRow = {
    id: `em_${Date.now()}`,
    person_id: personId,
    email: cleanEmail,
    is_primary: true,
    is_public: false,
    confirmed: !awaitingOwnConfirmation,
    confirmed_at: awaitingOwnConfirmation ? null : nowIso,
    created_at: nowIso,
  };

  // Insert SEQUENTIALLY: person_emails / person_identities have FK references to
  // persons(id), so firing them in parallel with the parent row can race it and
  // fail with a FK violation. Await each parent before its children (upserts
  // ignore duplicates on conflict).
  const personIns = await supabaseAdmin.from('persons').upsert(personRow);
  if (personIns.error) {
    console.error('[register] persons insert error:', personIns.error.message);
    // Auth user was created but rows failed — return a structured error so the
    // client can retry later (the auth identity still exists).
    return res.status(500).json({ error: 'Error al guardar el perfil.' });
  }

  // Idempotente: si el email ya está registrado para esa persona se actualiza la
  // fila existente (is_primary/is_public) en lugar de insertar una nueva. Antes el
  // upsert generaba un nuevo `em_<Date.now()>` por reintento y acumulaba duplicados.
  const existingEmail = await supabaseAdmin
    .from('person_emails')
    .select('id')
    .eq('person_id', personId)
    .ilike('email', cleanEmail)
    .limit(1);
  if (existingEmail && existingEmail.data && existingEmail.data[0]) {
    const emailUpd = await supabaseAdmin
      .from('person_emails')
      .update({
        is_primary: emailRow.is_primary,
        is_public: emailRow.is_public,
        confirmed: emailRow.confirmed,
        confirmed_at: emailRow.confirmed_at,
      })
      .eq('id', existingEmail.data[0].id);
    if (emailUpd.error) {
      console.error('[register] person_emails update error:', emailUpd.error.message);
      return res.status(500).json({ error: 'Error al guardar el perfil.' });
    }
  } else {
    const emailIns = await supabaseAdmin.from('person_emails').insert(emailRow);
    if (emailIns.error) {
      console.error('[register] person_emails insert error:', emailIns.error.message);
      return res.status(500).json({ error: 'Error al guardar el perfil.' });
    }
  }

  if (cleanNationalIdHash || cleanLicenseHash) {
    const identityIns = await supabaseAdmin.from('person_identities').upsert({
      person_id: personId,
      country_id: 'c_ar',
      national_id_type_id: 'id_dni',
      national_id_hash: cleanNationalIdHash || '',
      license_number_hash: cleanLicenseHash || undefined,
      tax_id_is_public: false,
      license_number_is_public: !!cleanLicenseHash,
      created_at: nowIso,
      updated_at: nowIso,
    });
    if (identityIns.error) {
      console.error('[register] person_identities insert error:', identityIns.error.message);
      return res.status(500).json({ error: 'Error al guardar el perfil.' });
    }
  }

  // Custom profession requested during registration: persist it as a pending
  // catalog row (service role — ref_professions has no INSERT RLS policy, so the
  // client cannot do this itself). Uses the SAME id the client keeps in
  // declared_professions so approve_profession / merge_profession can target it.
  if (cleanCustomProfessionName && cleanProfessionId) {
    const profName = cleanCustomProfessionName;
    const branch = cleanBranchId || 'br_salud';
    const slugBase =
      profName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-') || `prof-${Date.now()}`;
    // slug is UNIQUE: retry with a numeric suffix if a same-named profession exists.
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const profSlug = attempt === 1 ? slugBase : `${slugBase}-${attempt}`;
      const { error: profErr } = await supabaseAdmin.from('ref_professions').upsert({
        id: cleanProfessionId,
        branch_id: branch,
        name_es: profName,
        name_en: profName,
        name_pt: profName,
        slug: profSlug,
        status: 'pending',
        created_at: nowIso,
      });
      if (!profErr) break;
      if (!profErr.message.includes('duplicate key')) {
        console.error('[register] ref_professions upsert error:', profErr.message);
        break;
      }
    }
  }

  // Enviamos el correo de validación propio (con failover) sólo si la casilla
  // quedó pendiente. Si falla, la cuenta igual se creó y el reenvío está
  // disponible desde la UI.
  let confirmationEmailSent: boolean | null = null;
  if (awaitingOwnConfirmation) {
    confirmationEmailSent = await issueConfirmationEmail({
      personId,
      email: cleanEmail,
      name: cleanFirst,
      baseUrl: getAppBaseUrl(req),
    });
  }

  return res.json({
    success: true,
    personId,
    authUserId,
    pendingEmailConfirmation: awaitingOwnConfirmation ? true : !created.user?.confirmed_at,
    confirmationEmailSent,
  });
});

// GET /api/auth/confirm-email?token=... — confirma la casilla del titular y
// redirige a la app con el resultado (?emailConfirmed=1 | ?emailConfirmError=...).
app.get('/api/auth/confirm-email', async (req, res) => {
  const baseUrl = getAppBaseUrl(req);
  const redirectWith = (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return res.redirect(302, `${baseUrl}/?${qs}`);
  };

  const secret = resolveEmailSecret();
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const verified = verifyConfirmToken(token, secret);
  if (!verified.ok || !verified.payload) {
    const reason = verified.reason || 'malformed';
    console.warn('[mail] confirm-email rechazado:', reason);
    return redirectWith({ emailConfirmError: reason });
  }
  if (!supabaseAdmin) {
    return redirectWith({ emailConfirmError: 'server' });
  }

  const { pid, em } = verified.payload;
  const nowIso = new Date().toISOString();
  if (await checkConfirmedColumn()) {
    const { error: updErr } = await supabaseAdmin
      .from('person_emails')
      .update({ confirmed: true, confirmed_at: nowIso })
      .eq('person_id', pid)
      .ilike('email', em);
    if (updErr) {
      console.error('[mail] confirm-email update error:', updErr.message);
      return redirectWith({ emailConfirmError: 'server' });
    }
  } else {
    console.warn('[mail] confirm-email: person_emails.confirmed ausente (migración 0012 pendiente); se confirma solo en Auth.');
  }

  // Sincroniza Supabase Auth para usuarios legados creados sin email_confirm.
  try {
    const { data: person } = await supabaseAdmin
      .from('persons')
      .select('auth_user_id')
      .eq('id', pid)
      .single();
    const authUserId = person?.auth_user_id as string | undefined;
    if (authUserId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(authUserId)) {
      await supabaseAdmin.auth.admin.updateUserById(authUserId, { email_confirm: true });
    }
  } catch (err) {
    console.warn('[mail] confirm-email auth sync warn:', err instanceof Error ? err.message : err);
  }

  return redirectWith({ emailConfirmed: '1', email: em });
});

// Anti-abuso del reenvío: como máximo un correo por minuto a la misma casilla.
const resendCooldowns = new Map<string, number>();
const RESEND_COOLDOWN_MS = 60 * 1000;

// POST /api/auth/resend-confirmation — regenera el token y reenvía el correo de
// validación por el mailer con failover. Respuesta uniforme (no revela si la
// casilla existe). Devuelve `__MAILER_DISABLED__` para que el cliente caiga al
// reenvío legado de Supabase.
app.post('/api/auth/resend-confirmation', async (req, res) => {
  if (!(await ownEmailValidationActive())) {
    return res.json({ success: false, error: '__MAILER_DISABLED__' });
  }
  if (!supabaseAdmin) {
    return res.status(503).json({ success: false, error: 'Servicio no disponible.' });
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, error: 'Correo inválido.' });
  }
  const last = resendCooldowns.get(email) || 0;
  if (Date.now() - last < RESEND_COOLDOWN_MS) {
    return res.json({ success: true, throttled: true });
  }
  resendCooldowns.set(email, Date.now());

  const { data: rows } = await supabaseAdmin
    .from('person_emails')
    .select('person_id, email, confirmed')
    .ilike('email', email)
    .limit(1);
  const row = rows?.[0];
  if (row && row.confirmed !== true) {
    const { data: person } = await supabaseAdmin
      .from('persons')
      .select('first_name')
      .eq('id', row.person_id)
      .single();
    const sent = await issueConfirmationEmail({
      personId: String(row.person_id),
      email: String(row.email),
      name: (person?.first_name as string) || '',
      baseUrl: getAppBaseUrl(req),
    });
    if (!sent) {
      return res.status(502).json({ success: false, error: 'No pudimos enviar el correo. Intentá más tarde.' });
    }
  }
  return res.json({ success: true });
});

// GET /api/mail/status — diagnóstico (sin secretos): proveedores y remitente.
app.get('/api/mail/status', async (req, res) => {
  const info = describeMailProviders();
  res.json({
    success: true,
    mailerConfigured: info.configured,
    ownEmailValidation: await ownEmailValidationActive(),
    from: info.from,
    providers: info.providers,
  });
});

// POST /api/mail/test — envía un correo de prueba (solo admin) para validar la
// configuración de los proveedores.
app.post('/api/mail/test', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: 'No autorizado.' });
  }
  const to = typeof req.body?.to === 'string' ? req.body.to.trim() : '';
  if (!to || !to.includes('@')) {
    return res.status(400).json({ error: 'Falta un destinatario válido.' });
  }
  if (!isMailerConfigured()) {
    return res.status(503).json({ error: 'No hay proveedores de correo configurados.' });
  }
  try {
    const result = await sendMail({
      to,
      subject: 'Prueba de correo — Recommend.ar',
      html: '<p>Si estás leyendo esto, la configuración de correo funciona.</p>',
      text: 'Si estás leyendo esto, la configuración de correo funciona.',
    });
    return res.json({ success: true, provider: result.provider, id: result.id, attempts: result.attempts });
  } catch (err) {
    const attempts = err instanceof MailDeliveryError ? err.attempts : undefined;
    console.error('[mail] test falló:', err instanceof Error ? err.message : err);
    return res.status(502).json({ success: false, error: 'Todos los proveedores fallaron.', attempts });
  }
});

// POST /api/admin/action - Server-side proxy for admin mutations.
// The frontend never touches the service role key; only a valid admin session
// cookie may perform these mutations.
app.post('/api/admin/action', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: 'No autorizado.' });
  }
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio de administración no disponible.' });
  }
  const { action, payload } = req.body || {};
  if (!action || typeof action !== 'string') {
    return res.status(400).json({ error: 'Acción inválida.' });
  }
  const now = new Date().toISOString();
  const supabaseError = (err: unknown, context: string): { error: string } => {
    console.error(`[Admin action: ${context}]`, err instanceof Error ? err.message : err);
    return { error: 'Error interno del servidor.' };
  };
  const syncCredentialStatusForDoc = async (
    doc: { person_id: string; document_type?: string | null; file_url?: string | null; extracted_metadata?: unknown },
    fields: { verification_status: string; is_visible?: boolean }
  ) => {
    if (doc.document_type !== 'license_or_degree') return null;
    const meta = doc.extracted_metadata as Record<string, unknown> | null | undefined;
    const metaCredId = typeof meta?.credential_id === 'string' ? meta.credential_id.trim() : '';
    if (metaCredId) {
      const { error } = await supabaseAdmin
        .from('credentials')
        .update(fields)
        .eq('id', metaCredId)
        .eq('person_id', doc.person_id);
      return error;
    }
    if (doc.file_url) {
      const { error } = await supabaseAdmin
        .from('credentials')
        .update(fields)
        .eq('person_id', doc.person_id)
        .eq('file_url', doc.file_url);
      return error;
    }
    return null;
  };
  try {
    switch (action) {
      case 'approve_doc': {
        const { docId } = payload || {};
        if (!docId) return res.status(400).json({ error: 'Falta docId.' });
        const { data: doc, error: docErr } = await supabaseAdmin
          .from('person_verification_docs')
          .select('id, person_id, document_type, file_url, extracted_metadata')
          .eq('id', docId)
          .single();
        if (docErr || !doc) return res.status(404).json({ error: 'Documento no encontrado.' });
        const { error: updErr1 } = await supabaseAdmin
          .from('person_verification_docs')
          .update({ status: 'approved', reviewed_by: ADMIN_EMAIL, reviewed_at: now })
          .eq('id', docId);
        if (updErr1) return res.status(500).json(supabaseError(updErr1, 'approve_doc update doc'));

        if (doc.document_type === 'license_or_degree') {
          const credErr = await syncCredentialStatusForDoc(doc, { verification_status: 'verified', is_visible: true });
          if (credErr) return res.status(500).json(supabaseError(credErr, 'approve_doc update credential'));
        } else if (doc.document_type === 'id_front' || doc.document_type === 'id_back') {
          const { data: approvedIdentityDocs, error: idDocsErr } = await supabaseAdmin
            .from('person_verification_docs')
            .select('document_type')
            .eq('person_id', doc.person_id)
            .eq('status', 'approved')
            .in('document_type', ['id_front', 'id_back']);
          if (idDocsErr) return res.status(500).json(supabaseError(idDocsErr, 'approve_doc check dni sides'));
          const approvedTypes = new Set((approvedIdentityDocs || []).map((d) => d.document_type));
          if (approvedTypes.has('id_front') && approvedTypes.has('id_back')) {
            const { error: updErr2 } = await supabaseAdmin
              .from('persons')
              .update({
                verification_level: 2,
                identity_verified_method: 'admin_review',
                identity_verified_at: now,
                updated_at: now,
              })
              .eq('id', doc.person_id);
            if (updErr2) return res.status(500).json(supabaseError(updErr2, 'approve_doc update person'));
          }
        }
        return res.json({ success: true });
      }
      case 'reject_doc': {
        const { docId, reason } = payload || {};
        if (!docId) return res.status(400).json({ error: 'Falta docId.' });
        const { data: doc, error: docErr } = await supabaseAdmin
          .from('person_verification_docs')
          .select('id, person_id, document_type, file_url, extracted_metadata')
          .eq('id', docId)
          .single();
        if (docErr || !doc) return res.status(404).json({ error: 'Documento no encontrado.' });
        const { error: updErr } = await supabaseAdmin
          .from('person_verification_docs')
          .update({
            status: 'rejected',
            rejection_reason: typeof reason === 'string' ? reason.slice(0, 500) : null,
            reviewed_by: ADMIN_EMAIL,
            reviewed_at: now,
          })
          .eq('id', docId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        const credErr = await syncCredentialStatusForDoc(doc, { verification_status: 'unverified' });
        if (credErr) return res.status(500).json(supabaseError(credErr, 'reject_doc update credential'));
        return res.json({ success: true });
      }
      case 'approve_place_verification': {
        const { verificationId } = payload || {};
        if (!verificationId) return res.status(400).json({ error: 'Falta verificationId.' });
        const { data: pv, error: pvErr } = await supabaseAdmin
          .from('place_verifications')
          .select('id, place_id, score_awarded')
          .eq('id', verificationId)
          .single();
        if (pvErr || !pv) return res.status(404).json({ error: 'Verificación no encontrada.' });
        const score = typeof pv.score_awarded === 'number' ? pv.score_awarded : 8;
        const { error: updErr1 } = await supabaseAdmin
          .from('place_verifications')
          .update({ status: 'approved', reviewed_by: ADMIN_EMAIL, reviewed_at: now, score_awarded: score })
          .eq('id', verificationId);
        if (updErr1) return res.status(500).json(supabaseError(updErr1, 'approve_doc update doc'));
        const { data: place, error: placeErr } = await supabaseAdmin
          .from('places')
          .select('verification_score')
          .eq('id', pv.place_id)
          .single();
        if (placeErr) return res.status(500).json(supabaseError(placeErr, 'approve_place_verification fetch place'));
        const newScore = (typeof place.verification_score === 'number' ? place.verification_score : 0) + score;
        const { error: updErr3 } = await supabaseAdmin
          .from('places')
          .update({ verification_score: newScore, updated_at: now })
          .eq('id', pv.place_id);
        if (updErr3) return res.status(500).json(supabaseError(updErr3, 'approve_place_verification update score'));
        return res.json({ success: true });
      }
      case 'reject_place_verification': {
        const { verificationId, reason } = payload || {};
        if (!verificationId) return res.status(400).json({ error: 'Falta verificationId.' });
        const { error: updErr } = await supabaseAdmin
          .from('place_verifications')
          .update({
            status: 'rejected',
            reviewed_by: ADMIN_EMAIL,
            reviewed_at: now,
            score_awarded: 0,
          })
          .eq('id', verificationId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        return res.json({ success: true });
      }
      case 'update_plan': {
        const { personId, plan, planExpiresAt } = payload || {};
        if (!personId) return res.status(400).json({ error: 'Falta personId.' });
        const allowedPlans = ['free', 'pro', 'premium'];
        if (!allowedPlans.includes(plan)) return res.status(400).json({ error: 'Plan inválido.' });
        const { error: updErr } = await supabaseAdmin
          .from('persons')
          .update({
            plan,
            plan_expires_at: planExpiresAt ? new Date(planExpiresAt).toISOString() : null,
            updated_at: now,
          })
          .eq('id', personId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        return res.json({ success: true });
      }
      case 'approve_profession': {
        const { professionId } = payload || {};
        if (!professionId) return res.status(400).json({ error: 'Falta professionId.' });
        const { error: updErr } = await supabaseAdmin
          .from('ref_professions')
          .update({ status: 'active', updated_at: now })
          .eq('id', professionId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        return res.json({ success: true });
      }
      case 'merge_profession': {
        const { pendingId, targetId } = payload || {};
        if (!pendingId || !targetId) return res.status(400).json({ error: 'Faltan pendingId/targetId.' });
        if (pendingId === targetId) return res.status(400).json({ error: 'Las profesiones no pueden coincidir.' });
        // 1. Reapuntar roles que usaban la profesión a fusionar.
        const { error: rolesErr } = await supabaseAdmin
          .from('roles')
          .update({ profession_id: targetId, updated_at: now })
          .eq('profession_id', pendingId);
        if (rolesErr) return res.status(500).json(supabaseError(rolesErr, `${action} roles update`));
        // 2. Reapuntar declared_professions (JSONB TEXT[]) en las personas afectadas.
        const { data: affected, error: fetchErr } = await supabaseAdmin
          .from('persons')
          .select('id, declared_professions')
          .contains('declared_professions', [pendingId]);
        if (fetchErr) return res.status(500).json(supabaseError(fetchErr, `${action} persons fetch`));
        for (const person of affected || []) {
          const next = ((person.declared_professions as string[]) || [])
            .map((dp: string) => (dp === pendingId ? targetId : dp))
            .filter((v: string, i: number, arr: string[]) => arr.indexOf(v) === i);
          const { error: personErr } = await supabaseAdmin
            .from('persons')
            .update({ declared_professions: next, updated_at: now })
            .eq('id', person.id);
          if (personErr) return res.status(500).json(supabaseError(personErr, `${action} person update`));
        }
        // 3. Eliminar la profesión pendiente (los roles ya se reasignaron).
        const { error: delErr } = await supabaseAdmin
          .from('ref_professions')
          .delete()
          .eq('id', pendingId);
        if (delErr) return res.status(500).json(supabaseError(delErr, `${action} delete`));
        return res.json({ success: true });
      }
      case 'resolve_dispute': {
        const { disputeId, decision } = payload || {};
        if (!disputeId) return res.status(400).json({ error: 'Falta disputeId.' });
        // Only accept explicit, whitelisted decisions; anything else rejects (no default-approve).
        if (decision !== 'approve' && decision !== 'reject') {
          return res.status(400).json({ error: 'Decisión inválida.' });
        }
        const { data: dispute, error: dErr } = await supabaseAdmin
          .from('profile_disputes')
          .select('*')
          .eq('id', disputeId)
          .single();
        if (dErr || !dispute) return res.status(404).json({ error: 'Disputa no encontrada.' });
        const resolvedStatus = decision === 'approve' ? 'approved' : 'rejected';
        const { error: updErr } = await supabaseAdmin
          .from('profile_disputes')
          .update({ status: resolvedStatus, resolved_by: ADMIN_EMAIL, resolved_at: now })
          .eq('id', disputeId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        if (decision === 'approve' && dispute.claimant_auth_user_id) {
          const prevAuth = dispute.claimant_auth_user_id;
          const { error: tErr } = await supabaseAdmin
            .from('persons')
            .update({
              auth_user_id: prevAuth,
              profile_status: 'claimed',
              identity_locked: true,
              identity_verified_method: 'admin_review',
              identity_verified_at: now,
            })
            .eq('id', dispute.target_person_id);
          if (!tErr) {
            await supabaseAdmin
              .from('dispute_audit_logs')
              .insert({
                id: `da_${crypto.randomUUID()}`,
                dispute_id: disputeId,
                target_person_id: dispute.target_person_id,
                previous_auth_user_id: null,
                new_auth_user_id: prevAuth,
                action: 'approved_transfer',
                admin_id: ADMIN_EMAIL,
                admin_notes: 'Resuelto desde panel admin',
                created_at: now,
              });
          }
        }
        return res.json({ success: true });
      }
      case 'list_verifications': {
        const [docsRes, personsRes, identsRes, credsRes] = await Promise.all([
          supabaseAdmin
            .from('person_verification_docs')
            .select('*')
            .order('created_at', { ascending: false }),
          supabaseAdmin
            .from('persons')
            .select('id, slug, first_name, last_name, profile_type, verification_level, is_public, avatar_url, plan, plan_expires_at, profile_status, auth_user_id, declared_professions, created_at, updated_at'),
          supabaseAdmin.from('person_identities').select('*'),
          supabaseAdmin.from('credentials').select('*'),
        ]);
        if (docsRes.error) return res.status(500).json(supabaseError(docsRes.error, 'list_verifications docs'));
        if (personsRes.error) return res.status(500).json(supabaseError(personsRes.error, 'list_verifications persons'));
        if (identsRes.error) return res.status(500).json(supabaseError(identsRes.error, 'list_verifications identities'));
        if (credsRes.error) return res.status(500).json(supabaseError(credsRes.error, 'list_verifications credentials'));
        const signedDocs = await Promise.all(
          (docsRes.data || []).map(async (d: any) => {
            if (typeof d.file_url === 'string' && d.file_url.startsWith('storage://')) {
              const previewUrl = await signStorageUri(d.file_url, 900);
              return previewUrl ? { ...d, preview_url: previewUrl } : d;
            }
            return d;
          })
        );
        return res.json({
          success: true,
          docs: signedDocs,
          persons: personsRes.data || [],
          identities: identsRes.data || [],
          credentials: credsRes.data || [],
        });
      }
      case 'sign_storage_url': {
        const { uri } = payload || {};
        if (!uri || typeof uri !== 'string') return res.status(400).json({ error: 'URI inválida.' });
        const signedUrl = await signStorageUri(uri, 900);
        if (!signedUrl) return res.status(404).json({ error: 'No se pudo firmar el archivo.' });
        return res.json({ success: true, signedUrl });
      }
      case 'list_premium_requests': {
        const [prRes, personsRes] = await Promise.all([
          supabaseAdmin.from('premium_requests').select('*').order('created_at', { ascending: false }),
          supabaseAdmin
            .from('persons')
            .select('id, slug, first_name, last_name, profile_type, verification_level, is_public, avatar_url, plan, plan_expires_at, profile_status, declared_professions, created_at, updated_at'),
        ]);
        if (prRes.error) return res.status(500).json(supabaseError(prRes.error, 'list_premium_requests'));
        if (personsRes.error) return res.status(500).json(supabaseError(personsRes.error, 'list_premium_requests persons'));
        return res.json({
          success: true,
          premiumRequests: prRes.data || [],
          persons: personsRes.data || [],
        });
      }
      case 'approve_premium_request': {
        const { requestId } = payload || {};
        if (!requestId) return res.status(400).json({ error: 'Falta requestId.' });
        const { data: premReq, error: prErr } = await supabaseAdmin
          .from('premium_requests')
          .select('*')
          .eq('id', requestId)
          .single();
        if (prErr || !premReq) return res.status(404).json({ error: 'Solicitud no encontrada.' });
        const { error: updPrErr } = await supabaseAdmin
          .from('premium_requests')
          .update({ status: 'approved', reviewed_by: ADMIN_EMAIL, reviewed_at: now })
          .eq('id', requestId);
        if (updPrErr) return res.status(500).json(supabaseError(updPrErr, 'approve_premium_request update req'));
        const { error: updPersonErr } = await supabaseAdmin
          .from('persons')
          .update({ plan: 'premium', updated_at: now })
          .eq('id', premReq.person_id);
        if (updPersonErr) return res.status(500).json(supabaseError(updPersonErr, 'approve_premium_request update person'));
        return res.json({ success: true });
      }
      case 'reject_premium_request': {
        const { requestId } = payload || {};
        if (!requestId) return res.status(400).json({ error: 'Falta requestId.' });
        const { error: updPrErr } = await supabaseAdmin
          .from('premium_requests')
          .update({ status: 'rejected', reviewed_by: ADMIN_EMAIL, reviewed_at: now })
          .eq('id', requestId);
        if (updPrErr) return res.status(500).json(supabaseError(updPrErr, 'reject_premium_request update'));
        return res.json({ success: true });
      }
      case 'list_disputes': {
        const [dispRes, logsRes, personsRes] = await Promise.all([
          supabaseAdmin.from('profile_disputes').select('*').order('created_at', { ascending: false }),
          supabaseAdmin.from('dispute_audit_logs').select('*').order('created_at', { ascending: false }),
          supabaseAdmin
            .from('persons')
            .select('id, slug, first_name, last_name, profile_type, verification_level, is_public, avatar_url, plan, profile_status, identity_locked, created_at, updated_at'),
        ]);
        if (dispRes.error) return res.status(500).json(supabaseError(dispRes.error, 'list_disputes'));
        if (logsRes.error) return res.status(500).json(supabaseError(logsRes.error, 'list_disputes logs'));
        const disputesWithPreviews = await Promise.all(
          (dispRes.data || []).map(async (d: any) => {
            const docs = (d.documents || {}) as Record<string, string | undefined>;
            const previewEntries: Record<string, string> = {};
            for (const key of ['dni_front_url', 'dni_back_url', 'utility_bill_url', 'license_or_title_url']) {
              const val = docs[key];
              if (typeof val === 'string' && val.startsWith('storage://')) {
                const signed = await signStorageUri(val, 900);
                if (signed) previewEntries[key] = signed;
              }
            }
            return Object.keys(previewEntries).length > 0 ? { ...d, documents_preview: previewEntries } : d;
          })
        );
        return res.json({
          success: true,
          disputes: disputesWithPreviews,
          auditLogs: logsRes.data || [],
          persons: personsRes.data || [],
        });
      }
      case 'list_deletion_requests': {
        const { data: drRows, error: drErr } = await supabaseAdmin
          .from('privacy_deletion_requests')
          .select('*')
          .order('created_at', { ascending: false });
        if (drErr) {
          const msg = (drErr.message || '').toLowerCase();
          if (msg.includes('does not exist') || drErr.code === '42P01') {
            return res.json({ success: true, deletionRequests: [], migrationPending: true });
          }
          return res.status(500).json(supabaseError(drErr, 'list_deletion_requests'));
        }
        return res.json({ success: true, deletionRequests: drRows || [] });
      }
      case 'resolve_deletion_request': {
        const { requestId, decision, adminNotes } = payload || {};
        if (!requestId) return res.status(400).json({ error: 'Falta requestId.' });
        if (decision !== 'approve' && decision !== 'reject') {
          return res.status(400).json({ error: 'Decisión inválida.' });
        }
        const { data: delReq, error: drFetchErr } = await supabaseAdmin
          .from('privacy_deletion_requests')
          .select('*')
          .eq('id', requestId)
          .single();
        if (drFetchErr || !delReq) return res.status(404).json({ error: 'Solicitud no encontrada.' });
        if (delReq.status !== 'pending') {
          return res.status(409).json({ error: 'Esta solicitud ya fue resuelta.' });
        }
        if (decision === 'approve' && delReq.target_person_id) {
          await purgePersonAccount(delReq.target_person_id);
        }
        const nextStatus = decision === 'approve' ? 'approved_deleted' : 'rejected';
        const { error: drUpdErr } = await supabaseAdmin
          .from('privacy_deletion_requests')
          .update({
            status: nextStatus,
            resolved_by: ADMIN_EMAIL,
            resolved_at: now,
            admin_notes: typeof adminNotes === 'string' ? adminNotes.slice(0, 500) : null,
          })
          .eq('id', requestId);
        if (drUpdErr) return res.status(500).json(supabaseError(drUpdErr, 'resolve_deletion_request update'));
        return res.json({ success: true, status: nextStatus, deletedPersonId: decision === 'approve' ? delReq.target_person_id || null : null });
      }
      case 'list_place_verifications': {
        // Mirrors the CROSS-USER place verification queue. place_verifications
        // RLS is owner-only, so only the service role can list everything.
        const [pvRes, plRes] = await Promise.all([
          supabaseAdmin.from('place_verifications').select('*').order('created_at', { ascending: false }),
          supabaseAdmin.from('places').select('id, name, slug'),
        ]);
        if (pvRes.error) return res.status(500).json(supabaseError(pvRes.error, 'list_place_verifications pv'));
        if (plRes.error) return res.status(500).json(supabaseError(plRes.error, 'list_place_verifications places'));
        return res.json({
          success: true,
          placeVerifications: pvRes.data || [],
          places: plRes.data || [],
        });
      }
      case 'confirm_level2': {
        const { personId } = payload || {};
        if (!personId) return res.status(400).json({ error: 'Falta personId.' });
        const { data: approvedDocs, error: cErr } = await supabaseAdmin
          .from('person_verification_docs')
          .select('document_type')
          .eq('person_id', personId)
          .eq('status', 'approved')
          .in('document_type', ['id_front', 'id_back']);
        if (cErr) return res.status(500).json(supabaseError(cErr, 'confirm_level2 check docs'));
        const approvedTypes = new Set((approvedDocs || []).map((d) => d.document_type));
        if (!approvedTypes.has('id_front') || !approvedTypes.has('id_back')) {
          return res.status(400).json({ error: 'Se requiere la aprobación del frente y dorso del DNI.' });
        }
        const { error: updErr } = await supabaseAdmin
          .from('persons')
          .update({
            verification_level: 2,
            identity_verified_method: 'admin_review',
            identity_verified_at: now,
            updated_at: now,
          })
          .eq('id', personId);
        if (updErr) return res.status(500).json(supabaseError(updErr, `${action} update`));
        return res.json({ success: true });
      }
      default:
        return res.status(400).json({ error: 'Acción desconocida.' });
    }
  } catch (err: any) {
    console.error('[Admin Action Error]', action, err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});


const getGoogleMapsApiKey = (): string => {
  return (
    process.env.Google_Places_Key ||
    process.env.GOOGLE_PLACES_KEY ||
    process.env.Google_Maps_Platform_KEY ||
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
};

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    ...(APP_VERSION ? { version: APP_VERSION } : {}),
  });
});

// Dynamic robots.txt controlled by APP_NOINDEX (blocks crawlers in dev/staging)
app.get('/robots.txt', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('text/plain; charset=utf-8').send(buildRobotsTxt(APP_NOINDEX));
});

// ------------------------------------------------------------------------------
// BLOQUE 4 API ENDPOINTS: ENDORSEMENTS, ACCOUNT DELETE, PRIVACY DPO, STORAGE
// ------------------------------------------------------------------------------

// POST /api/endorsements — Validates voter eligibility, anti-self-endorsement,
// relationship backing (Camino A / B), and recomputes role_metrics server-side.
app.post('/api/endorsements', async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio no disponible.', __SERVER_UNREACHABLE__: true });
  }
  const caller = await resolveAuthenticatedPerson(req);
  if (!caller) {
    return res.status(401).json({ error: 'Debes iniciar sesión con tu cuenta verificada para emitir una recomendación.' });
  }

  const body = (req.body || {}) as Record<string, any>;
  const targetPersonId = typeof body.person_id === 'string' ? body.person_id.trim() : '';
  const professionId = typeof body.profession_id === 'string' ? body.profession_id.trim() : '';
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(targetPersonId) || !/^[a-zA-Z0-9_-]{1,80}$/.test(professionId)) {
    return res.status(400).json({ error: 'Identificadores del profesional o especialidad inválidos.' });
  }

  const voterId = caller.person.id as string;
  if (voterId === targetPersonId) {
    return res.status(400).json({ error: 'No está permitido auto-recomendarse según las reglas de integridad.' });
  }

  try {
    const { data: dupRows, error: dupErr } = await supabaseAdmin
      .from('endorsements')
      .select('id')
      .eq('voter_person_id', voterId)
      .eq('person_id', targetPersonId)
      .eq('profession_id', professionId)
      .limit(1);
    if (dupErr) {
      console.error('[POST /api/endorsements] duplicate check:', dupErr.message);
      return res.status(500).json({ error: 'Error interno del servidor.' });
    }
    if (dupRows && dupRows.length > 0) {
      return res.status(409).json({ error: 'Ya has emitido una recomendación para este profesional en esta especialidad.' });
    }

    const sanitizedScores = clampEndorsementScores(body.scores || {});

    // Authoritatively resolve verification_source server-side (never trust client flag)
    let verificationSource: 'none' | 'appointment' | 'confirmed_relationship' = 'none';
    let appointmentId: string | null = null;
    let evaluationRequestId: string | null = null;

    const { data: aptRows } = await supabaseAdmin
      .from('appointment_requests')
      .select('id')
      .eq('professional_person_id', targetPersonId)
      .eq('requester_person_id', voterId)
      .in('status', ['approved', 'completed'])
      .order('created_at', { ascending: false })
      .limit(1);
    if (aptRows && aptRows.length > 0) {
      verificationSource = 'appointment';
      appointmentId = aptRows[0].id;
    } else {
      const { data: evalRows } = await supabaseAdmin
        .from('evaluation_requests')
        .select('id, requester_id, invited_evaluator_id, invited_email')
        .eq('status', 'confirmed')
        .in('requester_id', [targetPersonId, voterId]);
      const voterEmail = (caller.email || '').toLowerCase();
      const matchedEval = (evalRows || []).find(
        (er: any) =>
          (er.requester_id === targetPersonId &&
            (er.invited_evaluator_id === voterId ||
              (voterEmail && typeof er.invited_email === 'string' && er.invited_email.toLowerCase() === voterEmail))) ||
          (er.requester_id === voterId && er.invited_evaluator_id === targetPersonId)
      );
      if (matchedEval) {
        verificationSource = 'confirmed_relationship';
        evaluationRequestId = matchedEval.id;
      }
    }

    const countsTowardTrustScore = verificationSource === 'appointment' || verificationSource === 'confirmed_relationship';
    const nowIso = new Date().toISOString();
    const visibility =
      body.visibility === 'private' || body.visibility === 'connections' || body.visibility === 'public'
        ? body.visibility
        : 'public';

    const newEndorsement = {
      id: `end_${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`,
      voter_person_id: voterId,
      person_id: targetPersonId,
      profession_id: professionId,
      place_id: typeof body.place_id === 'string' && body.place_id.trim() ? body.place_id.trim() : null,
      role_id: typeof body.role_id === 'string' && body.role_id.trim() ? body.role_id.trim() : null,
      scores: sanitizedScores,
      is_public: body.is_public !== undefined ? Boolean(body.is_public) : visibility === 'public',
      source: 'qr',
      verification_source: verificationSource,
      appointment_id: appointmentId,
      evaluation_request_id: evaluationRequestId,
      counts_toward_trust_score: countsTowardTrustScore,
      relationship_type: typeof body.relationship_type === 'string' ? body.relationship_type.slice(0, 50) : 'paciente',
      organization_or_place:
        typeof body.organization_or_place === 'string' ? body.organization_or_place.trim().slice(0, 160) || null : null,
      role_at_time: typeof body.role_at_time === 'string' ? body.role_at_time.trim().slice(0, 160) || null : null,
      started_at: typeof body.started_at === 'string' && body.started_at.trim() ? body.started_at.trim() : null,
      ended_at: typeof body.ended_at === 'string' && body.ended_at.trim() ? body.ended_at.trim() : nowIso.slice(0, 10),
      would_work_again: body.would_work_again !== undefined ? Boolean(body.would_work_again) : true,
      visibility,
      comments: typeof body.comments === 'string' ? body.comments.trim().slice(0, 2000) || null : null,
      evaluator_name: `${caller.person.first_name || ''} ${caller.person.last_name || ''}`.trim() || null,
      created_at: nowIso,
    };

    const { data: inserted, error: insErr } = await supabaseAdmin
      .from('endorsements')
      .insert(newEndorsement)
      .select('*')
      .single();
    if (insErr) {
      console.error('[POST /api/endorsements] insert:', insErr.message);
      return res.status(500).json({ error: 'Error interno del servidor.' });
    }

    const roleMetrics = await recalculateRoleMetricsInDb(targetPersonId, professionId);
    return res.status(201).json({ success: true, endorsement: inserted || newEndorsement, roleMetrics });
  } catch (err) {
    console.error('[POST /api/endorsements] unexpected:', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// POST /api/account/delete — Real Right-to-be-Forgotten server-side account purge.
app.post('/api/account/delete', async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio no disponible.', __SERVER_UNREACHABLE__: true });
  }
  const requestedPersonId = typeof req.body?.personId === 'string' ? req.body.personId.trim() : '';
  const adminOk = isAdminRequest(req);
  const caller = adminOk ? null : await resolveAuthenticatedPerson(req);

  if (!adminOk && !caller) {
    return res.status(401).json({ error: 'Debes iniciar sesión para eliminar tu cuenta.' });
  }
  const targetPersonId = requestedPersonId || (caller?.person?.id as string | undefined) || '';
  if (!targetPersonId) {
    return res.status(400).json({ error: 'Falta personId.' });
  }
  if (!adminOk && caller?.person?.id !== targetPersonId) {
    return res.status(403).json({ error: 'No estás autorizado para eliminar este perfil.' });
  }

  try {
    const result = await purgePersonAccount(targetPersonId);
    if (!result.found) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    return res.json({ success: true, deletedPersonId: targetPersonId });
  } catch (err) {
    console.error('[POST /api/account/delete] error:', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// POST /api/privacy/deletion-request — Public Ley 25.326 privacy/DPO intake.
app.post('/api/privacy/deletion-request', async (req, res) => {
  const body = (req.body || {}) as Record<string, any>;
  const requesterName = typeof body.requester_name === 'string' ? body.requester_name.trim().slice(0, 160) : '';
  const requesterEmail = typeof body.requester_email === 'string' ? body.requester_email.trim().toLowerCase().slice(0, 160) : '';
  const profileOrDni = typeof body.profile_url_or_dni === 'string' ? body.profile_url_or_dni.trim().slice(0, 250) : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';

  if (!requesterName || !requesterEmail.includes('@') || !profileOrDni) {
    return res.status(400).json({ error: 'Nombre, correo válido y enlace o DNI son obligatorios.' });
  }
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio no disponible.', __SERVER_UNREACHABLE__: true });
  }

  try {
    let targetPersonId: string | null = null;
    let storedIdentifier = '';

    const slugMatch = profileOrDni.match(/\/p\/([a-z0-9-]+)/i);
    if (slugMatch?.[1]) {
      const cleanSlug = slugMatch[1].toLowerCase();
      storedIdentifier = `slug:${cleanSlug}`;
      const { data: pBySlug } = await supabaseAdmin
        .from('persons')
        .select('id')
        .eq('slug', cleanSlug)
        .limit(1);
      if (pBySlug?.[0]?.id) targetPersonId = pBySlug[0].id;
    } else {
      const digitsOnly = profileOrDni.replace(/\D/g, '');
      if (digitsOnly.length >= 7 && digitsOnly.length <= 11 && !profileOrDni.includes('/')) {
        const dniHash = hashServerIdentity(digitsOnly);
        storedIdentifier = dniHash;
        const { data: idMatch } = await supabaseAdmin
          .from('person_identities')
          .select('person_id')
          .eq('national_id_hash', dniHash)
          .limit(1);
        if (idMatch?.[0]?.person_id) targetPersonId = idMatch[0].person_id;
      } else {
        storedIdentifier = `ref:${profileOrDni.slice(0, 120)}`;
        const cleanedSlug = profileOrDni.replace(/^\/+|\/+$/g, '').toLowerCase();
        const { data: pByDirectSlug } = await supabaseAdmin
          .from('persons')
          .select('id')
          .eq('slug', cleanedSlug)
          .limit(1);
        if (pByDirectSlug?.[0]?.id) targetPersonId = pByDirectSlug[0].id;
      }
    }

    const ticketRef = `DPO-${crypto.randomInt(100000, 1000000)}`;
    const row = {
      id: `pdr_${crypto.randomUUID()}`,
      ticket_ref: ticketRef,
      requester_name: requesterName,
      requester_email: requesterEmail,
      profile_url_or_dni_hash: storedIdentifier,
      target_person_id: targetPersonId,
      reason: reason || null,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    const { error: insErr } = await supabaseAdmin.from('privacy_deletion_requests').insert(row);
    if (insErr) {
      console.error('[POST /api/privacy/deletion-request] insert:', insErr.message);
      return res.status(500).json({ error: 'Error interno del servidor.' });
    }

    return res.status(201).json({ success: true, ticketRef, targetPersonFound: Boolean(targetPersonId) });
  } catch (err) {
    console.error('[POST /api/privacy/deletion-request] unexpected:', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// POST /api/storage/upload — Binary upload proxy enforcing magic-byte MIME checks & bucket permissions.
app.post(
  '/api/storage/upload',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], limit: '8mb' }),
  async (req, res) => {
    if (!supabaseAdmin) {
      return res.status(503).json({ error: 'Servicio no disponible.', __SERVER_UNREACHABLE__: true });
    }
    const kind = typeof req.query.kind === 'string' ? req.query.kind : '';
    const personId = typeof req.query.personId === 'string' ? req.query.personId.trim() : '';
    const subType = typeof req.query.subType === 'string' ? req.query.subType.trim() : 'file';

    if (!['avatar', 'verification_doc', 'credential_doc', 'dispute_doc'].includes(kind)) {
      return res.status(400).json({ error: 'Tipo de carga inválido.' });
    }
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(personId) || !/^[a-zA-Z0-9_-]{1,50}$/.test(subType)) {
      return res.status(400).json({ error: 'Parámetros de ruta inválidos.' });
    }

    const adminOk = isAdminRequest(req);
    const caller = adminOk ? null : await resolveAuthenticatedPerson(req);

    if (kind === 'dispute_doc') {
      const { data: targetRow } = await supabaseAdmin.from('persons').select('id').eq('id', personId).single();
      if (!targetRow) {
        return res.status(404).json({ error: 'Perfil objetivo no encontrado.' });
      }
    } else if (!adminOk && (!caller || caller.person.id !== personId)) {
      return res.status(401).json({ error: 'No autorizado para subir archivos a este perfil.' });
    }

    const fileBuf = req.body;
    if (!Buffer.isBuffer(fileBuf) || fileBuf.length === 0) {
      return res.status(400).json({ error: 'Archivo vacío o Content-Type no soportado.' });
    }

    const detected = detectAllowedMime(fileBuf);
    if (!detected) {
      return res.status(400).json({ error: 'Formato de archivo inválido (solo JPG, PNG, WebP o PDF).' });
    }
    if (kind === 'avatar') {
      if (detected.mime === 'application/pdf') {
        return res.status(400).json({ error: 'El avatar debe ser una imagen JPG, PNG o WebP.' });
      }
      if (fileBuf.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'El avatar supera el límite de 2 MB.' });
      }
    } else if (fileBuf.length > 8 * 1024 * 1024) {
      return res.status(400).json({ error: 'El documento supera el límite de 8 MB.' });
    }

    try {
      await ensureStorageBuckets();
      const randomTag = crypto.randomUUID().slice(0, 8);
      if (kind === 'avatar') {
        const objectPath = `${personId}/avatar_${Date.now()}_${randomTag}.${detected.ext}`;
        const { error: upErr } = await supabaseAdmin.storage.from('avatars').upload(objectPath, fileBuf, {
          contentType: detected.mime,
          upsert: true,
        });
        if (upErr) {
          console.error('[POST /api/storage/upload] avatars:', upErr.message);
          return res.status(500).json({ error: 'Error interno del servidor.' });
        }
        const { data: pub } = supabaseAdmin.storage.from('avatars').getPublicUrl(objectPath);
        return res.json({ success: true, url: pub.publicUrl, objectPath });
      }

      const folder = kind === 'dispute_doc' ? `disputes/${personId}` : personId;
      const objectPath = `${folder}/${subType}_${Date.now()}_${randomTag}.${detected.ext}`;
      const { error: upErr } = await supabaseAdmin.storage.from('verification-docs').upload(objectPath, fileBuf, {
        contentType: detected.mime,
        upsert: true,
      });
      if (upErr) {
        console.error('[POST /api/storage/upload] verification-docs:', upErr.message);
        return res.status(500).json({ error: 'Error interno del servidor.' });
      }
      const uri = `storage://verification-docs/${objectPath}`;
      const previewUrl = await signStorageUri(uri, 900);
      return res.json({ success: true, url: uri, previewUrl, objectPath });
    } catch (err) {
      console.error('[POST /api/storage/upload] unexpected:', err);
      return res.status(500).json({ error: 'Error interno del servidor.' });
    }
  }
);

// POST /api/storage/signed-url — Issues temporary signed URLs for private docs (owner or admin only).
app.post('/api/storage/signed-url', async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Servicio no disponible.', __SERVER_UNREACHABLE__: true });
  }
  const uri = typeof req.body?.uri === 'string' ? req.body.uri.trim() : '';
  const parsed = parseStorageUri(uri);
  if (!parsed) {
    return res.status(400).json({ error: 'URI de Storage inválida.' });
  }
  const adminOk = isAdminRequest(req);
  const caller = adminOk ? null : await resolveAuthenticatedPerson(req);
  const isOwner = Boolean(caller && parsed.objectPath.startsWith(`${caller.person.id}/`));
  if (!adminOk && !isOwner) {
    return res.status(401).json({ error: 'No autorizado para acceder a este documento.' });
  }

  const signedUrl = await signStorageUri(uri, 300);
  if (!signedUrl) {
    return res.status(404).json({ error: 'No se pudo generar la URL firmada.' });
  }
  return res.json({ success: true, signedUrl });
});

registerGooglePlacesRoutes(app, getGoogleMapsApiKey);

// Vite Middleware for Frontend Integration
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    const baseIndexHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
    const runtimeHtml = injectRuntimeConfigIntoHtml(
      baseIndexHtml,
      buildPublicRuntimeConfig(process.env)
    );
    app.use('/assets', express.static(path.join(distPath, 'assets'), { maxAge: '1y', immutable: true }));
    app.use('/assets', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.use(express.static(distPath, { index: false }));
    app.get('*', async (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      try {
        const meta = await resolveRouteSocialMeta(
          req.path,
          getAppBaseUrl(req),
          supabaseAdmin || supabasePublicReader
        );
        if (meta) {
          return res.status(200).type('html').send(injectSocialMetaIntoHtml(runtimeHtml, meta));
        }
      } catch (err) {
        console.warn('[SSR OpenGraph]', err);
      }
      return res.status(200).type('html').send(runtimeHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Recommend.ar server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
});
