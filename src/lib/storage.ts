/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Person,
  PersonIdentity,
  PersonEmail,
  Place,
  Role,
  WorkSchedule,
  Credential,
  Endorsement,
  RoleMetrics,
  PersonVerificationDoc,
  PlaceVerification,
  RefBranch,
  RefProfession,
  RefSpecialty,
  RefCity,
  RefProvince,
  RefCountry,
  RefIdType,
  AdminUser,
  ClaimAttempt,
  Plan,
  AppointmentRequest,
  UserConnection,
  ProfileDispute,
  DisputeAuditLog,
  EvaluationRequest,
  BlockedAvailability,
  BlockedAvailabilityType,
  QuoteRequest,
  QuoteProforma,
  PremiumRequest,
  PrivacyDeletionRequest,
} from '../types';
import { clampEndorsementScores, recalculateRoleMetrics, getGlobalTrustScore } from './reputationCalc';
import type { GlobalTrustResult } from './reputationCalc';
import {
  SEED_COUNTRIES,
  SEED_ID_TYPES,
  SEED_PROVINCES,
  SEED_CITIES,
  SEED_BRANCHES,
  SEED_PROFESSIONS,
  SEED_SPECIALTIES,
} from '../data/referenceCatalogs';
import {
  SEED_PLACES,
  SEED_PERSONS,
  SEED_PERSON_IDENTITIES,
  SEED_PERSON_EMAILS,
  SEED_ROLES,
  SEED_WORK_SCHEDULES,
  SEED_CREDENTIALS,
  SEED_ENDORSEMENTS,
  SEED_ROLE_METRICS,
  SEED_PERSON_VERIFICATION_DOCS,
  SEED_PLACE_VERIFICATIONS,
  SEED_ADMIN_USERS,
  SEED_APPOINTMENTS,
  SEED_USER_CONNECTIONS,
  SEED_PROFILE_DISPUTES,
  SEED_DISPUTE_AUDIT_LOGS,
  SEED_EVALUATION_REQUESTS,
  SEED_BLOCKED_AVAILABILITIES,
  SEED_QUOTE_REQUESTS,
} from '../data/seedData';

const runtimeConfig = (
  globalThis as { __RECOMMEND_CONFIG__?: Record<string, string | undefined> }
).__RECOMMEND_CONFIG__;

export const IS_DEMO_MODE: boolean =
  runtimeConfig?.VITE_DEMO_MODE === 'true'
    ? true
    : typeof __DEMO_MODE__ !== 'undefined'
      ? __DEMO_MODE__
      : Boolean(typeof process !== 'undefined' && process.env?.VITE_DEMO_MODE === 'true');

const SESSION_STORAGE_KEY = 'recommend_ar_session';

/**
 * Cryptographically random short suffix for records/slugs. Replaces Math.random()
 * so identifiers are never guessable. Falls back to a randomUUID prefix when the
 * Web Crypto API is unavailable (should not happen in modern browsers).
 */
export function secureId(prefix: string): string {
  let rand: string;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    rand = crypto.randomUUID();
  } else if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(4);
    crypto.getRandomValues(arr);
    rand = Array.from(arr, (v) => v.toString(16)).join('');
  } else {
    throw new Error('Web Crypto unavailable — cannot generate secure IDs');
  }
  return `${prefix}${rand.replace(/-/g, '').slice(0, 12)}`;
}

export const GUEST_USER: AppState['currentUser'] = {
  id: 'guest',
  auth_user_id: 'guest',
  email: '',
  name: 'Invitado',
  role: 'guest',
};

/**
 * Purges legacy state keys that previously stored test data in user browser localStorage.
 */
export function purgeLegacyStorage() {
  if (typeof window !== 'undefined') {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('recommend_ar_state') || key === 'recommend_state')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }
}

/**
 * Persists only the authenticated user session (never business data or unmasked PII).
 */
export function saveSession(user: AppState['currentUser']) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  }
}

export function clearSession() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/**
 * Credentials for accounts registered on THIS device. The public Supabase
 * `persons` view deliberately omits `password_hash`, so after a reload a
 * locally-created account would otherwise be unable to prove ownership by
 * password. This minimal registry (person id + email + password HASH only —
 * never the plaintext password) restores that without weakening the DB redaction.
 */
const REGISTERED_IDENTITIES_KEY = 'recommend_ar_registered_identities';

export interface RegisteredIdentity {
  person_id: string;
  email: string;
  password_hash: string;
}

