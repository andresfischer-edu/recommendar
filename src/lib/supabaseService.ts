import { supabase, isSupabaseConfigured } from './supabase';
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
  AppointmentRequest,
  QuoteRequest,
  UserConnection,
  EvaluationRequest,
  BlockedAvailability,
  PersonVerificationDoc,
  PlaceVerification,
  ProfileDispute,
  DisputeAuditLog,
  RefCountry,
  RefIdType,
  RefProvince,
  RefCity,
  RefBranch,
  RefProfession,
  RefSpecialty,
  AdminUser,
  PremiumRequest,
} from '../types';
import { AppState } from './storage';

export interface PersistResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function mergeEntitiesByKey<T>(
  existing: T[],
  incoming: T[],
  getKey: (item: T) => string
): T[] {
  if (!incoming || incoming.length === 0) return existing;
  const map = new Map<string, T>();
  for (const item of existing) map.set(getKey(item), item);
  for (const item of incoming) {
    const key = getKey(item);
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, ...item } : item);
  }
  return Array.from(map.values());
}

export function mergeEntitiesById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  return mergeEntitiesByKey(existing, incoming, (item) => item.id);
}

export function mergeAppStatePartial(prev: AppState, incoming: Partial<AppState>): AppState {
  return {
    ...prev,
    persons: incoming.persons ? mergeEntitiesById(prev.persons, incoming.persons) : prev.persons,
    places: incoming.places ? mergeEntitiesById(prev.places, incoming.places) : prev.places,
    roles: incoming.roles ? mergeEntitiesById(prev.roles, incoming.roles) : prev.roles,
    workSchedules: incoming.workSchedules
      ? mergeEntitiesById(prev.workSchedules, incoming.workSchedules)
      : prev.workSchedules,
    credentials: incoming.credentials
      ? mergeEntitiesById(prev.credentials, incoming.credentials)
      : prev.credentials,
    endorsements: incoming.endorsements
      ? mergeEntitiesById(prev.endorsements, incoming.endorsements)
      : prev.endorsements,
    roleMetrics: incoming.roleMetrics
      ? mergeEntitiesById(prev.roleMetrics, incoming.roleMetrics)
      : prev.roleMetrics,
    personIdentities: incoming.personIdentities
      ? mergeEntitiesByKey(prev.personIdentities, incoming.personIdentities, (i) => i.person_id)
      : prev.personIdentities,
    personEmails: incoming.personEmails
      ? mergeEntitiesById(prev.personEmails, incoming.personEmails)
      : prev.personEmails,
    appointments: incoming.appointments
      ? mergeEntitiesById(prev.appointments, incoming.appointments)
      : prev.appointments,
    quoteRequests: incoming.quoteRequests
      ? mergeEntitiesById(prev.quoteRequests, incoming.quoteRequests)
      : prev.quoteRequests,
    connections: incoming.connections
      ? mergeEntitiesById(prev.connections, incoming.connections)
      : prev.connections,
    evaluationRequests: incoming.evaluationRequests
      ? mergeEntitiesById(prev.evaluationRequests, incoming.evaluationRequests)
      : prev.evaluationRequests,
    blockedAvailabilities: incoming.blockedAvailabilities
      ? mergeEntitiesById(prev.blockedAvailabilities, incoming.blockedAvailabilities)
      : prev.blockedAvailabilities,
    personVerificationDocs: incoming.personVerificationDocs
      ? mergeEntitiesById(prev.personVerificationDocs, incoming.personVerificationDocs)
      : prev.personVerificationDocs,
    placeVerifications: incoming.placeVerifications
      ? mergeEntitiesById(prev.placeVerifications, incoming.placeVerifications)
      : prev.placeVerifications,
    profileDisputes: incoming.profileDisputes
      ? mergeEntitiesById(prev.profileDisputes, incoming.profileDisputes)
      : prev.profileDisputes,
    premiumRequests: incoming.premiumRequests
      ? mergeEntitiesById(prev.premiumRequests, incoming.premiumRequests)
      : prev.premiumRequests,
  };
}

const DIRECTORY_INITIAL_LIMIT = 60;
const PLACES_INITIAL_LIMIT = 100;
const CATALOG_CACHE_KEY = 'recommend_ar_catalogs_v1';
const CATALOG_CACHE_TTL_MS = 30 * 60 * 1000;

interface ReferenceCatalogsPayload {
  countries: RefCountry[];
  idTypes: RefIdType[];
  provinces: RefProvince[];
  cities: RefCity[];
  branches: RefBranch[];
  professions: RefProfession[];
  specialties: RefSpecialty[];
}

function readCachedCatalogs(): ReferenceCatalogsPayload | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; data?: ReferenceCatalogsPayload };
    if (!parsed?.savedAt || !parsed?.data) return null;
    if (Date.now() - parsed.savedAt > CATALOG_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCachedCatalogs(data: ReferenceCatalogsPayload): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data })
    );
  } catch {
    // sessionStorage unavailable or quota exceeded
  }
}

