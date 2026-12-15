/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Capa de correo del servidor, **agnóstica del proveedor**.
 *
 * Objetivo (ver `docs/EMAIL_Y_NOTIFICACIONES.md`): que el envío de correos no
 * dependa de Supabase ni de la base de datos, y que soporte varios proveedores
 * en orden de prioridad (primario → secundario → terciario) con failover
 * automático cuando uno falla.
 *
 * Este módulo NO conoce Supabase, la base ni el negocio: recibe un mensaje y lo
 * entrega por el primer proveedor que responda. Se configura enteramente por
 * variables de entorno (`MAIL_*`).
 *
 * Uso:
 *   const res = await sendMail({ to, subject, html, text });
 *   // res.provider === 'BREVO' | 'GMAIL' | 'SENDGRID' | ...
 *
 * Si todos los proveedores fallan lanza `MailDeliveryError` con el detalle de
 * cada intento, para que el llamador decida (reintentar, avisar al usuario).
 */

import nodemailer from 'nodemailer';

// ─── Tipos públicos ───────────────────────────────────────────────────────────

export interface MailFrom {
  name: string;
  email: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** Sobreescribe el remitente por defecto (`MAIL_FROM`). */
  from?: MailFrom;
  replyTo?: string;
}

export type MailProviderType = 'smtp' | 'brevo' | 'resend' | 'sendgrid' | 'console';

export interface MailProviderConfig {
  /** Identificador normalizado en MAYÚSCULAS, p. ej. `BREVO`. */
  name: string;
  type: MailProviderType;
  // SMTP
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  // Proveedores HTTP
  apiKey?: string;
}

export interface MailConfig {
  from: MailFrom;
  /** Orden de intentos: primario primero. */
  providers: MailProviderConfig[];
  timeoutMs: number;
}

export interface MailTransport {
  readonly name: string;
  send(message: EmailMessage, from: MailFrom): Promise<{ id?: string }>;
}

export interface MailAttempt {
  provider: string;
  ok: boolean;
  error?: string;
  ms: number;
}

export interface SendMailResult {
  ok: true;
  provider: string;
  id?: string;
  attempts: MailAttempt[];
}

export class MailDeliveryError extends Error {
  readonly attempts: MailAttempt[];
  constructor(message: string, attempts: MailAttempt[]) {
    super(message);
    this.name = 'MailDeliveryError';
    this.attempts = attempts;
  }
}

// ─── Utilidades de parseo ─────────────────────────────────────────────────────

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

/** Normaliza el nombre de un proveedor a una clave de entorno estable. */
export function normalizeProviderKey(name: string): string {
  return name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_');
}

/** `"Nombre <mail@dominio>"` → `{ name, email }`. Acepta solo una dirección. */
export function parseMailFrom(value?: string, fallbackName?: string): MailFrom {
  const raw = String(value || '').trim();
  const fallback = (fallbackName || 'Recommend.ar').trim() || 'Recommend.ar';
  const angled = raw.match(/^(.*)<([^>]+)>\s*$/);
  if (angled) {
    const name = angled[1].trim().replace(/^"|"$/g, '') || fallback;
    const email = angled[2].trim();
    if (email.includes('@')) return { name, email };
  }
  if (raw.includes('@') && !raw.includes(' ')) {
    return { name: fallback, email: raw };
  }
  return { name: fallback, email: raw || 'no-reply@recommend.ar' };
}

export function formatMailFrom(from: MailFrom): string {
  return from.name ? `${from.name} <${from.email}>` : from.email;
}

function readProvider(name: string, env: NodeJS.ProcessEnv): MailProviderConfig | null {
  const key = normalizeProviderKey(name);
  const prefix = `MAIL_${key}`;
  const type = String(env[`${prefix}_TYPE`] || 'smtp').trim().toLowerCase() as MailProviderType;

  if (type === 'console') {
    return { name: key, type };
  }

  if (type === 'smtp') {
    const host = String(env[`${prefix}_HOST`] || '').trim();
    if (!host) return null;
    const port = clampInt(env[`${prefix}_PORT`], 587, 1, 65535);
    const secureRaw = env[`${prefix}_SECURE`];
    const secure = secureRaw ? String(secureRaw).trim().toLowerCase() === 'true' : port === 465;
    return {
      name: key,
      type,
      host,
      port,
      secure,
      user: String(env[`${prefix}_USER`] || '').trim() || undefined,
      pass: env[`${prefix}_PASS`] || undefined,
    };
  }

  if (type === 'brevo' || type === 'resend' || type === 'sendgrid') {
    const apiKey = String(env[`${prefix}_API_KEY`] || '').trim();
    if (!apiKey) return null;
    return { name: key, type, apiKey };
  }

  return null;
}