export function saveRegisteredIdentity(identity: RegisteredIdentity) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRegisteredIdentities().filter(
      (r) => r.person_id !== identity.person_id && r.email.toLowerCase() !== identity.email.toLowerCase()
    );
    existing.push(identity);
    localStorage.setItem(REGISTERED_IDENTITIES_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export function getRegisteredIdentities(): RegisteredIdentity[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(REGISTERED_IDENTITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [];
}

export function removeRegisteredIdentity(personId: string) {
  if (typeof window === 'undefined') return;
  try {
    const remaining = getRegisteredIdentities().filter((r) => r.person_id !== personId);
    localStorage.setItem(REGISTERED_IDENTITIES_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }
}

/**
 * Persists the email of an account registered on THIS device whose email
 * confirmation is still pending, so the UI can keep offering a confirmation
 * banner / resend action across reloads (until the link is verified). Cleared
 * as soon as a confirmed session materializes the profile.
 */
const PENDING_EMAIL_CONFIRMATION_KEY = 'recommend_ar_pending_email_confirmation';

export function savePendingEmailConfirmation(email: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PENDING_EMAIL_CONFIRMATION_KEY, email.trim().toLowerCase());
  } catch {
    // ignore
  }
}

export function getPendingEmailConfirmation(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(PENDING_EMAIL_CONFIRMATION_KEY);
  } catch {
    return null;
  }
}

export function clearPendingEmailConfirmation() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PENDING_EMAIL_CONFIRMATION_KEY);
  } catch {
    // ignore
  }
}

export function getStoredSession(): AppState['currentUser'] {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(SESSION_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.role && parsed.id) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }
  return GUEST_USER;
}

export interface AppState {
  currentUser: {
    id: string;
    auth_user_id: string;
    email: string;
    name: string;
    role: 'guest' | 'person' | 'admin';
    person_id?: string;
  };
  countries: RefCountry[];
  idTypes: RefIdType[];
  provinces: RefProvince[];
  cities: RefCity[];
  branches: RefBranch[];
  professions: RefProfession[];
  specialties: RefSpecialty[];
  places: Place[];
  persons: Person[];
  personIdentities: PersonIdentity[];
  personEmails: PersonEmail[];
  roles: Role[];
  workSchedules: WorkSchedule[];
  credentials: Credential[];
  endorsements: Endorsement[];
  roleMetrics: RoleMetrics[];
  personVerificationDocs: PersonVerificationDoc[];
  placeVerifications: PlaceVerification[];
  adminUsers: AdminUser[];
  claimAttempts: ClaimAttempt[];
  appointments: AppointmentRequest[];
  connections: UserConnection[];
  profileDisputes: ProfileDispute[];
  disputeAuditLogs: DisputeAuditLog[];
  evaluationRequests: EvaluationRequest[];
  blockedAvailabilities: BlockedAvailability[];
  quoteRequests: QuoteRequest[];
  premiumRequests: PremiumRequest[];
  privacyDeletionRequests?: PrivacyDeletionRequest[];
}

export function getInitialState(): AppState {
  purgeLegacyStorage();
  const sessionUser = getStoredSession();

  const state: AppState = {
    currentUser: sessionUser,
    countries: SEED_COUNTRIES,
    idTypes: SEED_ID_TYPES,
    provinces: SEED_PROVINCES,
    cities: SEED_CITIES,
    branches: SEED_BRANCHES,
    professions: SEED_PROFESSIONS,
    specialties: SEED_SPECIALTIES,
    places: IS_DEMO_MODE ? SEED_PLACES : [],
    persons: IS_DEMO_MODE ? SEED_PERSONS : [],
    personIdentities: IS_DEMO_MODE ? SEED_PERSON_IDENTITIES : [],
    personEmails: IS_DEMO_MODE ? SEED_PERSON_EMAILS : [],
    roles: IS_DEMO_MODE ? SEED_ROLES : [],
    workSchedules: IS_DEMO_MODE ? SEED_WORK_SCHEDULES : [],
    credentials: IS_DEMO_MODE ? SEED_CREDENTIALS : [],
    endorsements: IS_DEMO_MODE ? SEED_ENDORSEMENTS : [],
    roleMetrics: IS_DEMO_MODE ? SEED_ROLE_METRICS : [],
    personVerificationDocs: IS_DEMO_MODE ? SEED_PERSON_VERIFICATION_DOCS : [],
    placeVerifications: IS_DEMO_MODE ? SEED_PLACE_VERIFICATIONS : [],
    adminUsers: IS_DEMO_MODE ? SEED_ADMIN_USERS : [],
    claimAttempts: [],
    appointments: IS_DEMO_MODE ? SEED_APPOINTMENTS : [],
    connections: IS_DEMO_MODE ? SEED_USER_CONNECTIONS : [],
    profileDisputes: IS_DEMO_MODE ? SEED_PROFILE_DISPUTES : [],
    disputeAuditLogs: IS_DEMO_MODE ? SEED_DISPUTE_AUDIT_LOGS : [],
    evaluationRequests: IS_DEMO_MODE ? SEED_EVALUATION_REQUESTS : [],
    blockedAvailabilities: IS_DEMO_MODE ? SEED_BLOCKED_AVAILABILITIES : [],
    quoteRequests: IS_DEMO_MODE ? SEED_QUOTE_REQUESTS : [],
    premiumRequests: [],
    privacyDeletionRequests: [],
  };

  // Recover the REAL registered email when a restored person session still holds
  // a derived placeholder (older builds persisted `${slug}@recommend.ar`).
  if (state.currentUser.role === 'person' && state.currentUser.person_id) {
    const registeredEmail =
      state.personEmails.find((pe) => pe.person_id === state.currentUser.person_id && pe.is_primary)?.email
      || state.personEmails.find((pe) => pe.person_id === state.currentUser.person_id)?.email;
    if (registeredEmail) {
      state.currentUser = { ...state.currentUser, email: registeredEmail };
    }
  }

  return state;
}