export async function loadReferenceCatalogs(): Promise<ReferenceCatalogsPayload | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const cached = readCachedCatalogs();
  if (cached) return cached;

  const [
    countriesRes,
    idTypesRes,
    provincesRes,
    citiesRes,
    branchesRes,
    professionsRes,
    specialtiesRes,
  ] = await Promise.all([
    supabase.from('ref_countries').select('*'),
    supabase.from('ref_id_types').select('*'),
    supabase.from('ref_provinces').select('*'),
    supabase.from('ref_cities').select('*'),
    supabase.from('ref_branches').select('*'),
    supabase.from('ref_professions').select('*'),
    supabase.from('ref_specialties').select('*'),
  ]);

  if (countriesRes.error && branchesRes.error) {
    console.warn('Supabase core taxonomies query failed:', countriesRes.error);
    return null;
  }

  const catalogs: ReferenceCatalogsPayload = {
    countries: (countriesRes.data as RefCountry[]) || [],
    idTypes: (idTypesRes.data as RefIdType[]) || [],
    provinces: (provincesRes.data as RefProvince[]) || [],
    cities: (citiesRes.data as RefCity[]) || [],
    branches: (branchesRes.data as RefBranch[]) || [],
    professions: (professionsRes.data as RefProfession[]) || [],
    specialties: (specialtiesRes.data as RefSpecialty[]) || [],
  };

  if (catalogs.countries.length > 0 || catalogs.professions.length > 0) {
    writeCachedCatalogs(catalogs);
  }

  return catalogs;
}

/**
 * Loads authenticated owner/user operational tables scoped by Supabase RLS.
 * Never executed for anonymous visitors on initial boot.
 */
export async function loadAuthenticatedUserDataFromSupabase(): Promise<Partial<AppState> | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const [
      ownPersonsRes,
      ownPlacesRes,
      identitiesRes,
      emailsRes,
      rolesRes,
      workSchedulesRes,
      credentialsRes,
      endorsementsRes,
      roleMetricsRes,
      appointmentsRes,
      quoteRequestsRes,
      connectionsRes,
      evaluationRequestsRes,
      blockedAvailabilitiesRes,
      personVerificationDocsRes,
      placeVerificationsRes,
      profileDisputesRes,
      premiumRequestsRes,
    ] = await Promise.all([
      supabase.from('persons').select('*'),
      supabase.from('places').select('*'),
      supabase.from('person_identities').select('*'),
      supabase.from('person_emails').select('*'),
      supabase.from('roles').select('*'),
      supabase.from('work_schedules').select('*'),
      supabase.from('credentials').select('*'),
      supabase.from('endorsements').select('*'),
      supabase.from('role_metrics').select('*'),
      supabase.from('appointment_requests').select('*'),
      supabase.from('quote_requests').select('*'),
      supabase.from('user_connections').select('*'),
      supabase.from('evaluation_requests').select('*'),
      supabase.from('blocked_availabilities').select('*'),
      supabase.from('person_verification_docs').select('*'),
      supabase.from('place_verifications').select('*'),
      supabase.from('profile_disputes').select('*'),
      supabase.from('premium_requests').select('*'),
    ]);

    return {
      persons: (ownPersonsRes.data as Person[]) || [],
      places: (ownPlacesRes.data as Place[]) || [],
      personIdentities: (identitiesRes.data as PersonIdentity[]) || [],
      personEmails: (emailsRes.data as PersonEmail[]) || [],
      roles: (rolesRes.data as Role[]) || [],
      workSchedules: (workSchedulesRes.data as WorkSchedule[]) || [],
      credentials: (credentialsRes.data as Credential[]) || [],
      endorsements: (endorsementsRes.data as Endorsement[]) || [],
      roleMetrics: (roleMetricsRes.data as RoleMetrics[]) || [],
      appointments: (appointmentsRes.data as AppointmentRequest[]) || [],
      quoteRequests: (quoteRequestsRes.data as QuoteRequest[]) || [],
      connections: (connectionsRes.data as UserConnection[]) || [],
      evaluationRequests: (evaluationRequestsRes.data as EvaluationRequest[]) || [],
      blockedAvailabilities: (blockedAvailabilitiesRes.data as BlockedAvailability[]) || [],
      personVerificationDocs: (personVerificationDocsRes.data as PersonVerificationDoc[]) || [],
      placeVerifications: (placeVerificationsRes.data as PlaceVerification[]) || [],
      profileDisputes: (profileDisputesRes.data as ProfileDispute[]) || [],
      premiumRequests: (premiumRequestsRes.data as PremiumRequest[]) || [],
    };
  } catch (err) {
    console.warn('Failed to load authenticated user data from Supabase:', err);
    return null;
  }
}

/**
 * Load bounded public bootstrap state from Supabase.
 * Avoids downloading private tables or unbounded `SELECT *` dumps on initial page load.
 */
export async function loadStateFromSupabase(): Promise<Partial<AppState> | null> {
  if (!isSupabaseConfigured() || !supabase) {
    return null;
  }

  try {
    const [catalogs, personsRes, placesRes] = await Promise.all([
      loadReferenceCatalogs(),
      supabase
        .from('public_persons')
        .select('*')
        .eq('is_public', true)
        .order('verification_level', { ascending: false })
        .order('updated_at', { ascending: false })
        .range(0, DIRECTORY_INITIAL_LIMIT - 1),
      supabase
        .from('public_places')
        .select('*')
        .range(0, PLACES_INITIAL_LIMIT - 1),
    ]);

    if (!catalogs) {
      return null;
    }

    const publicPersons = (personsRes.data as Person[]) || [];
    let publicPlaces = (placesRes.data as Place[]) || [];
    const personIds = publicPersons.map((p) => p.id).filter(Boolean);

    let publicRoles: Role[] = [];
    let publicRoleMetrics: RoleMetrics[] = [];

    if (personIds.length > 0) {
      const [rolesRes, roleMetricsRes] = await Promise.all([
        supabase.from('roles').select('*').in('person_id', personIds),
        supabase.from('role_metrics').select('*').in('person_id', personIds),
      ]);
      publicRoles = (rolesRes.data as Role[]) || [];
      publicRoleMetrics = (roleMetricsRes.data as RoleMetrics[]) || [];

      const loadedPlaceIds = new Set(publicPlaces.map((pl) => pl.id));
      const missingPlaceIds = Array.from(
        new Set(publicRoles.map((r) => r.place_id).filter((id) => id && !loadedPlaceIds.has(id)))
      );
      if (missingPlaceIds.length > 0) {
        const { data: extraPlaces } = await supabase
          .from('public_places')
          .select('*')
          .in('id', missingPlaceIds);
        if (extraPlaces && extraPlaces.length > 0) {
          publicPlaces = mergeEntitiesById(publicPlaces, extraPlaces as Place[]);
        }
      }
    }

    const state: Partial<AppState> = {
      ...catalogs,
      places: publicPlaces,
      persons: publicPersons,
      roles: publicRoles,
      roleMetrics: publicRoleMetrics,
    };

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      const authData = await loadAuthenticatedUserDataFromSupabase();
      if (authData) {
        return {
          ...state,
          ...authData,
          persons: mergeEntitiesById(state.persons || [], authData.persons || []),
          places: mergeEntitiesById(state.places || [], authData.places || []),
          roles: mergeEntitiesById(state.roles || [], authData.roles || []),
          roleMetrics: mergeEntitiesById(state.roleMetrics || [], authData.roleMetrics || []),
        };
      }
    }

    return state;
  } catch (err) {
    console.error('Failed to load initial state from Supabase:', err);
    return null;
  }
}