/**
 * Lee la configuración de correo del entorno. Los proveedores sin datos
 * suficientes se ignoran (con un warning) en lugar de romper el arranque.
 */
export function loadMailConfig(env: NodeJS.ProcessEnv = process.env): MailConfig {
  const from = parseMailFrom(env.MAIL_FROM, env.MAIL_FROM_NAME);
  const names = String(env.MAIL_PROVIDERS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const providers: MailProviderConfig[] = [];
  for (const name of names) {
    const provider = readProvider(name, env);
    if (provider) {
      providers.push(provider);
    } else {
      console.warn(`[mail] Proveedor "${name}" ignorado: configuración incompleta (revisa MAIL_${normalizeProviderKey(name)}_*).`);
    }
  }

  const timeoutMs = clampInt(env.MAIL_TIMEOUT_MS, 8000, 1000, 60000);
  return { from, providers, timeoutMs };
}

/** `true` si hay al menos un proveedor de correo utilizable. */
export function isMailerConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return loadMailConfig(env).providers.length > 0;
}

/** Nombres de proveedores configurados (sin secretos), para diagnóstico. */
export function describeMailProviders(env: NodeJS.ProcessEnv = process.env): { configured: boolean; from: MailFrom; providers: Array<{ name: string; type: MailProviderType }> } {
  const cfg = loadMailConfig(env);
  return {
    configured: cfg.providers.length > 0,
    from: cfg.from,
    providers: cfg.providers.map((p) => ({ name: p.name, type: p.type })),
  };
}

// ─── Timeout ──────────────────────────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  if (!ms || ms <= 0) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}: timeout tras ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

// ─── Transportes ──────────────────────────────────────────────────────────────

