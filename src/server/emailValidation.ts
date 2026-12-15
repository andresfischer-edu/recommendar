/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Validación de cuentas por correo, propia de la aplicación (no depende de
 * Supabase Auth ni de su SMTP). Ver `docs/EMAIL_Y_NOTIFICACIONES.md`.
 *
 * Diseño: tokens **sin estado** (stateless) firmados con HMAC-SHA256.
 *   - No requieren tabla ni base de datos para generarse/validarse.
 *   - Caducan por tiempo (`exp`), por lo que no hay que revocarlos.
 *   - El secreto vive SOLO en el servidor (`EMAIL_TOKEN_SECRET` o, como
 *     respaldo, el secreto de sesión de admin).
 *
 * El estado final "correo confirmado" se persiste en `person_emails.confirmed`
 * (y, si el proveedor de auth lo necesita, se sincroniza con Supabase Auth).
 */

import crypto from 'crypto';

export type ConfirmTokenPurpose = 'signup' | 'claim';

export interface ConfirmTokenPayload {
  /** id de la persona (`persons.id`). */
  pid: string;
  /** correo a confirmar (minúsculas). */
  em: string;
  /** propósito del token. */
  purpose: ConfirmTokenPurpose;
  /** emitido en (epoch ms). */
  iat: number;
  /** expira en (epoch ms). */
  exp: number;
}

export type VerifyFailureReason = 'malformed' | 'signature' | 'expired' | 'secret';

export interface VerifyResult {
  ok: boolean;
  payload?: ConfirmTokenPayload;
  reason?: VerifyFailureReason;
}

const TOKEN_VERSION = 'v1';
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

/**
 * Resuelve el secreto de firma de tokens. Devuelve `null` si no hay ninguno
 * suficientemente largo, en cuyo caso la validación propia queda deshabilitada
 * y el sistema cae al comportamiento legado (Supabase envía el correo).
 */
export function resolveEmailSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const candidates = [env.EMAIL_TOKEN_SECRET, env.ADMIN_SESSION_SECRET, env.ADMIN_PASSWORD];
  for (const value of candidates) {
    const secret = String(value || '').trim();
    if (secret.length >= 16) return secret;
  }
  return null;
}

function base64urlEncode(input: string): string {
  return Buffer.from(input, 'utf-8').toString('base64url');
}

function base64urlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf-8');
}

function sign(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${TOKEN_VERSION}.${payloadB64}`).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Token TTL según entorno (`EMAIL_CONFIRM_TTL_HOURS`, por defecto 24h). */
export function confirmTokenTtlMs(env: NodeJS.ProcessEnv = process.env): number {
  const hours = Number.parseInt(String(env.EMAIL_CONFIRM_TTL_HOURS ?? ''), 10);
  if (!Number.isFinite(hours) || hours <= 0) return DEFAULT_TTL_MS;
  return Math.min(hours, 24 * 14) * 60 * 60 * 1000;
}

export function createConfirmToken(
  input: { pid: string; em: string; purpose?: ConfirmTokenPurpose },
  secret: string,
  ttlMs: number = DEFAULT_TTL_MS,
  now: number = Date.now()
): string {
  const payload: ConfirmTokenPayload = {
    pid: String(input.pid),
    em: String(input.em).trim().toLowerCase(),
    purpose: input.purpose || 'signup',
    iat: now,
    exp: now + ttlMs,
  };
  const payloadB64 = base64urlEncode(JSON.stringify(payload));
  return `${TOKEN_VERSION}.${payloadB64}.${sign(payloadB64, secret)}`;
}

export function verifyConfirmToken(
  token: string,
  secret: string | null,
  now: number = Date.now()
): VerifyResult {
  if (!secret) return { ok: false, reason: 'secret' };
  const raw = String(token || '');
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION) return { ok: false, reason: 'malformed' };
  const [, payloadB64, signature] = parts;
  if (!safeEqual(signature, sign(payloadB64, secret))) return { ok: false, reason: 'signature' };

  let payload: ConfirmTokenPayload;
  try {
    payload = JSON.parse(base64urlDecode(payloadB64));
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (!payload || typeof payload.pid !== 'string' || typeof payload.em !== 'string' || typeof payload.exp !== 'number') {
    return { ok: false, reason: 'malformed' };
  }
  if (!Number.isFinite(payload.exp) || now > payload.exp) return { ok: false, reason: 'expired' };
  return { ok: true, payload };
}

/** URL pública a la que apunta el botón del correo. */
export function buildConfirmationUrl(baseUrl: string, token: string): string {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  return `${base}/api/auth/confirm-email?token=${encodeURIComponent(token)}`;
}

export interface ConfirmationEmailInput {
  name: string;
  url: string;
  expiresHours: number;
  appName?: string;
}

/**
 * Plantilla del correo de validación de cuenta. HTML sobrio y responsive con
 * identidad Recommend.ar (violeta/cian) + versión texto plano.
 */
export function renderConfirmationEmail({ name, url, expiresHours, appName = 'Recommend.ar' }: ConfirmationEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName = escapeHtml(name || 'colega');
  const safeUrl = escapeHtml(url);
  const subject = `Confirmá tu cuenta de ${appName}`;

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#080A12;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F8FAFC;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#080A12;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#131726;border:1px solid rgba(255,255,255,0.08);border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 8px;text-align:center;">
                <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#F8FAFC;">
                  Recommend<span style="color:#A78BFA;">.ar</span>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;text-align:center;font-size:16px;line-height:1.6;color:#CBD5E1;">
                <p style="margin:16px 0 0;">Hola ${safeName},</p>
                <p style="margin:12px 0 0;">Tu cuenta ya está creada. Confirmá tu correo para poder iniciar sesión desde cualquier dispositivo.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px;text-align:center;">
                <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;border-radius:9999px;background:linear-gradient(135deg,#6366F1,#7C3AED);color:#FFFFFF;font-weight:700;font-size:15px;text-decoration:none;">Confirmar mi correo</a>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px;text-align:center;font-size:12px;line-height:1.6;color:#94A3B8;">
                <p style="margin:0 0 8px;">El enlace vence en ${expiresHours} hora(s). Si expira, podés pedir uno nuevo desde la aplicación.</p>
                <p style="margin:0;word-break:break-all;">Si el botón no funciona, copiá y pegá esta dirección:<br /><a href="${safeUrl}" style="color:#7DD3FC;">${safeUrl}</a></p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;font-size:11px;color:#64748B;">
                Si no creaste esta cuenta, ignorá este mensaje.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Hola ${name || 'colega'},`,
    '',
    `Tu cuenta de ${appName} ya está creada. Confirmá tu correo abriendo este enlace:`,
    url,
    '',
    `El enlace vence en ${expiresHours} hora(s). Si no creaste esta cuenta, ignorá este mensaje.`,
  ].join('\n');

  return { subject, html, text };
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