export async function hydratePersonBySlug(slug: string): Promise<Partial<AppState> | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const cleanSlug = slug.split('?')[0].trim();
  if (!cleanSlug) return null;

  try {
    const { data: personRow, error: personErr } = await supabase
      .from('public_persons')
      .select('*')
      .eq('slug', cleanSlug)
      .maybeSingle();

    if (personErr || !personRow) return null;
    const person = personRow as Person;

    const [rolesRes, credentialsRes, endorsementsRes, roleMetricsRes] = await Promise.all([
      supabase.from('roles').select('*').eq('person_id', person.id),
      supabase.from('credentials').select('*').eq('person_id', person.id),
      supabase.from('endorsements').select('*').eq('person_id', person.id),
      supabase.from('role_metrics').select('*').eq('person_id', person.id),
    ]);

    const roles = (rolesRes.data as Role[]) || [];
    const credentials = (credentialsRes.data as Credential[]) || [];
    const endorsements = (endorsementsRes.data as Endorsement[]) || [];
    const roleMetrics = (roleMetricsRes.data as RoleMetrics[]) || [];

    const roleIds = Array.from(new Set(roles.map((r) => r.id).filter(Boolean)));
    const placeIds = Array.from(new Set(roles.map((r) => r.place_id).filter(Boolean)));
    const voterIds = Array.from(
      new Set(
        endorsements
          .map((e) => e.voter_person_id)
          .filter((id) => Boolean(id) && id !== person.id)
      )
    );

    const [schedulesRes, placesRes, votersRes] = await Promise.all([
      roleIds.length > 0
        ? supabase.from('work_schedules').select('*').in('role_id', roleIds)
        : Promise.resolve({ data: [] }),
      placeIds.length > 0
        ? supabase.from('public_places').select('*').in('id', placeIds)
        : Promise.resolve({ data: [] }),
      voterIds.length > 0
        ? supabase.from('public_persons').select('*').in('id', voterIds)
        : Promise.resolve({ data: [] }),
    ]);

    return {
      persons: [person, ...((votersRes.data as Person[]) || [])],
      places: (placesRes.data as Place[]) || [],
      roles,
      workSchedules: (schedulesRes.data as WorkSchedule[]) || [],
      credentials,
      endorsements,
      roleMetrics,
    };
  } catch (err) {
    console.warn('hydratePersonBySlug error:', err);
    return null;
  }
}

export async function hydratePlaceBySlug(slug: string): Promise<Partial<AppState> | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  try {
    const { data: placeRow, error: placeErr } = await supabase
      .from('public_places')
      .select('*')
      .eq('slug', cleanSlug)
      .maybeSingle();

    if (placeErr || !placeRow) return null;
    const place = placeRow as Place;

    const { data: roleRows } = await supabase
      .from('roles')
      .select('*')
      .eq('place_id', place.id);

    const roles = (roleRows as Role[]) || [];
    const personIds = Array.from(new Set(roles.map((r) => r.person_id).filter(Boolean)));

    if (personIds.length === 0) {
      return {
        places: [place],
        persons: [],
        roles: [],
        roleMetrics: [],
      };
    }

    const [personsRes, metricsRes] = await Promise.all([
      supabase.from('public_persons').select('*').in('id', personIds),
      supabase.from('role_metrics').select('*').in('person_id', personIds),
    ]);

    return {
      places: [place],
      persons: (personsRes.data as Person[]) || [],
      roles,
      roleMetrics: (metricsRes.data as RoleMetrics[]) || [],
    };
  } catch (err) {
    console.warn('hydratePlaceBySlug error:', err);
    return null;
  }
}

