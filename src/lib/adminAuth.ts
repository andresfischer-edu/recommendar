/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Admin authentication is handled server-side (see server.ts).
 * The client never receives or validates the admin password: it only exchanges
 * credentials with /api/auth/admin/login and relies on an HttpOnly session cookie.
 */

export const ADMIN_DEFAULT_EMAIL = 'admin@recommend.ar';
export const ADMIN_DEFAULT_NAME = 'Super Administrador Recommend.ar';

interface AdminLoginResponse {
  success: boolean;
  error?: string;
  admin?: { email: string; name: string };
}

export interface AdminSessionResponse {
  success: boolean;
  isAdmin: boolean;
  email?: string;
  name?: string;
  error?: string;
}

/**
 * Exchanges admin credentials with the server. On success the server sets an
 * HttpOnly session cookie; nothing secret is stored in the browser.
 */
export async function adminLogin(email: string, password: string): Promise<AdminLoginResponse> {
  try {
    const res = await fetch('/api/auth/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudo iniciar sesión como administrador.' };
    }
    return { success: true, admin: body?.admin };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

/**
 * Checks whether the current HttpOnly session cookie identifies an admin.
 */
export async function checkAdminSession(): Promise<AdminSessionResponse> {
  try {
    const res = await fetch('/api/auth/admin/session', { method: 'GET' });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, isAdmin: false, error: body?.error || 'Servicio no disponible.' };
    }
    return {
      success: true,
      isAdmin: !!body?.isAdmin,
      email: body?.email,
      name: body?.name,
    };
  } catch {
    return { success: false, isAdmin: false, error: 'Error de conexión con el servidor.' };
  }
}

/**
 * Destroys the admin session cookie (HttpOnly — only the server can clear it).
 * Reports failure honestly so callers can notify the user the session is still active.
 */
export async function adminLogout(): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/admin/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) {
      return { success: false, error: 'No se pudo cerrar la sesión de administrador.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

/**
 * Performs an admin mutation through the server proxy. The admin session cookie
 * must be present; the service role key never leaves the server.
 */
export async function runAdminAction(
  action: string,
  payload?: Record<string, unknown>
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload: payload || {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'La acción administrativa falló.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

/**
 * Loads the real verification-docs queue (all users) through the admin proxy.
 * The client anon role is RLS-scoped to the authenticated owner, so the admin
 * panel can only mirror the queue via the service role on the server.
 */
export async function adminListVerifications(): Promise<{
  success: boolean;
  docs?: unknown[];
  persons?: unknown[];
  identities?: unknown[];
  credentials?: unknown[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_verifications', payload: {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudieron cargar las verificaciones.' };
    }
    return {
      success: true,
      docs: body?.docs,
      persons: body?.persons,
      identities: body?.identities,
      credentials: body?.credentials,
    };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

/**
 * Loads the real place-verification queue (all users) through the admin proxy.
 * place_verifications RLS is owner-only, so the admin panel mirrors the queue
 * via the service role on the server (same reason as adminListVerifications).
 */
export async function adminListPlaceVerifications(): Promise<{
  success: boolean;
  placeVerifications?: unknown[];
  places?: unknown[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_place_verifications', payload: {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudieron cargar las verificaciones de establecimientos.' };
    }
    return {
      success: true,
      placeVerifications: body?.placeVerifications,
      places: body?.places,
    };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

export async function adminSignStorageUrl(uri: string): Promise<{ success: boolean; signedUrl?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sign_storage_url', payload: { uri } }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudo firmar el archivo.' };
    }
    return { success: true, signedUrl: body?.signedUrl };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

export async function adminListPremiumRequests(): Promise<{
  success: boolean;
  premiumRequests?: unknown[];
  persons?: unknown[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_premium_requests', payload: {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudieron cargar las solicitudes Premium.' };
    }
    return { success: true, premiumRequests: body?.premiumRequests, persons: body?.persons };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

export async function adminListDisputes(): Promise<{
  success: boolean;
  disputes?: unknown[];
  auditLogs?: unknown[];
  persons?: unknown[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_disputes', payload: {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudieron cargar las disputas.' };
    }
    return { success: true, disputes: body?.disputes, auditLogs: body?.auditLogs, persons: body?.persons };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}

export async function adminListDeletionRequests(): Promise<{
  success: boolean;
  deletionRequests?: unknown[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_deletion_requests', payload: {} }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: body?.error || 'No se pudieron cargar las solicitudes de privacidad.' };
    }
    return { success: true, deletionRequests: body?.deletionRequests };
  } catch {
    return { success: false, error: 'Error de conexión con el servidor.' };
  }
}