async function postJson(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function readError(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  return `HTTP ${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 300)}` : ''}`;
}

/**
 * Construye el transporte concreto de un proveedor. Exportado para poder
 * inyectar transportes falsos en los tests.
 */
export function createTransport(cfg: MailProviderConfig, timeoutMs: number): MailTransport {
  switch (cfg.type) {
    case 'console':
      return {
        name: cfg.name,
        async send(message, from) {
          console.log(`[mail:console] → ${message.to} | de ${formatMailFrom(message.from || from)} | ${message.subject}`);
          return { id: `console-${Date.now()}` };
        },
      };

    case 'smtp': {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure === true,
        auth: cfg.user ? { user: cfg.user, pass: cfg.pass || '' } : undefined,
        connectionTimeout: timeoutMs,
        greetingTimeout: timeoutMs,
        socketTimeout: timeoutMs,
      });
      return {
        name: cfg.name,
        async send(message, from) {
          const info = await transporter.sendMail({
            from: formatMailFrom(message.from || from),
            to: message.to,
            subject: message.subject,
            html: message.html,
            text: message.text,
            replyTo: message.replyTo,
          });
          return { id: info.messageId };
        },
      };
    }

    case 'brevo':
      return {
        name: cfg.name,
        async send(message, from) {
          const sender = message.from || from;
          const res = await postJson(
            'https://api.brevo.com/v3/smtp/email',
            { 'api-key': cfg.apiKey || '', accept: 'application/json' },
            {
              sender: { name: sender.name, email: sender.email },
              to: [{ email: message.to }],
              subject: message.subject,
              htmlContent: message.html,
              textContent: message.text,
              ...(message.replyTo ? { replyTo: { email: message.replyTo } } : {}),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(await readError(res));
          const json: any = await res.json().catch(() => ({}));
          return { id: json?.messageId };
        },
      };

    case 'resend':
      return {
        name: cfg.name,
        async send(message, from) {
          const res = await postJson(
            'https://api.resend.com/emails',
            { Authorization: `Bearer ${cfg.apiKey || ''}` },
            {
              from: formatMailFrom(message.from || from),
              to: [message.to],
              subject: message.subject,
              html: message.html,
              text: message.text,
              ...(message.replyTo ? { reply_to: message.replyTo } : {}),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(await readError(res));
          const json: any = await res.json().catch(() => ({}));
          return { id: json?.id };
        },
      };

    case 'sendgrid':
      return {
        name: cfg.name,
        async send(message, from) {
          const sender = message.from || from;
          const content: Array<{ type: string; value: string }> = [{ type: 'text/html', value: message.html }];
          if (message.text) content.push({ type: 'text/plain', value: message.text });
          const res = await postJson(
            'https://api.sendgrid.com/v3/mail/send',
            { Authorization: `Bearer ${cfg.apiKey || ''}` },
            {
              personalizations: [{ to: [{ email: message.to }] }],
              from: { email: sender.email, name: sender.name },
              subject: message.subject,
              content,
              ...(message.replyTo ? { reply_to: { email: message.replyTo } } : {}),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(await readError(res));
          return {};
        },
      };

    default:
      throw new Error(`Tipo de proveedor de correo desconocido: ${String(cfg.type)}`);
  }
}

// ─── Circuit breaker en memoria ───────────────────────────────────────────────
// Si un proveedor falla N veces seguidas se lo saltea temporalmente, para no
// pagar el timeout completo en cada envío mientras está caído. Si TODOS están
// en cooldown se intenta igual (nunca se bloquea el envío por completo).

const COOLDOWN_THRESHOLD = 3;
const COOLDOWN_MS = 60_000;
const cooldowns = new Map<string, { failures: number; until: number }>();

function isCoolingDown(name: string): boolean {
  const state = cooldowns.get(name);
  return !!state && state.failures >= COOLDOWN_THRESHOLD && Date.now() < state.until;
}

function markSuccess(name: string): void {
  cooldowns.delete(name);
}

function markFailure(name: string): void {
  const state = cooldowns.get(name) || { failures: 0, until: 0 };
  state.failures += 1;
  state.until = Date.now() + COOLDOWN_MS;
  cooldowns.set(name, state);
}

/** Solo para tests: limpia el estado del circuit breaker. */
export function __resetMailCooldowns(): void {
  cooldowns.clear();
}

// ─── API principal ────────────────────────────────────────────────────────────

export interface SendMailDeps {
  config?: MailConfig;
  /** Transportes ya construidos (tests / inyección). */
  transports?: MailTransport[];
  env?: NodeJS.ProcessEnv;
  /** Desactiva el circuit breaker (útil en tests). */
  useCooldown?: boolean;
}

/**
 * Entrega `message` por el primer proveedor disponible, en orden. Si un
 * proveedor falla se pasa al siguiente; al agotarlos lanza `MailDeliveryError`.
 */
export async function sendMail(message: EmailMessage, deps: SendMailDeps = {}): Promise<SendMailResult> {
  const config = deps.config || loadMailConfig(deps.env || process.env);
  const transports = deps.transports || config.providers.map((p) => createTransport(p, config.timeoutMs));
  if (transports.length === 0) {
    throw new MailDeliveryError('No hay proveedores de correo configurados.', []);
  }

  const useCooldown = deps.useCooldown !== false;
  let ordered = transports;
  if (useCooldown) {
    const ready = transports.filter((t) => !isCoolingDown(t.name));
    // Si todos están en cooldown, intentamos igual con todos (mejor esfuerzo).
    if (ready.length > 0) ordered = ready;
  }

  const attempts: MailAttempt[] = [];
  for (const transport of ordered) {
    const start = Date.now();
    try {
      const result = await withTimeout(transport.send(message, message.from || config.from), config.timeoutMs, transport.name);
      if (useCooldown) markSuccess(transport.name);
      attempts.push({ provider: transport.name, ok: true, ms: Date.now() - start });
      return { ok: true, provider: transport.name, id: result?.id, attempts };
    } catch (err: any) {
      if (useCooldown) markFailure(transport.name);
      const detail = err?.message || String(err);
      attempts.push({ provider: transport.name, ok: false, error: detail, ms: Date.now() - start });
      console.error(`[mail] El proveedor ${transport.name} falló: ${detail}`);
    }
  }

  throw new MailDeliveryError('Todos los proveedores de correo fallaron.', attempts);
}