function normalizeTextForCatalog(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export async function searchPublicDirectory(params: {
  query?: string;
  branchId?: string;
  cityId?: string;
  onlyLevel2?: boolean;
  offset?: number;
  limit?: number;
  professions?: RefProfession[];
  specialties?: RefSpecialty[];
}): Promise<{
  persons: Person[];
  places: Place[];
  roles: Role[];
  roleMetrics: RoleMetrics[];
  totalCount: number;
  hasMore: boolean;
} | null> {
  if (!isSupabaseConfigured() || !supabase) return null;

  const limit = Math.min(Math.max(params.limit ?? 24, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);

  try {
    let dbQuery = supabase
      .from('public_persons')
      .select('*', { count: 'exact' })
      .eq('profile_type', 'professional')
      .eq('is_public', true);

    if (params.onlyLevel2) {
      dbQuery = dbQuery.gte('verification_level', 2);
    }

    if (params.branchId && params.branchId !== 'all' && params.professions) {
      const branchProfIds = params.professions
        .filter((pr) => pr.branch_id === params.branchId)
        .map((pr) => pr.id);
      if (branchProfIds.length === 0) {
        return { persons: [], places: [], roles: [], roleMetrics: [], totalCount: 0, hasMore: false };
      }
      dbQuery = dbQuery.overlaps('declared_professions', branchProfIds);
    }

    if (params.cityId && params.cityId !== 'all') {
      const safeCity = params.cityId.trim();
      const { data: cityPlaces } = await supabase
        .from('public_places')
        .select('id')
        .eq('city_id', safeCity);
      const cityPlaceIds = ((cityPlaces || []) as Array<{ id: string }>).map((p) => p.id).filter(Boolean);
      let rolePersonIds: string[] = [];
      if (cityPlaceIds.length > 0) {
        const { data: cityRoles } = await supabase
          .from('roles')
          .select('person_id')
          .in('place_id', cityPlaceIds);
        rolePersonIds = Array.from(
          new Set(
            ((cityRoles || []) as Array<{ person_id: string }>)
              .map((r) => r.person_id)
              .filter((id) => /^[a-zA-Z0-9_-]+$/.test(id))
          )
        );
      }
      const cityClauses = [
        `work_address->>city_id.eq.${safeCity}`,
        `home_address->>city_id.eq.${safeCity}`,
      ];
      if (rolePersonIds.length > 0) {
        cityClauses.push(`id.in.(${rolePersonIds.join(',')})`);
      }
      dbQuery = dbQuery.or(cityClauses.join(','));
    }

    if (params.query && params.query.trim()) {
      const safeQ = params.query.trim().replace(/[,()"'\\]/g, ' ').replace(/\s+/g, ' ').trim();
      if (safeQ) {
        const tokens = normalizeTextForCatalog(safeQ)
          .split(/\s+/)
          .filter((t) => t.length >= 2);
        const orClauses = [
          `first_name.ilike.%${safeQ}%`,
          `last_name.ilike.%${safeQ}%`,
          `slug.ilike.%${safeQ}%`,
          `bio.ilike.%${safeQ}%`,
        ];

        if (params.professions && tokens.length > 0) {
          const matchingProfIds = params.professions
            .filter((pr) => {
              const hay = normalizeTextForCatalog(
                `${pr.name_es || ''} ${pr.name_en || ''} ${pr.name_pt || ''} ${pr.slug || ''}`
              );
              return tokens.some((tok) => hay.includes(tok));
            })
            .map((pr) => pr.id)
            .filter((id) => /^[a-zA-Z0-9_-]+$/.test(id));
          if (matchingProfIds.length > 0) {
            orClauses.push(`declared_professions.ov.{${matchingProfIds.join(',')}}`);
          }
        }

        if (params.specialties && tokens.length > 0) {
          const matchingSpecIds = params.specialties
            .filter((sp) => {
              const hay = normalizeTextForCatalog(`${sp.name_es || ''} ${sp.slug || ''}`);
              return tokens.some((tok) => hay.includes(tok));
            })
            .map((sp) => sp.id)
            .filter((id) => /^[a-zA-Z0-9_-]+$/.test(id));
          if (matchingSpecIds.length > 0) {
            orClauses.push(`declared_specialties.ov.{${matchingSpecIds.join(',')}}`);
          }
        }

        dbQuery = dbQuery.or(orClauses.join(','));
      }
    }

    const { data, count, error } = await dbQuery
      .order('verification_level', { ascending: false })
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.warn('searchPublicDirectory error:', error.message);
      return null;
    }

    const persons = (data as Person[]) || [];
    const totalCount = typeof count === 'number' ? count : offset + persons.length;
    const personIds = persons.map((p) => p.id).filter(Boolean);

    if (personIds.length === 0) {
      return {
        persons: [],
        places: [],
        roles: [],
        roleMetrics: [],
        totalCount,
        hasMore: false,
      };
    }

    const [rolesRes, metricsRes] = await Promise.all([
      supabase.from('roles').select('*').in('person_id', personIds),
      supabase.from('role_metrics').select('*').in('person_id', personIds),
    ]);

    const roles = (rolesRes.data as Role[]) || [];
    const roleMetrics = (metricsRes.data as RoleMetrics[]) || [];
    const placeIds = Array.from(new Set(roles.map((r) => r.place_id).filter(Boolean)));
    const placesRes =
      placeIds.length > 0
        ? await supabase.from('public_places').select('*').in('id', placeIds)
        : { data: [] };

    return {
      persons,
      places: (placesRes.data as Place[]) || [],
      roles,
      roleMetrics,
      totalCount,
      hasMore: offset + persons.length < totalCount,
    };
  } catch (err) {
    console.warn('searchPublicDirectory exception:', err);
    return null;
  }
}


// ---------------------------------------------------------------------------
// Persist helpers for each entity
// ---------------------------------------------------------------------------

/**
 * Columns that actually exist on the `persons` table. The in-memory `Person`
 * model also carries client-only fields (`cv_attachment`, `password_hash`, …)
 * that have no column; sending them makes PostgREST reject the WHOLE upsert
 * with PGRST204, silently losing every field (photo, phones, names).
 * Keep this list in sync with `supabase/schema.sql`.
 */
const PERSONS_COLUMNS = [
  'id',
  'first_name',
  'last_name',
  'avatar_url',
  'bio',
  'slug',
  'profile_type',
  'is_public',
  'plan',
  'plan_expires_at',
  'profile_status',
  'verification_level',
  'auth_user_id',
  'claimed_at',
  'phones',
  'home_address',
  'work_address',
  'social_links',
  'declared_professions',
  'declared_specialties',
  'cta_preference',
  'allow_appointments',
  'allow_quote_requests',
  'widget_layout',
  'origin',
  'identity_locked',
  'identity_verified_method',
  'identity_verified_at',
  'created_at',
  'updated_at',
] as const;

async function runPersistOp(
  label: string,
  op: () => PromiseLike<{ error: { message: string } | null }>
): Promise<PersistResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return { ok: true, skipped: true };
  }
  try {
    const { error } = await op();
    if (error) {
      console.error(`Supabase error ${label}:`, error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error(`Error in ${label}:`, err);
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function persistPerson(person: Person): Promise<PersistResult> {
  if (!isSupabaseConfigured() || !supabase) return { ok: true, skipped: true };
  try {
    // Build the payload from whitelisted DB columns only. This prevents a
    // client-only field (e.g. `cv_attachment`) from breaking the entire
    // upsert with a PGRST204 "column not found" error.
    const source = person as unknown as Record<string, unknown>;
    const payload: Record<string, unknown> = {};
    for (const column of PERSONS_COLUMNS) {
      if (column in source) {
        payload[column] = source[column];
      }
    }
    const { error } = await supabase.from('persons').upsert(payload);
    if (error) {
      console.error('Supabase error saving person:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error('Error in persistPerson:', err);
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

/**
 * Creates a REAL Supabase Auth identity for a freshly registered profile.
 * The app's RLS policies require `persons.auth_user_id = auth.uid()`, so
 * registrations MUST live behind an actual auth user to persist to the DB.
 * `extraMetadata` is merged into `options.data` so that first_name / last_name
 * survive even when email confirmation defers DB persistence to login time.
 */
export async function createAuthIdentity(
  email: string,
  password: string,
  personId: string,
  extraMetadata?: Record<string, string>
): Promise<{ uid: string | null; hasSession: boolean }> {
  if (!isSupabaseConfigured() || !supabase) {
    return { uid: null, hasSession: false };
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { recommend_person_id: personId, ...extraMetadata } },
    });
    if (error || !data?.user) {
      console.warn('[Persistence] signUp failed:', error?.message, '- keeping local-only profile.');
      return { uid: null, hasSession: false };
    }
    return { uid: data.user.id, hasSession: !!data.session };
  } catch (err) {
    console.warn('[Persistence] signUp threw:', err, '- keeping local-only profile.');
    return { uid: null, hasSession: false };
  }
}

// ---------------------------------------------------------------------------
// Supabase Auth password helpers (email-confirmation aware)
// ---------------------------------------------------------------------------

export interface SupabasePasswordLoginResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
  user?: { id: string; email: string; user_metadata?: Record<string, any> };
}

/**
 * Verifies credentials through Supabase Auth. Works from any device because
 * the password is stored and verified server-side by Supabase (bcrypt), not by
 * the client-side sha256pw hash.
 */
export async function signInWithSupabasePassword(
  email: string,
  password: string
): Promise<SupabasePasswordLoginResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Servicio no disponible.' };
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('email not confirmed') || (error as any).code === 'email_not_confirmed') {
        return {
          success: false,
          needsEmailConfirmation: true,
          error: 'Tu correo aún no fue confirmado. Revisa tu bandeja de entrada (y el spam) y hacé clic en el enlace de confirmación.',
        };
      }
      if (msg.includes('invalid login credentials') || msg.includes('invalid')) {
        return { success: false, error: 'Correo o contraseña inválidos.' };
      }
      return { success: false, error: 'No se pudo iniciar sesión. Intentá nuevamente.' };
    }
    const u = data?.user;
    if (!u) return { success: false, error: 'Correo o contraseña inválidos.' };
    return {
      success: true,
      user: { id: u.id, email: (u.email as string) || email, user_metadata: u.user_metadata || {} },
    };
  } catch {
    return { success: false, error: 'Servicio no disponible.' };
  }
}

/**
 * Re-sends the Supabase Auth email-confirmation link. Called when login fails
 * with `needsEmailConfirmation` and the user explicitly asks for the link.
 */
export async function resendSupabaseEmailConfirmation(
  email: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Servicio no disponible.' };
  }
  try {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) {
      return { success: false, error: 'No se pudo reenviar el enlace. Intentá nuevamente.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Servicio no disponible.' };
  }
}