/**
 * In production: Full state is NEVER dumped into local storage.
 * Only non-sensitive session metadata is preserved in client storage.
 * All application business data is persisted solely in Supabase.
 */
export function saveState(state: AppState) {
  if (state.currentUser) {
    saveSession(state.currentUser);
  }
}


// Identity Normalization & Hashing
export function normalizeNationalId(value: string, idTypeCode: string = 'DNI'): string {
  if (!value) return '';
  switch (idTypeCode.toUpperCase()) {
    case 'DNI':
      return value.replace(/\D/g, '').trim();
    case 'CUIT':
    case 'CUIL':
    case 'CUIT_CUIL':
      return value.replace(/\D/g, '').trim();
    default:
      return value.trim().toUpperCase();
  }
}

/**
 * @deprecated Legacy reversible "hmac_..._sec" placeholder — kept ONLY to compare
 * against data created before the sha256 fix. Never use for NEW hashes; use
 * hashIdentitySha256 for all writes. New hashes use sha256$ (see hashIdentitySha256).
 */
export function hashIdentity(normalizedValue: string): string {
  return `hmac_${normalizedValue.toLowerCase().replace(/[^a-z0-9]/g, '')}_sec`;
}

/**
 * One-way SHA-256 identity hash (WebCrypto). Deterministic and matches
 * `sha256$` + hex used by the seed generator and any server-side tooling.
 * The identity value is domain-separated with an app-specific prefix.
 */
export async function hashIdentitySha256(normalizedValue: string): Promise<string> {
  const cleaned = normalizedValue.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleaned) return '';
  const data = new TextEncoder().encode(`recommend.ar:identity:${cleaned}`);
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
    return `sha256$${hex}`;
  }
  // Deterministic fallback for non-WebCrypto environments (explicitly namespaced
  // so it can never collide with a real sha256$ value).
  let h1 = 0x811c9dc5;
  for (let i = 0; i < data.length; i += 1) {
    h1 ^= data[i];
    h1 = (h1 * 0x01000193) >>> 0;
  }
  return `sha256_fallback_${h1.toString(16).padStart(8, '0')}`;
}

/** Returns true when the identity stores a modern sha256$ one-way hash. */
export function isModernIdentityHash(hash: string | undefined | null): boolean {
  return !!hash && hash.startsWith('sha256$');
}

/**
 * Build-time pepper for password hashing. Overridable via VITE_PASSWORD_PEPPER at
 * build time; the default constant is still defense-in-depth (keys password hashes
 * so a raw DB dump is not directly crackable). Deployed builds SHOULD set a unique
 * VITE_PASSWORD_PEPPER so the pepper is not shared across every deployment.
 */
const PASSWORD_PEPPER: string =
  (typeof runtimeConfig?.VITE_PASSWORD_PEPPER === 'string' && runtimeConfig.VITE_PASSWORD_PEPPER.trim()) ||
  (typeof (import.meta as any) !== 'undefined' &&
    typeof (import.meta as any).env?.VITE_PASSWORD_PEPPER === 'string' &&
    ((import.meta as any).env.VITE_PASSWORD_PEPPER as string).trim()) ||
  'recommend.ar.pepper.v1';