/**
 * Reads the authenticated owner's person row + emails + identities from the
 * base DB tables. The public views return ALL rows (RLS COALESCE allows
 * seed profiles through), so we fetch the auth user first and pick the
 * matching person by `recommend_person_id` (metadata) or `auth_user_id`.
 */
export async function fetchOwnPersonWithSession(): Promise<{
  person: Person | null;
  emails: PersonEmail[];
  identities: PersonIdentity[];
} | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data: authData } = await supabase.auth.getUser();
    const authUser = authData?.user;
    if (!authUser) return null;
    const authUserId = authUser.id;
    const recommendedPersonId = (authUser.user_metadata as Record<string, unknown> | undefined)
      ?.recommend_person_id as string | undefined;
    const [{ data: allPersons, error: pe }, { data: ownEmails, error: ee }, { data: ownIdents, error: ie }] =
      await Promise.all([
        supabase.from('persons').select('*'),
        supabase.from('person_emails').select('*'),
        supabase.from('person_identities').select('*'),
      ]);
    if (pe || ee || ie) console.warn('[Owner read]', pe?.message, ee?.message, ie?.message);
    const persons = (allPersons || []) as Person[];
    let person: Person | undefined;
    if (recommendedPersonId) {
      person = persons.find((p) => p.id === recommendedPersonId);
    }
    if (!person) {
      person = persons.find((p) => p.auth_user_id === authUserId);
    }
    return {
      person: person || null,
      emails: (ownEmails as PersonEmail[]) || [],
      identities: (ownIdents as PersonIdentity[]) || [],
    };
  } catch {
    return null;
  }
}