/**
 * One-way SHA-256 password hash (WebCrypto).
 * Domain-separated from identity hashes AND keyed with an app pepper.
 */
export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`recommend.ar:password:${PASSWORD_PEPPER}:${password}`);
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
    return `sha256pw$${hex}`;
  }
  // Fallback — in practice WebCrypto is always available in browsers
  let h1 = 0x811c9dc5;
  for (let i = 0; i < data.length; i += 1) {
    h1 ^= data[i];
    h1 = (h1 * 0x01000193) >>> 0;
  }
  return `sha256pw_fallback_${h1.toString(16).padStart(8, '0')}`;
}

/**
 * Cryptographically strong 6-digit OTP. Never uses Math.random().
 */
export function generateSecureOtp(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const RANGE = 900000;
    // Rejection sampling: 2^32 is not a multiple of 900000, so a plain
    // `arr[0] % RANGE` introduces a small bias (~0.1%). Reject values
    // that would cause non-uniformity.
    const LIMIT = 0x100000000 - (0x100000000 % RANGE);
    const arr = new Uint32Array(1);
    do { crypto.getRandomValues(arr); } while (arr[0] >= LIMIT);
    return String((arr[0] % RANGE) + 100000);
  }
  throw new Error('crypto.getRandomValues unavailable — cannot generate secure OTP');
}


// Text similarity helper (pg_trgm approximation)
export function calculateSimilarity(str1: string, str2: string): number {
  if (!str1 || !str2) return 0;
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  if (s1 === s2) return 1.0;
  if (s1.includes(s2) || s2.includes(s1)) return 0.85;

  const getTrigrams = (str: string) => {
    const padded = `  ${str} `;
    const trigrams = new Set<string>();
    for (let i = 0; i < padded.length - 2; i++) {
      trigrams.add(padded.slice(i, i + 3));
    }
    return trigrams;
  };

  const t1 = getTrigrams(s1);
  const t2 = getTrigrams(s2);
  let intersection = 0;
  t1.forEach((tri) => {
    if (t2.has(tri)) intersection++;
  });

  return (2.0 * intersection) / (t1.size + t2.size);
}

/**
 * Checks if a specific date is blocked for a professional based on:
 * 1. Specific single date ('date')
 * 2. Date range ('date_range')
 * 3. Day of week ('day_of_week')
 * 4. Whole month ('month')
 */
export function isDateBlockedForProfessional(
  personId: string,
  dateStr: string,
  blockedList: BlockedAvailability[] = []
): { isBlocked: boolean; reason?: string; type?: BlockedAvailabilityType; blockId?: string } {
  if (!dateStr || !personId) return { isBlocked: false };

  const blocks = (blockedList || []).filter((b) => b.person_id === personId);
  if (blocks.length === 0) return { isBlocked: false };

  // Parse YYYY-MM-DD
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return { isBlocked: false };
  const [year, month, day] = parts;

  // Safe noon local date to prevent DST/timezone drift
  const dateObj = new Date(year, month - 1, day, 12, 0, 0);
  const dayOfWeek = dateObj.getDay(); // 0=Domingo, 1=Lunes, ..., 6=Sábado

  for (const b of blocks) {
    // 1. Single Date
    if (b.type === 'date' && b.date === dateStr) {
      return {
        isBlocked: true,
        reason: b.reason || 'Fecha no disponible bloqueada por el profesional',
        type: 'date',
        blockId: b.id,
      };
    }

    // 2. Date Range
    if (b.type === 'date_range' && b.start_date && b.end_date) {
      if (dateStr >= b.start_date && dateStr <= b.end_date) {
        return {
          isBlocked: true,
          reason: b.reason || `Período no disponible (${b.start_date} al ${b.end_date})`,
          type: 'date_range',
          blockId: b.id,
        };
      }
    }

    // 3. Day of the Week
    if (b.type === 'day_of_week' && b.day_of_week !== undefined && b.day_of_week === dayOfWeek) {
      return {
        isBlocked: true,
        reason: b.reason || 'Día de la semana no disponible para reservas',
        type: 'day_of_week',
        blockId: b.id,
      };
    }

    // 4. Whole Month
    if (b.type === 'month' && b.month !== undefined && b.month === month) {
      if (!b.year || b.year === year) {
        return {
          isBlocked: true,
          reason: b.reason || 'Mes completo no disponible por receso o licencia',
          type: 'month',
          blockId: b.id,
        };
      }
    }
  }

  return { isBlocked: false };
}


export { clampEndorsementScores, recalculateRoleMetrics, getGlobalTrustScore };
export type { GlobalTrustResult };