export interface ServerRegisterParams {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  national_id_hash?: string;
  license_number_hash?: string;
  profession_id?: string;
  /**
   * When the professional registers with a custom profession (profession_id
   * 'custom'), the server persists it as a pending ref_professions row so the
   * admin can approve or merge it later. Sent together with branch_id.
   */
  custom_profession_name?: string;
  branch_id?: string;
  profile_type?: 'client' | 'professional';
  /**
   * When true, the server creates the auth identity as email-confirmed
   * (email_confirm: true). Only meaningful for the professional flow, where the
   * email was already proven via OTP before this call.
   */
  emailConfirm?: boolean;
}

export interface ServerRegisterResult {
  success: boolean;
  personId?: string;
  authUserId?: string;
  pendingEmailConfirmation?: boolean;
  /** `true`/`false` cuando la validación propia intentó enviar el correo; `null` si no aplica. */
  confirmationEmailSent?: boolean | null;
  error?: string;
}

/**
 * Registers an account through the app's own server (POST /api/auth/register).
 * The server uses the service-role key, so the profile rows are written to the
 * DB IMMEDIATELY even with "Confirm email" enabled (the client would have no
 * session yet to satisfy RLS). Returns `error === '__SERVER_UNREACHABLE__'`
 * when the server isn't running so callers can fall back to the client path.
 */
export async function registerViaServer(params: ServerRegisterParams): Promise<ServerRegisterResult> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, email_confirm: params.emailConfirm === true }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      const isUnreachable = json && json.__SERVER_UNREACHABLE__ === true;
      return { success: false, error: isUnreachable ? '__SERVER_UNREACHABLE__' : (json?.error || 'No se pudo crear la cuenta.') };
    }
    return json as ServerRegisterResult;
  } catch {
    return { success: false, error: '__SERVER_UNREACHABLE__' };
  }
}

/**
 * Re-sends the confirmation email through the app's OWN validation service
 * (POST /api/auth/resend-confirmation), which delivers via the provider-agnostic
 * mailer with failover. Returns `serverUnreachable`/`mailerDisabled` so callers
 * can fall back to Supabase's built-in resend when the own flow is unavailable.
 */
export async function resendOwnEmailConfirmation(
  email: string
): Promise<{ success: boolean; error?: string; serverUnreachable?: boolean; mailerDisabled?: boolean }> {
  try {
    const res = await fetch('/api/auth/resend-confirmation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const json = await res.json().catch(() => null);
    if (!json) return { success: false, serverUnreachable: true };
    if (json.error === '__MAILER_DISABLED__') return { success: false, mailerDisabled: true };
    if (!res.ok || json.success !== true) {
      return { success: false, error: json.error || 'No se pudo reenviar el enlace.' };
    }
    return { success: true };
  } catch {
    return { success: false, serverUnreachable: true };
  }
}

export function persistPlace(place: Place): Promise<PersistResult> {
  return runPersistOp('saving place', () => supabase!.from('places').upsert(place));
}

export function persistRole(role: Role): Promise<PersistResult> {
  return runPersistOp('saving role', () => supabase!.from('roles').upsert(role));
}

export function persistCredential(credential: Credential): Promise<PersistResult> {
  return runPersistOp('saving credential', () => supabase!.from('credentials').upsert(credential));
}

export function deleteCredential(credentialId: string): Promise<PersistResult> {
  return runPersistOp('deleting credential', () =>
    supabase!.from('credentials').delete().eq('id', credentialId)
  );
}

export function persistEndorsement(endorsement: Endorsement): Promise<PersistResult> {
  return runPersistOp('saving endorsement', () => supabase!.from('endorsements').upsert(endorsement));
}

export async function fetchRoleMetricsForPerson(personId: string, professionId: string): Promise<RoleMetrics | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('role_metrics')
      .select('*')
      .eq('person_id', personId)
      .eq('profession_id', professionId)
      .limit(1);
    if (error || !data || data.length === 0) return null;
    return data[0] as RoleMetrics;
  } catch {
    return null;
  }
}

async function getSupabaseAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

export async function submitEndorsementViaServer(payload: {
  person_id: string;
  profession_id: string;
  place_id?: string;
  role_id?: string;
  scores: Endorsement['scores'];
  is_public?: boolean;
  relationship_type?: string;
  organization_or_place?: string;
  role_at_time?: string;
  started_at?: string;
  ended_at?: string;
  would_work_again?: boolean;
  visibility?: Endorsement['visibility'];
  comments?: string;
}): Promise<{
  success: boolean;
  endorsement?: Endorsement;
  roleMetrics?: RoleMetrics;
  error?: string;
  serverUnreachable?: boolean;
}> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { success: false, serverUnreachable: true };
  }
  try {
    const res = await fetch('/api/endorsements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      if (json && json.__SERVER_UNREACHABLE__ === true) {
        return { success: false, serverUnreachable: true };
      }
      return { success: false, error: json?.error || 'No se pudo registrar la recomendación.' };
    }
    return {
      success: true,
      endorsement: json.endorsement as Endorsement,
      roleMetrics: json.roleMetrics as RoleMetrics,
    };
  } catch {
    return { success: false, serverUnreachable: true };
  }
}

export async function deleteAccountViaServer(personId: string): Promise<{
  success: boolean;
  error?: string;
  serverUnreachable?: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { success: false, serverUnreachable: true };
  }
  const token = await getSupabaseAccessToken();
  try {
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ personId }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      if (json && json.__SERVER_UNREACHABLE__ === true) {
        return { success: false, serverUnreachable: true };
      }
      return { success: false, error: json?.error || 'No se pudo eliminar la cuenta en el servidor.' };
    }
    return { success: true };
  } catch {
    return { success: false, serverUnreachable: true };
  }
}

export async function submitPrivacyDeletionViaServer(params: {
  requester_name: string;
  requester_email: string;
  profile_url_or_dni: string;
  reason?: string;
}): Promise<{
  success: boolean;
  ticketRef?: string;
  error?: string;
  serverUnreachable?: boolean;
}> {
  try {
    const res = await fetch('/api/privacy/deletion-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      if (json && json.__SERVER_UNREACHABLE__ === true) {
        return { success: false, serverUnreachable: true };
      }
      return { success: false, error: json?.error || 'No se pudo registrar la solicitud.' };
    }
    return { success: true, ticketRef: json.ticketRef };
  } catch {
    return { success: false, serverUnreachable: true };
  }
}

export function persistAppointment(appointment: AppointmentRequest): Promise<PersistResult> {
  return runPersistOp('saving appointment', () =>
    supabase!.from('appointment_requests').upsert(appointment)
  );
}

export function persistQuoteRequest(quote: QuoteRequest): Promise<PersistResult> {
  return runPersistOp('saving quote request', () =>
    supabase!.from('quote_requests').upsert(quote)
  );
}

export function persistUserConnection(connection: UserConnection): Promise<PersistResult> {
  return runPersistOp('saving user connection', () =>
    supabase!.from('user_connections').upsert(connection)
  );
}

export function deleteUserConnection(connectionId: string): Promise<PersistResult> {
  return runPersistOp('deleting user connection', () =>
    supabase!.from('user_connections').delete().eq('id', connectionId)
  );
}

export function persistEvaluationRequest(evalReq: EvaluationRequest): Promise<PersistResult> {
  return runPersistOp('saving evaluation request', () =>
    supabase!.from('evaluation_requests').upsert(evalReq)
  );
}

export function persistBlockedAvailability(blocked: BlockedAvailability): Promise<PersistResult> {
  return runPersistOp('saving blocked availability', () =>
    supabase!.from('blocked_availabilities').upsert(blocked)
  );
}

export function deleteBlockedAvailability(blockedId: string): Promise<PersistResult> {
  return runPersistOp('deleting blocked availability', () =>
    supabase!.from('blocked_availabilities').delete().eq('id', blockedId)
  );
}

export function persistVerificationDoc(doc: PersonVerificationDoc): Promise<PersistResult> {
  const { preview_url: _previewUrl, ...dbDoc } = doc;
  return runPersistOp('saving verification doc', () =>
    supabase!.from('person_verification_docs').upsert(dbDoc)
  );
}

/**
 * Resolves an in-memory blob: object URL into an embeddable data-URL so the
 * document survives persistence and can be inspected by the admin later.
 * Falls back to returning null if the URL can't be read.
 */
export async function blobUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

export function isStorageUri(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith('storage://');
}

export async function sourceToBlob(input: Blob | string): Promise<Blob | null> {
  if (input instanceof Blob) return input;
  if (typeof input === 'string' && (input.startsWith('data:') || input.startsWith('blob:'))) {
    try {
      const res = await fetch(input);
      if (!res.ok) return null;
      return await res.blob();
    } catch {
      return null;
    }
  }
  return null;
}

export async function uploadAvatarAsset(
  personId: string,
  blob: Blob,
  fallbackDataUrl: string
): Promise<string> {
  if (!isSupabaseConfigured() || !supabase) return fallbackDataUrl;
  const token = await getSupabaseAccessToken();
  try {
    const res = await fetch(
      `/api/storage/upload?kind=avatar&personId=${encodeURIComponent(personId)}&subType=avatar`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': blob.type || 'image/jpeg',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: blob,
      }
    );
    const json = await res.json().catch(() => null);
    if (res.ok && json?.url) return json.url as string;
  } catch {
    // try direct storage fallback if session exists
  }

  try {
    if (token) {
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      const objectPath = `${personId}/avatar_${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('avatars').upload(objectPath, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: true,
      });
      if (!error) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(objectPath);
        if (data?.publicUrl) return data.publicUrl;
      }
    }
  } catch {
    // ignore storage fallback failure
  }

  return fallbackDataUrl;
}

export async function uploadPrivateDocAsset(params: {
  personId: string;
  kind: 'verification_doc' | 'credential_doc' | 'dispute_doc';
  subType: string;
  source: Blob | string;
}): Promise<{ url: string; previewUrl?: string } | null> {
  const { personId, kind, subType, source } = params;
  if (typeof source === 'string') {
    if (source.startsWith('http://') || source.startsWith('https://')) {
      return { url: source, previewUrl: source };
    }
    if (source.startsWith('storage://')) {
      return { url: source };
    }
  }

  const blob = await sourceToBlob(source);
  if (isSupabaseConfigured() && supabase && blob) {
    const token = await getSupabaseAccessToken();
    try {
      const res = await fetch(
        `/api/storage/upload?kind=${encodeURIComponent(kind)}&personId=${encodeURIComponent(personId)}&subType=${encodeURIComponent(subType)}`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': blob.type || 'image/jpeg',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: blob,
        }
      );
      const json = await res.json().catch(() => null);
      if (res.ok && json?.url) {
        return {
          url: json.url as string,
          previewUrl: typeof json.previewUrl === 'string' ? json.previewUrl : undefined,
        };
      }
    } catch {
      // fall through to direct Supabase Storage fallback
    }

    try {
      if (token && kind !== 'dispute_doc') {
        const mime = blob.type || 'image/jpeg';
        const ext =
          mime === 'application/pdf'
            ? 'pdf'
            : mime === 'image/png'
            ? 'png'
            : mime === 'image/webp'
            ? 'webp'
            : 'jpg';
        const objectPath = `${personId}/${subType}_${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from('verification-docs').upload(objectPath, blob, {
          contentType: mime,
          upsert: true,
        });
        if (!error) {
          return { url: `storage://verification-docs/${objectPath}` };
        }
      }
    } catch {
      // ignore storage fallback failure
    }
  }

  if (typeof source === 'string') {
    if (source.startsWith('data:')) return { url: source, previewUrl: source };
    if (source.startsWith('blob:')) {
      const dataUrl = await blobUrlToDataUrl(source);
      return dataUrl ? { url: dataUrl, previewUrl: dataUrl } : { url: source, previewUrl: source };
    }
    return { url: source };
  }
  if (blob) {
    const dataUrl = await blobToDataUrl(blob);
    return dataUrl ? { url: dataUrl, previewUrl: dataUrl } : null;
  }
  return null;
}

export async function requestSignedStorageUrl(uri: string): Promise<string | null> {
  if (!isStorageUri(uri)) return uri || null;
  const token = await getSupabaseAccessToken();
  try {
    const res = await fetch('/api/storage/signed-url', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ uri }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.signedUrl) return json.signedUrl as string;
  } catch {
    // ignore and try direct Supabase Storage fallback
  }

  if (isSupabaseConfigured() && supabase && token) {
    const rest = uri.slice('storage://'.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx > 0) {
      const bucket = rest.slice(0, slashIdx);
      const objectPath = rest.slice(slashIdx + 1);
      const { data } = await supabase.storage.from(bucket).createSignedUrl(objectPath, 300);
      if (data?.signedUrl) return data.signedUrl;
    }
  }
  return null;
}

export function persistPlaceVerification(verif: PlaceVerification): Promise<PersistResult> {
  return runPersistOp('saving place verification', () =>
    supabase!.from('place_verifications').upsert(verif)
  );
}

export function persistProfileDispute(dispute: ProfileDispute): Promise<PersistResult> {
  const { documents_preview: _docsPreview, ...dbDispute } = dispute;
  return runPersistOp('saving profile dispute', () =>
    supabase!.from('profile_disputes').upsert(dbDispute)
  );
}

export function persistDisputeAuditLog(log: DisputeAuditLog): Promise<PersistResult> {
  return runPersistOp('saving dispute audit log', () =>
    supabase!.from('dispute_audit_logs').upsert(log)
  );
}

export async function deletePersonFromSupabase(personId: string): Promise<PersistResult> {
  if (!isSupabaseConfigured() || !supabase) return { ok: true, skipped: true };
  try {
    // Delete associated rows in cascade order
    await supabase.from('credentials').delete().eq('person_id', personId);
    await supabase.from('roles').delete().eq('person_id', personId);
    await supabase.from('person_identities').delete().eq('person_id', personId);
    await supabase.from('person_emails').delete().eq('person_id', personId);
    await supabase.from('person_verification_docs').delete().eq('person_id', personId);
    await supabase.from('user_connections').delete().eq('user_id', personId);
    await supabase.from('user_connections').delete().eq('person_id', personId);
    const { error } = await supabase.from('persons').delete().eq('id', personId);
    if (error) {
      console.error('Supabase error deleting person:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error('Error in deletePersonFromSupabase:', err);
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export function deleteRoleFromSupabase(roleId: string): Promise<PersistResult> {
  return runPersistOp('deleting role', () => supabase!.from('roles').delete().eq('id', roleId));
}

export function persistPersonIdentity(identity: PersonIdentity): Promise<PersistResult> {
  return runPersistOp('saving identity', () =>
    supabase!.from('person_identities').upsert(identity)
  );
}

export async function persistPersonEmail(email: PersonEmail): Promise<PersistResult> {
  if (!isSupabaseConfigured() || !supabase) return { ok: true, skipped: true };
  try {
    // Idempotente: si ya existe una fila para (person_id, email) se actualiza en
    // lugar de insertar una nueva. Antes cada sync/login generaba un id nuevo y
    // el upsert duplicaba la fila (154+ em_<Date.now()> idénticas en producción).
    const { data: existing } = await supabase
      .from('person_emails')
      .select('id')
      .eq('person_id', email.person_id)
      .ilike('email', email.email)
      .limit(1);
    const existingEmail = existing && existing[0];
    if (existingEmail) {
      const { error } = await supabase
        .from('person_emails')
        .update({ is_primary: email.is_primary, is_public: email.is_public })
        .eq('id', existingEmail.id);
      if (error) {
        console.error('Supabase error updating email:', error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    }
    const { error } = await supabase.from('person_emails').insert(email);
    if (error) {
      console.error('Supabase error saving email:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error('Error in persistPersonEmail:', err);
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export function persistPremiumRequest(premReq: PremiumRequest): Promise<PersistResult> {
  return runPersistOp('saving premium request', () =>
    supabase!.from('premium_requests').upsert(premReq)
  );
}

