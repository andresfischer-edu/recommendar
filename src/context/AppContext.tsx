/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef, ReactNode } from 'react';
import {
  AppState,
  getInitialState,
  saveState,
  recalculateRoleMetrics,
  normalizeNationalId,
  hashIdentity,
  hashIdentitySha256,
  isModernIdentityHash,
  generateSecureOtp,
  hashPassword,
  secureId,
  saveRegisteredIdentity,
  getRegisteredIdentities,
  savePendingEmailConfirmation,
  getPendingEmailConfirmation,
  clearPendingEmailConfirmation,
  removeRegisteredIdentity,
  calculateSimilarity,
  GlobalTrustResult,
} from '../lib/storage';
import {
  Person,
  Place,
  GooglePlaceSyncData,
  Role,
  Credential,
  Endorsement,
  RoleMetrics,
  PersonVerificationDoc,
  VerificationDocStatus,
  PlaceVerification,
  RefBranch,
  RefProfession,
  RefSpecialty,
  RefCity,
  EndorsementScores,
  PhoneEntry,
  AddressEntry,
  Plan,
  PersonIdentity,
  PersonEmail,
  AppointmentRequest,
  ProfileWidgetConfig,
  ProfileDispute,
  DisputeAuditLog,
  DisputeDocuments,
  VerificationSource,
  RelationshipType,
  EndorsementVisibility,
  EvaluationRequest,
  BlockedAvailability,
  BlockedAvailabilityType,
  QuoteRequest,
  QuoteProforma,
  PremiumRequest,
  PrivacyDeletionRequest,
  UserConnection,
} from '../types';
import {
  loadStateFromSupabase,
  loadAuthenticatedUserDataFromSupabase,
  hydratePersonBySlug,
  hydratePlaceBySlug,
  searchPublicDirectory,
  mergeAppStatePartial,
  persistPerson,
  deletePersonFromSupabase,
  deleteAccountViaServer,
  persistPlace,
  persistEndorsement,
  fetchRoleMetricsForPerson,
  submitEndorsementViaServer,
  persistVerificationDoc,
  persistPlaceVerification,
  persistProfileDispute,
  persistDisputeAuditLog,
  persistPersonIdentity,
  persistPersonEmail,
  createAuthIdentity,
  signInWithSupabasePassword,
  resendSupabaseEmailConfirmation,
  resendOwnEmailConfirmation,
  fetchOwnPersonWithSession,
  registerViaServer,
  uploadPrivateDocAsset,
} from '../lib/supabaseService';
import { createEntitySelectors, mergeAdminSnapshotRows } from './domains/selectorsDomain';
import { createAppointmentsAndQuotesActions } from './domains/appointmentsQuotesDomain';
import { createPlacesCredentialsConnectionsActions } from './domains/placesCredentialsConnectionsDomain';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { signInWithGoogle, signInWithLinkedIn, signOutOAuth } from '../lib/authService';
import {
  adminLogin,
  checkAdminSession,
  adminLogout,
  runAdminAction,
  adminListVerifications,
  adminListPlaceVerifications,
  adminListPremiumRequests,
  adminListDisputes,
  adminListDeletionRequests,
  ADMIN_DEFAULT_EMAIL,
} from '../lib/adminAuth';


/**
 * Builds a Person (+ primary email) from a CONFIRMED Supabase Auth user.
 * Used when email confirmation deferred the DB writes at registration: the
 * profile row is materialized now (a session exists, so RLS accepts it) using
 * the metadata stamped on the auth user at signup.
 */
const materializingProfileIds = new Set<string>();
async function materializeConfirmedAuthProfile(
  authUser: { id?: string; email?: string; user_metadata?: Record<string, unknown> } | null,
  email: string
): Promise<{ person: Person; personEmail: PersonEmail } | null> {
  try {
    const meta = (authUser?.user_metadata || {}) as Record<string, any>;
    const firstName = String(meta.first_name || meta.given_name || email.split('@')[0] || 'Usuario');
    const lastName = String(meta.last_name || meta.family_name || '');
    const authUserId = authUser?.id || '';
    const personId = String(meta.recommend_person_id || `p_user_${Date.now()}`);
    const slug =
      `${firstName}-${lastName}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-') || 'usuario';
    const nowIso = new Date().toISOString();
    const person: Person = {
      id: personId,
      first_name: firstName,
      last_name: lastName,
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face',
      bio: 'Usuario registrado de la comunidad Recommend.ar.',
      slug: `${slug}-${secureId('u_')}`,
      profile_type: String(meta.profile_type || 'client') === 'professional' ? 'professional' : 'client',
      is_public: true,
      plan: 'free',
      plan_expires_at: null,
      profile_status: 'registered',
      // Email confirmation is NOT identity verification: the basic level (1) is
      // granted. Level 2 (identity verified) is only granted after the DNI is
      // uploaded and validated (OCR auto-verify or admin approval) on the Pro plan.
      verification_level: 1,
      auth_user_id: authUserId,
      claimed_at: null,
      phones: [],
      declared_professions: [],
      declared_specialties: [],
      cta_preference: 'whatsapp',
      created_at: nowIso,
      updated_at: nowIso,
    };
    const personEmail: PersonEmail = {
      id: `em_${Date.now()}`,
      person_id: personId,
      email: email.trim().toLowerCase(),
      is_primary: true,
      is_public: false,
      created_at: nowIso,
    };
    return { person, personEmail };
  } catch {
    return null;
  }
}

export interface AuthModalState {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
}

interface AppContextType {
  state: AppState;
  isHydrating: boolean;
  ensurePersonHydrated: (slug: string) => Promise<boolean>;
  ensurePlaceHydrated: (slug: string) => Promise<boolean>;
  searchRemoteDirectory: (params: {
    query?: string;
    branchId?: string;
    cityId?: string;
    onlyLevel2?: boolean;
    offset?: number;
    limit?: number;
  }) => Promise<{ totalCount: number; hasMore: boolean } | null>;
  currentUser: AppState['currentUser'];
  currentPerson: Person | undefined;
  isAdmin: boolean;
  setCurrentUser: (userId: string) => void;
  resetAllData: () => void;

  // Global Auth Modal (Strictly Single Instance to Prevent Overlaps)
  authModal: AuthModalState;
  openAuthModal: (config?: { title?: string; subtitle?: string; onSuccess?: () => void } | string, subtitle?: string) => void;
  closeAuthModal: () => void;

  // User Authentication & Session
  loginUser: (query: string, password?: string) => Promise<{ success: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  logoutUser: () => void;
  resendEmailConfirmation: (email: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string; url?: string }>;
  loginWithLinkedIn: () => Promise<{ success: boolean; error?: string; url?: string }>;

  // Endorsements (Fase 1)
  submitEndorsement: (data: {
    person_id: string;
    profession_id: string;
    place_id?: string;
    role_id?: string;
    scores: EndorsementScores;
    is_public?: boolean;
    verification_source?: VerificationSource;
    appointment_id?: string;
    evaluation_request_id?: string;
    relationship_type?: RelationshipType | string;
    organization_or_place?: string;
    role_at_time?: string;
    started_at?: string;
    ended_at?: string;
    would_work_again?: boolean;
    visibility?: EndorsementVisibility;
    comments?: string;
  }) => Promise<{ success: boolean; error?: string }>;

  hasAlreadyEndorsed: (voterPersonId: string, personId: string, professionId: string) => boolean;

  // Evaluation Requests (Camino B)
  evaluationRequests: EvaluationRequest[];
  createEvaluationRequest: (data: {
    requester_id: string;
    invited_evaluator_id: string;
    invited_email?: string;
    invited_name?: string;
    relationship_type?: RelationshipType | string;
    organization_or_place?: string;
    role_at_time?: string;
    message?: string;
  }) => { success: boolean; error?: string; requestId?: string };
  confirmEvaluationRequest: (id: string) => { success: boolean; error?: string };
  declineEvaluationRequest: (id: string) => { success: boolean; error?: string };
  getEvaluationEligibility: (voterPersonId: string, professionalPersonId: string) => {
    hasApprovedAppointment: boolean;
    appointment?: AppointmentRequest;
    hasConfirmedRequest: boolean;
    evaluationRequest?: EvaluationRequest;
    hasPendingRequest: boolean;
    pendingRequest?: EvaluationRequest;
    recommendedVerificationSource: VerificationSource;
  };

  // Appointments & Scheduling
  createAppointmentRequest: (data: {
    professional_person_id: string;
    role_id?: string;
    place_id: string;
    place_name: string;
    profession_id: string;
    date: string;
    time: string;
    notes?: string;
  }) => { success: boolean; error?: string; appointmentId?: string };
  approveAppointment: (id: string, responseNote?: string) => { success: boolean; error?: string };
  rejectAppointment: (id: string, responseNote?: string) => { success: boolean; error?: string };
  rescheduleAppointment: (id: string, proposedDate: string, proposedTime: string, responseNote?: string, proposedPlaceId?: string) => { success: boolean; error?: string };
  cancelAppointment: (id: string, cancelReason?: string) => { success: boolean; error?: string };
  hasActiveAppointmentWithProfessional: (requesterPersonId: string, professionalPersonId: string) => { hasActive: boolean; appointment?: AppointmentRequest };
  getAppointmentsForProfessional: (professionalPersonId: string) => AppointmentRequest[];
  getAppointmentsForRequester: (requesterPersonId: string) => AppointmentRequest[];

  // Blocked Availabilities (Fechas, días de semana y meses no disponibles)
  blockedAvailabilities: BlockedAvailability[];
  addBlockedAvailability: (data: Omit<BlockedAvailability, 'id' | 'created_at'>) => { success: boolean; error?: string; blockId?: string };
  removeBlockedAvailability: (id: string) => { success: boolean; error?: string };
  checkDateAvailability: (personId: string, dateStr: string) => { isBlocked: boolean; reason?: string; type?: BlockedAvailabilityType; blockId?: string };

  // Quote Requests & Proformas (Presupuestos y Cotizaciones)
  quoteRequests: QuoteRequest[];
  createQuoteRequest: (data: {
    professional_person_id: string;
    title: string;
    description: string;
    urgency?: 'low' | 'normal' | 'high' | 'urgent';
    preferred_deadline?: string;
    estimated_budget_range?: string;
    requester_phone?: string;
  }) => { success: boolean; error?: string; quoteRequestId?: string };
  answerQuoteRequestWithProforma: (
    quoteRequestId: string,
    proformaData: Omit<QuoteProforma, 'id' | 'quote_request_id' | 'created_at'>
  ) => { success: boolean; error?: string };
  rejectQuoteRequest: (quoteRequestId: string, rejectionReason?: string) => { success: boolean; error?: string };
  acceptQuoteProforma: (quoteRequestId: string) => { success: boolean; error?: string };
  updateQuoteRequestsEnabled: (personId: string, enabled: boolean) => void;
  getQuoteRequestsForProfessional: (professionalPersonId: string) => QuoteRequest[];
  getQuoteRequestsForRequester: (requesterPersonId: string) => QuoteRequest[];

  // User / Client Registration (for recommending)
  registerUser: (data: {
    first_name: string;
    last_name: string;
    email: string;
    national_id?: string;
    password?: string;
  }) => Promise<{ success: boolean; error?: string; personId?: string; pendingEmailConfirmation?: boolean; confirmationEmailSent?: boolean | null }>;

  // Claim Profile (Camino A)
  verifyClaimIdentity: (slug: string, nationalId: string, licenseNumber?: string) => Promise<{
    success: boolean;
    error?: string;
    attemptsLeft?: number;
    maskedPhone?: string;
    verificationCode?: string;
    expiresAt?: number;
    simulatedOtp?: string;
    requiresDispute?: boolean;
    deliveredByEmail?: boolean;
    email?: string;
  }>;
  verifyClaimOtp: (slug: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  resendClaimOtp: (slug: string) => Promise<{ success: boolean; error?: string; verificationCode?: string; maskedPhone?: string; deliveredByEmail?: boolean }>;
  completeClaimWithEmail: (slug: string, email: string) => { success: boolean; error?: string };

  // Profile Disputes & Identity Lock (Camino B Disputas)
  profileDisputes: ProfileDispute[];
  disputeAuditLogs: DisputeAuditLog[];
  getDisputeEligibility: (personIdOrSlug: string) => {
    eligibleForDirectClaim: boolean;
    requiresDispute: boolean;
    message: string;
    person?: Person;
  };
  getPendingDisputeForClaimant: (personId: string, claimantAuthUserId?: string) => ProfileDispute | undefined;
  submitProfileDispute: (data: {
    target_person_id: string;
    claimant_first_name: string;
    claimant_last_name: string;
    claimant_email: string;
    claimant_phone: string;
    claimant_dni: string;
    documents: DisputeDocuments;
    explanation: string;
    extraction_warnings?: string[];
  }) => Promise<{ success: boolean; error?: string; disputeId?: string }>;
  resolveProfileDispute: (
    disputeId: string,
    decision: 'approve' | 'reject',
    adminNotes?: string
  ) => { success: boolean; error?: string };

  // Register New Professional (Camino B)
  registerNewProfessional: (data: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    branch_id: string;
    profession_id: string;
    custom_profession_name?: string;
    national_id?: string;
    license_number?: string;
    is_public?: boolean;
  }) => Promise<{ success: boolean; error?: string; slug?: string; pendingEmailConfirmation?: boolean }>;

  // Profile Management
  isAuthorizedForPerson: (personId?: string) => boolean;
  updateBasicInfo: (personId: string, data: { first_name: string; last_name: string; bio: string; avatar_url?: string; cta_preference?: any; allow_appointments?: boolean; is_public?: boolean; cv_attachment?: Person['cv_attachment']; profile_type?: 'professional' | 'client' }) => void;
  updateProfileVisibility: (personId: string, isPublic: boolean) => void;
  submitIdentityVerification: (personId: string, data: { national_id: string; id_front_url?: string; id_back_url?: string; auto_verified?: boolean; front_metadata?: Record<string, any> | null; back_metadata?: Record<string, any> | null }) => Promise<{ success: boolean; message: string; auto_verified?: boolean; status?: 'approved' | 'pending' }>;
  deleteAccountAndProfile: (personId: string) => Promise<{ success: boolean; error?: string }>;
  updateAppointmentsEnabled: (personId: string, enabled: boolean) => void;
  updateIdentityFields: (personId: string, data: { tax_id?: string; tax_id_is_public?: boolean; license_number_is_public?: boolean; birthday?: string }) => void;
  updatePhones: (personId: string, phones: PhoneEntry[]) => void;
  updateAddresses: (personId: string, homeAddress?: AddressEntry, workAddress?: AddressEntry) => void;
  updateSocialLinks: (personId: string, socialLinks: any) => void;
  updateProfileWidgets: (personId: string, widgets: ProfileWidgetConfig[]) => void;
  resetProfileWidgets: (personId: string) => void;

  // Roles & Places
  createPlaceAndRole: (data: {
    place_name: string;
    place_type: string;
    city_id: string;
    street: string;
    phone: string;
    website?: string;
    profession_id: string;
    charge_type: any;
    custom_title?: string;
    slot_duration_minutes: number;
    timezone: string;
    payment_methods: any[];
    health_coverages: string[];
    specialties: string[];
  }) => { success: boolean; roleId?: string };

  createRoleForExistingPlace: (data: {
    place_id: string;
    profession_id: string;
    charge_type: any;
    custom_title?: string;
    slot_duration_minutes: number;
    timezone: string;
    payment_methods: any[];
    health_coverages: string[];
    specialties: string[];
  }) => { success: boolean; roleId?: string };

  // Google Places Integration
  searchGooglePlaces: (query: string) => Promise<{
    success: boolean;
    places?: Array<{
      place_id: string;
      name: string;
      address: string;
      rating?: number;
      user_ratings_total?: number;
      google_maps_uri?: string;
      business_status?: string;
    }>;
    error?: string;
  }>;
  syncGooglePlace: (placeId: string, googlePlaceId: string) => Promise<{
    success: boolean;
    data?: GooglePlaceSyncData;
    error?: string;
  }>;
  unlinkGooglePlace: (placeId: string) => void;
  isPlaceOwner: (place: Place, personId?: string) => boolean;
  canManagePlaceGoogleSync: (place: Place) => boolean;
  updatePlace: (placeId: string, updates: Partial<Place>) => { success: boolean; error?: string };
  claimPlace: (
    placeId: string,
    claimData?: {
      claimant_name?: string;
      claimant_email?: string;
      claimant_phone?: string;
      claimant_dni_cuit?: string;
      claimant_role_title?: string;
      document_proof_type?: string;
      notes?: string;
    }
  ) => { success: boolean; error?: string };
  upgradeCurrentUserToPro: () => void;

  // Premium Requests (Solicitud de upgrade a plan Premium)
  premiumRequests: PremiumRequest[];
  requestPremium: (notes?: string) => { success: boolean; error?: string };
  approvePremiumRequest: (id: string) => { success: boolean; error?: string };
  rejectPremiumRequest: (id: string) => { success: boolean; error?: string };

  deactivateRole: (roleId: string) => void;

  // Schedules
  addWorkSchedule: (data: { role_id: string; day_of_week: number; start_time: string; end_time: string }) => { success: boolean; warning?: string; error?: string };
  deleteWorkSchedule: (scheduleId: string) => void;

  // Credentials
  addCredential: (data: Omit<Credential, 'id' | 'created_at'> & { auto_verified?: boolean }) => void;
  updateCredential: (id: string, data: Partial<Credential>) => void;
  attachCredentialDocument: (
    id: string,
    changes: { file_url?: string; title?: string; institution?: string; extracted_metadata?: Record<string, any> | null }
  ) => void;
  deleteCredential: (id: string) => void;
  reorderCredentials: (orderedIds: string[]) => void;

  // Connections / Following
  toggleFollowPerson: (personId: string, category?: string) => { isFollowing: boolean; message: string };
  isFollowingPerson: (personId: string) => boolean;
  getFollowedConnections: (userId?: string) => { connection: UserConnection; person: Person; metrics?: RoleMetrics }[];
  unfollowPerson: (personId: string) => void;
  updateConnectionNotes: (connectionId: string, notes: string, category?: string) => void;

  // Admin Actions
  reviewVerificationDoc: (docId: string, decision: 'approved' | 'rejected', reason?: string) => void;
  approvePersonDoc: (docId: string) => void;
  rejectPersonDoc: (docId: string, reason?: string) => void;
  confirmVerificationLevel2: (personId: string) => { success: boolean; error?: string };
  refreshAdminVerifications: () => Promise<void>;
  reviewPlaceVerification: (verifId: string, decision: 'approved' | 'rejected', scoreAwarded: number) => void;
  approvePlaceVerification: (verifId: string, scoreAwarded?: number) => void;
  submitPlaceVerification: (placeId: string) => { success: boolean; error?: string };
  refreshAdminPlaceVerifications: () => Promise<void>;
  approveProfession: (professionId: string) => void;
  mergeProfession: (pendingId: string, targetId: string) => void;
  grantPlanManual: (personId: string, newPlan: Plan, expiresAt: string | null) => void;
  updatePersonPlan: (personId: string, newPlan: Plan) => void;
  unblockClaim: (personId: string) => void;
  privacyDeletionRequests: PrivacyDeletionRequest[];
  refreshAdminPremiumRequests: () => Promise<void>;
  refreshAdminDisputes: () => Promise<void>;
  refreshAdminDeletionRequests: () => Promise<void>;
  resolvePrivacyDeletionRequest: (
    requestId: string,
    decision: 'approve' | 'reject',
    adminNotes?: string
  ) => Promise<{ success: boolean; error?: string }>;

  // Helpers
  getPersonBySlug: (slug: string) => Person | undefined;
  getPlaceBySlug: (slug: string) => Place | undefined;
  getRolesByPerson: (personId: string) => (Role & { place: Place; profession: RefProfession })[];
  getCredentialsByPerson: (personId: string) => Credential[];
  getMetricsForPerson: (personId: string, professionId?: string) => RoleMetrics | undefined;
  getPersonGlobalTrust: (personId: string) => GlobalTrustResult;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(getInitialState);

  // Mirrors the latest committed state so that multiple persistence helpers
  // invoked inside the same event handler compose instead of clobbering each
  // other (React batches the setState calls; without this ref the second call
  // would rebuild the row from the stale render-time snapshot).
  const stateRef = useRef<AppState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Global Auth Modal State (Ensures strictly single dialog throughout the app)
  const [authModal, setAuthModal] = useState<AuthModalState>({
    isOpen: false,
    title: undefined,
    subtitle: undefined,
    onSuccess: undefined,
  });

  const openAuthModal = useCallback(
    (config?: { title?: string; subtitle?: string; onSuccess?: () => void } | string, subtitle?: string) => {
      if (typeof config === 'string') {
        setAuthModal({
          isOpen: true,
          title: config,
          subtitle: subtitle,
          onSuccess: undefined,
        });
      } else {
        setAuthModal({
          isOpen: true,
          title: config?.title,
          subtitle: config?.subtitle,
          onSuccess: config?.onSuccess,
        });
      }
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModal((prev) => ({
      ...prev,
      isOpen: false,
    }));
  }, []);

  // Real dynamic security challenges for claim verification
  const [activeChallenges, setActiveChallenges] = useState<Record<string, {
    code: string;
    expiresAt: number;
    attemptsLeft: number;
    maskedPhone: string;
    kind?: 'local' | 'email';
    email?: string;
  }>>({});

  const hydratingPersonsRef = useRef<Map<string, Promise<boolean>>>(new Map());
  const hydratingPlacesRef = useRef<Map<string, Promise<boolean>>>(new Map());

  const applyPartialStateMerge = useCallback((incoming: Partial<AppState>) => {
    setState((prev) => mergeAppStatePartial(prev, incoming));
  }, []);

  const ensurePersonHydrated = useCallback(
    async (slug: string): Promise<boolean> => {
      const cleanSlug = slug.split('?')[0].trim();
      if (!cleanSlug || !isSupabaseConfigured()) {
        return Boolean(cleanSlug && stateRef.current.persons.some((p) => p.slug === cleanSlug));
      }
      const inFlight = hydratingPersonsRef.current.get(cleanSlug);
      if (inFlight) return inFlight;

      const promise = (async () => {
        try {
          const loaded = await hydratePersonBySlug(cleanSlug);
          if (!loaded || !loaded.persons || loaded.persons.length === 0) {
            return stateRef.current.persons.some((p) => p.slug === cleanSlug);
          }
          applyPartialStateMerge(loaded);
          return true;
        } finally {
          hydratingPersonsRef.current.delete(cleanSlug);
        }
      })();
      hydratingPersonsRef.current.set(cleanSlug, promise);
      return promise;
    },
    [applyPartialStateMerge]
  );

  const ensurePlaceHydrated = useCallback(
    async (slug: string): Promise<boolean> => {
      const cleanSlug = slug.trim();
      if (!cleanSlug || !isSupabaseConfigured()) {
        return Boolean(cleanSlug && stateRef.current.places.some((pl) => pl.slug === cleanSlug));
      }
      const inFlight = hydratingPlacesRef.current.get(cleanSlug);
      if (inFlight) return inFlight;

      const promise = (async () => {
        try {
          const loaded = await hydratePlaceBySlug(cleanSlug);
          if (!loaded || !loaded.places || loaded.places.length === 0) {
            return stateRef.current.places.some((pl) => pl.slug === cleanSlug);
          }
          applyPartialStateMerge(loaded);
          return true;
        } finally {
          hydratingPlacesRef.current.delete(cleanSlug);
        }
      })();
      hydratingPlacesRef.current.set(cleanSlug, promise);
      return promise;
    },
    [applyPartialStateMerge]
  );

  const searchRemoteDirectory = useCallback(
    async (params: {
      query?: string;
      branchId?: string;
      cityId?: string;
      onlyLevel2?: boolean;
      offset?: number;
      limit?: number;
    }): Promise<{ totalCount: number; hasMore: boolean } | null> => {
      if (!isSupabaseConfigured()) return null;
      const current = stateRef.current;
      const result = await searchPublicDirectory({
        ...params,
        professions: current.professions,
        specialties: current.specialties,
      });
      if (!result) return null;
      if (result.persons.length > 0 || result.places.length > 0) {
        applyPartialStateMerge({
          persons: result.persons,
          places: result.places,
          roles: result.roles,
          roleMetrics: result.roleMetrics,
        });
      }
      return { totalCount: result.totalCount, hasMore: result.hasMore };
    },
    [applyPartialStateMerge]
  );

  // Hydrate from Supabase Cloud Database on load
  const [isHydrating, setIsHydrating] = useState<boolean>(() => isSupabaseConfigured());
  useEffect(() => {
    let isMounted = true;
    loadStateFromSupabase()
      .then((supabaseState) => {
        if (isMounted && supabaseState) {
          setState((prev) => {
            const keepCatalog = <T,>(incoming: T[] | undefined, fallback: T[]): T[] =>
              incoming && incoming.length > 0 ? incoming : fallback;

            return {
              ...prev,
              countries: keepCatalog(supabaseState.countries, prev.countries),
              idTypes: keepCatalog(supabaseState.idTypes, prev.idTypes),
              provinces: keepCatalog(supabaseState.provinces, prev.provinces),
              cities: keepCatalog(supabaseState.cities, prev.cities),
              branches: keepCatalog(supabaseState.branches, prev.branches),
              professions: keepCatalog(supabaseState.professions, prev.professions),
              specialties: keepCatalog(supabaseState.specialties, prev.specialties),
              places: supabaseState.places ?? prev.places,
              persons: supabaseState.persons ?? prev.persons,
              roles: supabaseState.roles ?? prev.roles,
              credentials: supabaseState.credentials ?? prev.credentials,
              endorsements: supabaseState.endorsements ?? prev.endorsements,
              roleMetrics: supabaseState.roleMetrics ?? prev.roleMetrics,
              appointments: supabaseState.appointments ?? prev.appointments,
              profileDisputes: supabaseState.profileDisputes ?? prev.profileDisputes,
              personIdentities: supabaseState.personIdentities ?? prev.personIdentities,
              personEmails: supabaseState.personEmails ?? prev.personEmails,
              workSchedules: supabaseState.workSchedules ?? prev.workSchedules,
              connections: supabaseState.connections ?? prev.connections,
              evaluationRequests: supabaseState.evaluationRequests ?? prev.evaluationRequests,
              quoteRequests: supabaseState.quoteRequests ?? prev.quoteRequests,
              blockedAvailabilities: supabaseState.blockedAvailabilities ?? prev.blockedAvailabilities,
              personVerificationDocs: supabaseState.personVerificationDocs ?? prev.personVerificationDocs,
              placeVerifications: supabaseState.placeVerifications ?? prev.placeVerifications,
              disputeAuditLogs: supabaseState.disputeAuditLogs ?? prev.disputeAuditLogs,
              adminUsers: supabaseState.adminUsers ?? prev.adminUsers,
              premiumRequests: supabaseState.premiumRequests ?? prev.premiumRequests,
              currentUser: prev.currentUser,
            };
          });
        }
      })
      .catch(() => null)
      .finally(() => {
        if (isMounted) setIsHydrating(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync Supabase Auth User (OAuth Google / LinkedIn OIDC) with Application State
  const syncSupabaseAuthUser = useCallback((authUser: any) => {
    if (!authUser || !authUser.email) return;

    const authEmail = (authUser.email as string).trim().toLowerCase();
    // A Supabase session user always has a CONFIRMED email — clear the pending
    // confirmation marker so the dashboard gate stops requiring verification.
    const pendingEmail = getPendingEmailConfirmation();
    if (pendingEmail && pendingEmail.toLowerCase() === authEmail) {
      clearPendingEmailConfirmation();
    }
    const metadata = authUser.user_metadata || {};
    const fullName =
      metadata.full_name ||
      metadata.name ||
      `${metadata.given_name || ''} ${metadata.family_name || ''}`.trim() ||
      authUser.email.split('@')[0];
    const avatarUrl = metadata.avatar_url || metadata.picture || undefined;
    const provider = authUser.app_metadata?.provider || 'oauth';

    setState((prev) => {
      const recommendedPersonId = metadata?.recommend_person_id;

      // Person created by this app's signUp (registration) flow: link by the id
      // the registration requested. The local row may not be committed to state
      // yet, so we NEVER auto-register a duplicate here — registerUser commits
      // the profile and session itself.
      if (recommendedPersonId) {
        const regPerson = prev.persons.find((p) => p.id === recommendedPersonId);
        if (!regPerson) {
          // Email confirmation may have deferred the DB writes at registration:
          // the SIGNED_IN event after confirmation is the moment to materialize
          // the profile from the stamped metadata (guarded against re-entrancy).
          void (async () => {
            if (materializingProfileIds.has(recommendedPersonId)) return;
            materializingProfileIds.add(recommendedPersonId);
            try {
              // Guard against a race with `loadStateFromSupabase`: the auth
              // listener can fire (getSession/INITIAL_SESSION) BEFORE the cloud
              // hydration resolves, so `prev.persons` may not contain the profile
              // yet. If we blindly materialize from auth metadata here we would
              // overwrite the real row with defaults (unsplash avatar, empty
              // phones, default bio), silently wiping the user's saved data on
              // every login. Read the real row first and only materialize when it
              // truly does not exist in the DB.
              const own = await fetchOwnPersonWithSession();
              if (own?.person) {
                const existing = own.person;
                setState((prev2) => ({
                  ...prev2,
                  persons: prev2.persons.some((p) => p.id === existing.id)
                    ? prev2.persons.map((p) => (p.id === existing.id ? { ...p, ...existing } : p))
                    : [existing, ...prev2.persons],
                  personEmails: own.emails.length ? own.emails : prev2.personEmails,
                  personIdentities: own.identities.length ? own.identities : prev2.personIdentities,
                }));
                setCurrentUser(existing.id);
                return;
              }
              if (own === null) {
                // Owner read failed (transient/offline): never clobber with
                // metadata defaults — retry on the next auth event or reload.
                return;
              }
              // The DB genuinely has no row for this profile yet (registration
              // deferred its writes until the email link was clicked): materialize
              // it from the metadata stamped at signup.
              const built = await materializeConfirmedAuthProfile(authUser, authEmail);
              if (!built) return;
              await persistPerson(built.person);
              await persistPersonEmail(built.personEmail);
              setState((prev2) => ({
                ...prev2,
                persons: prev2.persons.some((p) => p.id === built.person.id)
                  ? prev2.persons.map((p) => (p.id === built.person.id ? { ...p, ...built.person } : p))
                  : [built.person, ...prev2.persons],
                personEmails: [
                  ...prev2.personEmails.filter((e) => e.person_id !== built.person.id),
                  built.personEmail,
                ],
              }));
              setCurrentUser(built.person.id);
            } finally {
              materializingProfileIds.delete(recommendedPersonId);
            }
          })();
          return prev;
        }
        const updatedPerson: Person = {
          ...regPerson,
          auth_user_id: authUser.id,
          updated_at: new Date().toISOString(),
        };
        persistPerson(updatedPerson);
        return {
          ...prev,
          persons: prev.persons.map((p) => (p.id === regPerson.id ? updatedPerson : p)),
          currentUser: {
            id: regPerson.id,
            auth_user_id: authUser.id,
            email: authEmail,
            name: `${updatedPerson.first_name} ${updatedPerson.last_name}`,
            role: 'person',
            person_id: regPerson.id,
          },
        };
      }

      // 1. Search if person already exists by auth_user_id or email
      const authMatches = prev.persons.filter(
        (p) =>
          p.auth_user_id === authUser.id ||
          p.auth_user_id === `user_${authUser.id}` ||
          prev.personEmails.some(
            (pe) => pe.person_id === p.id && pe.email.toLowerCase() === authEmail
          ) ||
          `${p.slug}@recommend.ar`.toLowerCase() === authEmail
      );
      const person = authMatches.find((p) => p.profile_type === 'professional') || authMatches[0];

      if (person) {
        const shouldUpdateAvatar =
          avatarUrl && (!person.avatar_url || person.avatar_url.includes('unsplash'));
        const updatedPerson: Person = {
          ...person,
          auth_user_id: authUser.id,
          avatar_url: shouldUpdateAvatar ? avatarUrl : person.avatar_url,
          updated_at: new Date().toISOString(),
        };

        const updatedPersons = prev.persons.map((p) =>
          p.id === person.id ? updatedPerson : p
        );

        persistPerson(updatedPerson);

        return {
          ...prev,
          persons: updatedPersons,
          currentUser: {
            id: person.id,
            auth_user_id: authUser.id,
            email: authEmail,
            name: `${updatedPerson.first_name} ${updatedPerson.last_name}`,
            // Admin status is NEVER derived from a local profile slug: admin access
            // is only granted through the server session (see /api/auth/admin/session).
            role: 'person',
            person_id: person.id,
          },
        };
      } else {
        // 2. Automatically register new verified client user
        const parts = fullName.split(' ');
        const firstName = metadata.given_name || parts[0] || 'Usuario';
        const lastName = metadata.family_name || parts.slice(1).join(' ') || '';

        const slugBase = `${firstName}-${lastName}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]/g, '-');
        const uniqueSuffix = secureId('u_');
        const slug = `${(slugBase || 'usuario')}-${uniqueSuffix}`;
        const newPersonId = `p_user_${Date.now()}`;

        const newPerson: Person = {
          id: newPersonId,
          first_name: firstName,
          last_name: lastName,
          avatar_url:
            avatarUrl ||
            `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face`,
          bio: `Usuario registrado de Recommend.ar conectado mediante ${
            provider === 'linkedin_oidc' ? 'LinkedIn' : 'Google'
          }.`,
          slug,
          profile_type: 'client',
          is_public: true,
          plan: 'free',
          plan_expires_at: null,
          profile_status: 'registered',
          // The Identity Provider verifies the EMAIL, not the person's identity:
          // the account starts at the basic level (1). Level 2 is only granted
          // after DNI validation (OCR / admin) on the Pro plan.
          verification_level: 1,
          auth_user_id: authUser.id,
          claimed_at: null,
          phones: [],
          declared_professions: [],
          declared_specialties: [],
          cta_preference: 'whatsapp',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const newEmail: PersonEmail = {
          id: `em_${Date.now()}`,
          person_id: newPersonId,
          email: authEmail,
          is_primary: true,
          is_public: false,
          created_at: new Date().toISOString(),
        };

        persistPerson(newPerson);

        return {
          ...prev,
          persons: [newPerson, ...prev.persons],
          personEmails: [...prev.personEmails, newEmail],
          currentUser: {
            id: newPersonId,
            auth_user_id: authUser.id,
            email: authEmail,
            name: `${firstName} ${lastName}`.trim(),
            role: 'person',
            person_id: newPersonId,
          },
        };
      }
    });
  }, []);

  // Listen to Supabase Auth state changes (e.g. OAuth redirects from Google/LinkedIn)
  useEffect(() => {
    if (!supabase) return;

    // Check existing session on load
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        syncSupabaseAuthUser(session.user);
      }
    });

    // Listen to real-time auth events
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'USER_UPDATED') {
        if (session?.user) {
          syncSupabaseAuthUser(session.user);
          loadAuthenticatedUserDataFromSupabase()
            .then((authData) => {
              if (authData) applyPartialStateMerge(authData);
            })
            .catch(() => null);
        }
      }
    });

    // Clean up OAuth hash or code query params once consumed
    if (typeof window !== 'undefined') {
      if (
        window.location.hash.includes('access_token=') ||
        window.location.hash.includes('error=') ||
        window.location.search.includes('code=')
      ) {
        setTimeout(() => {
          const targetPath = window.location.pathname === '/auth/callback' ? '/' : window.location.pathname;
          window.history.replaceState(null, '', targetPath);
        }, 600);
      }
    }

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [syncSupabaseAuthUser, applyPartialStateMerge]);

  // Validate a previously persisted admin session against the server on load.
  // The local 'admin' role is only trusted if the HttpOnly admin cookie is valid.
  // Transient network failures are retried before downgrading so a blip doesn't
  // silently strip admin visibility.
  useEffect(() => {
    if (!state.currentUser || state.currentUser.role !== 'admin') return;
    let cancelled = false;
    const MAX_ATTEMPTS = 3;
    const attempt = (tries: number) => {
      if (cancelled) return;
      checkAdminSession().then((session) => {
        if (cancelled) return;
        if (!session.success && tries < MAX_ATTEMPTS) {
          // Network/server hiccup — retry with backoff instead of downgrading.
          setTimeout(() => attempt(tries + 1), 1000 * 2 ** (tries - 1));
          return;
        }
        if (!session.isAdmin) {
          console.warn('[Auth] Admin session invalid - downgrading to guest.');
          setState((prev) => ({
            ...prev,
            currentUser: {
              id: 'guest_user',
              auth_user_id: 'user_guest',
              email: '',
              name: 'Invitado',
              role: 'guest',
              person_id: undefined,
            },
          }));
        }
      });
    };
    attempt(1);
    return () => {
      cancelled = true;
    };
  }, [state.currentUser?.role, state.currentUser?.id]);

  // Sync to local storage
  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentPerson = useMemo(() => {
    const personId = state.currentUser.person_id || (state.currentUser.role === 'person' ? state.currentUser.id : undefined);
    if (!personId) return undefined;
    return state.persons.find((p) => p.id === personId);
  }, [state.currentUser, state.persons]);

  const isAdmin = useMemo(() => {
    return state.currentUser.role === 'admin' || state.adminUsers.some((a) => a.auth_user_id === state.currentUser.auth_user_id);
  }, [state.currentUser, state.adminUsers]);

  const isAuthorizedForPerson = useCallback(
    (targetPersonId?: string): boolean => {
      if (!targetPersonId) return false;
      if (state.currentUser.role === 'admin' || state.adminUsers.some((a) => a.auth_user_id === state.currentUser.auth_user_id)) {
        return true;
      }
      if (state.currentUser.role === 'guest') return false;
      if (state.currentUser.person_id && state.currentUser.person_id === targetPersonId) return true;
      if (state.currentUser.id && state.currentUser.id === targetPersonId) return true;
      if (state.currentUser.auth_user_id) {
        const targetPerson = state.persons.find((p) => p.id === targetPersonId);
        if (targetPerson && targetPerson.auth_user_id === state.currentUser.auth_user_id) {
          return true;
        }
      }
      return false;
    },
    [state.currentUser, state.adminUsers, state.persons]
  );

  const setCurrentUser = (userId: string) => {
    // A local 'admin' role cannot be granted from the client: admin access is
    // only established through the server (loginUser admin path + HttpOnly cookie).
    if (userId === 'admin') {
      return;
    }

    if (userId === 'guest') {
      setState((prev) => ({
        ...prev,
        currentUser: {
          id: 'guest_user',
          auth_user_id: 'user_guest',
          email: 'visitante@gmail.com',
          name: 'Visitante (Sin Perfil Profesional)',
          role: 'guest',
        },
      }));
      return;
    }

    const person = state.persons.find((p) => p.id === userId);
    if (person) {
      const primaryEmail =
        state.personEmails.find((pe) => pe.person_id === person.id && pe.is_primary)?.email
        || state.personEmails.find((pe) => pe.person_id === person.id)?.email
        || `${person.slug}@recommend.ar`;
      setState((prev) => ({
        ...prev,
        currentUser: {
          id: person.id,
          auth_user_id: person.auth_user_id || `auth_${person.id}`,
          email: primaryEmail,
          name: `${person.first_name} ${person.last_name}`,
          role: 'person',
          person_id: person.id,
        },
      }));
    }
  };

  const loginUser = async (query: string, password?: string): Promise<{ success: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
    const q = query.trim().toLowerCase();
    if (!q) return { success: false, error: 'Ingresa tu correo electrónico registrado.' };

    if (q === 'admin' || q === ADMIN_DEFAULT_EMAIL.toLowerCase() || q === 'admin@recommend.ar') {
      const res = await adminLogin(q, password || '');
      if (!res.success) {
        return { success: false, error: res.error || 'Contraseña de administrador incorrecta.' };
      }
      const session = await checkAdminSession();
      if (!session.isAdmin) {
        return { success: false, error: 'No se pudo validar la sesión de administrador.' };
      }
      setState((prev) => ({
        ...prev,
        currentUser: {
          id: 'admin_master',
          auth_user_id: 'user_admin',
          email: session.email || ADMIN_DEFAULT_EMAIL,
          name: session.name || 'Super Administrador (Recommend.ar)',
          role: 'admin',
        },
      }));
      return { success: true };
    }

    const supplied = (password || '').trim();
    if (supplied.length < 6) {
      return { success: false, error: 'Ingresa la contraseña de tu cuenta (mínimo 6 caracteres).' };
    }

    const emailCandidates = state.persons.filter((p) => {
      const em = `${p.slug}@recommend.ar`.toLowerCase();
      const hasEm = state.personEmails.some((pe) => pe.person_id === p.id && pe.email.toLowerCase() === q);
      const registeredHere = getRegisteredIdentities().some((r) => r.person_id === p.id && r.email.toLowerCase() === q);
      return em === q || hasEm || registeredHere;
    });
    const found = emailCandidates.find((p) => p.profile_type === 'professional') || emailCandidates[0];

    // REAL password verification via Supabase Auth: the password is stored and
    // verified by Supabase itself (bcrypt), so login works from ANY device and
    // email confirmation is enforced server-side. The client-side sha256pw check
    // below stays as a fallback for offline/demo and for seed profiles that do
    // not have a provisioned Supabase Auth user yet.
    if (isSupabaseConfigured()) {
      const res = await signInWithSupabasePassword(q, password || '');
      if (res.success) {
        const own = await fetchOwnPersonWithSession();
        if (own?.person) {
          const full = own.person;
          // Validación propia de correo (docs/EMAIL_Y_NOTIFICACIONES.md): si la
          // casilla quedó `confirmed === false`, bloqueamos el login cross-device
          // hasta que el titular abra el enlace. `undefined` (legado) no bloquea.
          const primaryEmail =
            own.emails.find((e) => e.person_id === full.id && e.is_primary) ||
            own.emails.find((e) => e.person_id === full.id);
          if (primaryEmail && primaryEmail.confirmed === false) {
            try {
              await supabase.auth.signOut();
            } catch {
              // La sesión de Supabase es best-effort: igual bloqueamos el acceso.
            }
            if (primaryEmail.email) savePendingEmailConfirmation(primaryEmail.email);
            return {
              success: false,
              needsEmailConfirmation: true,
              error:
                'Tu correo aún no fue confirmado. Revisá tu bandeja de entrada (y el spam) y hacé clic en el enlace de confirmación.',
            };
          }
          setState((prev) => ({
            ...prev,
            persons: prev.persons.some((p) => p.id === full.id)
              ? prev.persons.map((p) => (p.id === full.id ? full : p))
              : [full, ...prev.persons],
            personEmails: own.emails.length ? own.emails : prev.personEmails,
            personIdentities: own.identities.length ? own.identities : prev.personIdentities,
          }));
          setCurrentUser(full.id);
          return { success: true };
        }
        if (own !== null) {
          // Email confirmed + session active, but the profile row isn't in the DB
          // yet (registration persisted nothing because the confirmation email was
          // still pending). Rebuild it from the metadata stamped on the auth user
          // at signup so cross-device login still materializes the profile.
          const materialized = await materializeConfirmedAuthProfile(res.user, q);
          if (materialized) {
            const { person: rebuilt, personEmail: rebuiltEmail } = materialized;
            await persistPerson(rebuilt);
            await persistPersonEmail(rebuiltEmail);
            setState((prev) => ({
              ...prev,
              persons: prev.persons.some((p) => p.id === rebuilt.id)
                ? prev.persons.map((p) => (p.id === rebuilt.id ? rebuilt : p))
                : [rebuilt, ...prev.persons],
              personEmails: [...prev.personEmails.filter((e) => e.person_id !== rebuilt.id), rebuiltEmail],
            }));
            setCurrentUser(rebuilt.id);
            return { success: true };
          }
        }
        // Owner read failed (transient): fall through to the local check below.
      } else if (res.needsEmailConfirmation) {
        return { success: false, needsEmailConfirmation: true, error: res.error };
      }
      // res.success === false (or owner read failed): creds may be invalid, OR
      // this profile has no Supabase Auth user yet (seed/demo). Fall through.
    }

    // Local (offline / demo / seed) verification fallback.
    if (!found) {
      return { success: false, error: 'No se encontró ninguna cuenta activa con ese correo electrónico. Por favor regístrate o inicia sesión con Google / LinkedIn.' };
    }

    // The public view omits `password_hash`; recover it from the local device
    // registry for accounts created on this device.
    const registeredHere = getRegisteredIdentities().find((r) => r.person_id === found.id || r.email.toLowerCase() === q);
    const effectiveHash = found.password_hash || registeredHere?.password_hash;
    if (!effectiveHash) {
      return {
        success: false,
        error: 'Este perfil no habilita acceso por contraseña. Ingresa con Google o LinkedIn.',
      };
    }
    const suppliedHash = await hashPassword(supplied);
    if (suppliedHash !== effectiveHash) {
      return { success: false, error: 'Credenciales inválidas. Verifica tu correo y contraseña.' };
    }
    setCurrentUser(found.id);
    return { success: true };
  };

  const logoutUser = () => {
    signOutOAuth().catch((err) => console.warn('[Auth] SignOut OAuth warning:', err));
    adminLogout().catch(() => undefined);
    clearPendingEmailConfirmation();
    setState((prev) => ({
      ...prev,
      currentUser: {
        id: 'guest_user',
        auth_user_id: 'user_guest',
        email: '',
        name: 'Invitado',
        role: 'guest',
        person_id: undefined,
      },
    }));
  };

  const loginWithGoogle = async () => {
    const res = await signInWithGoogle();
    return res;
  };

  const loginWithLinkedIn = async () => {
    const res = await signInWithLinkedIn();
    return res;
  };

  const resendEmailConfirmation = async (email: string) => {
    // Preferimos el servicio propio (mailer con failover). Si no está
    // configurado o el server no responde, caemos al reenvío de Supabase.
    const own = await resendOwnEmailConfirmation(email);
    if (own.success) return { success: true };
    if (own.error && !own.serverUnreachable && !own.mailerDisabled) {
      return { success: false, error: own.error };
    }
    return await resendSupabaseEmailConfirmation(email);
  };

  const resetAllData = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('recommend_ar_session');
    }
    setState(getInitialState());
  };


  const hasAlreadyEndorsed = (voterPersonId: string, personId: string, professionId: string): boolean => {
    return state.endorsements.some(
      (e) => e.voter_person_id === voterPersonId && e.person_id === personId && e.profession_id === professionId
    );
  };

  const registerUser = async (data: {
    first_name: string;
    last_name: string;
    email: string;
    national_id?: string;
    password?: string;
  }): Promise<{ success: boolean; error?: string; personId?: string; pendingEmailConfirmation?: boolean; confirmationEmailSent?: boolean | null }> => {
    const trimmedFirst = data.first_name.trim();
    const trimmedLast = data.last_name.trim();
    const trimmedEmail = data.email.trim().toLowerCase();
    const rawPassword = (data.password || '').trim();

    if (!trimmedFirst || !trimmedLast || !trimmedEmail) {
      return { success: false, error: 'Nombre, apellido y correo electrónico son obligatorios.' };
    }

    if (!rawPassword || rawPassword.length < 6) {
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const passwordHash = await hashPassword(rawPassword);
    const nowIso = new Date().toISOString();
    const nationalIdHash = data.national_id && data.national_id.trim()
      ? await hashIdentitySha256(normalizeNationalId(data.national_id.trim(), 'DNI'))
      : undefined;

    // Check if email already registered
    const registeredHere = getRegisteredIdentities().find((r) => r.email.toLowerCase() === trimmedEmail);
    const existingPerson = state.persons.find((p) => {
      const emailMatches = state.personEmails.some((pe) => pe.person_id === p.id && pe.email.toLowerCase() === trimmedEmail);
      return emailMatches || `${p.slug}@recommend.ar` === trimmedEmail || (registeredHere && p.id === registeredHere.person_id);
    });

    if (existingPerson) {
      // Security: do NOT auto-login as the existing person. Verify ownership by password.
      const expectedHash = existingPerson.password_hash || registeredHere?.password_hash;
      if (!expectedHash) {
        return {
          success: false,
          error: 'Este correo ya está registrado sin contraseña. Ingresa con Google / LinkedIn o restablece tu acceso.',
        };
      }
      if (passwordHash !== expectedHash) {
        return { success: false, error: 'Este correo ya está registrado. La contraseña no coincide.' };
      }
      setCurrentUser(existingPerson.id);
      return { success: true, personId: existingPerson.id };
    }

    const slugBase = `${trimmedFirst}-${trimmedLast}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-');

    // Shared local commit: builds the in-memory profile + session and keeps the
    // device credential registry. Cloud persistence happens either server-side
    // (primary) or via the client upserts (offline fallback).
    const commitRegisteredProfile = (personId: string, authUserId: string) => {
      const newPerson: Person = {
        id: personId,
        first_name: trimmedFirst,
        last_name: trimmedLast,
        avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop&crop=face`,
        bio: 'Usuario registrado de la comunidad Recommend.ar.',
        slug: `${slugBase}-${secureId('u_')}`,
        profile_type: 'client',
        is_public: true,
        plan: 'free',
        plan_expires_at: null,
        profile_status: 'registered',
        verification_level: 1,
        auth_user_id: authUserId,
        claimed_at: null,
        password_hash: passwordHash,
        phones: [],
        declared_professions: [],
        declared_specialties: [],
        cta_preference: 'whatsapp',
        created_at: nowIso,
        updated_at: nowIso,
      };
      const newEmail: PersonEmail = {
        id: `em_${Date.now()}`,
        person_id: personId,
        email: trimmedEmail,
        is_primary: true,
        is_public: false,
        created_at: nowIso,
      };
      const createdIdentity = nationalIdHash ? {
        person_id: personId,
        country_id: 'c_ar',
        national_id_type_id: 'id_dni',
        // Privacy: only a one-way SHA-256 hash is persisted for new accounts.
        national_id_hash: nationalIdHash,
        tax_id_is_public: false,
        license_number_is_public: false,
        created_at: nowIso,
        updated_at: nowIso,
      } : null;

      // Remember the credential on THIS device so the account can log in again
      // by password after a reload (the public Supabase view omits password_hash).
      saveRegisteredIdentity({ person_id: personId, email: trimmedEmail, password_hash: passwordHash });

      setState((prev) => ({
        ...prev,
        persons: [newPerson, ...prev.persons],
        personEmails: [...prev.personEmails, newEmail],
        personIdentities: createdIdentity ? [...prev.personIdentities, createdIdentity] : prev.personIdentities,
        currentUser: {
          id: personId,
          auth_user_id: authUserId,
          email: trimmedEmail,
          name: `${trimmedFirst} ${trimmedLast}`,
          role: 'person',
          person_id: personId,
        },
      }));
      return { newPerson, newEmail, createdIdentity };
    };

    // 1) Server-side registration (service-role): the auth user AND the profile
    //    rows are written to the DB IMMEDIATELY, even with "Confirm email"
    //    enabled (the client has no session yet, so RLS would reject writes).
    const serverRes = await registerViaServer({
      email: trimmedEmail,
      password: rawPassword,
      first_name: trimmedFirst,
      last_name: trimmedLast,
      national_id_hash: nationalIdHash,
      profile_type: 'client',
    });
    if (serverRes.success && serverRes.personId) {
      commitRegisteredProfile(serverRes.personId, serverRes.authUserId || `user_${serverRes.personId}`);
      if (serverRes.pendingEmailConfirmation) {
        savePendingEmailConfirmation(trimmedEmail);
      }
      return {
        success: true,
        personId: serverRes.personId,
        pendingEmailConfirmation: serverRes.pendingEmailConfirmation ?? false,
        confirmationEmailSent: serverRes.confirmationEmailSent ?? null,
      };
    }
    if (serverRes.error && serverRes.error !== '__SERVER_UNREACHABLE__') {
      return { success: false, error: serverRes.error };
    }

    // 2) Client-side fallback (Node server unreachable — offline/demo): build a
    //    real Supabase Auth identity and let RLS accept the row inserts when a
    //    session exists. With "Confirm email" on, persistence is deferred to
    //    first confirmed login.
    const newPersonId = `p_user_${Date.now()}`;
    const localAuthId = `user_${newPersonId}`;
    const createdAuth = await createAuthIdentity(trimmedEmail, rawPassword, newPersonId, {
      first_name: trimmedFirst,
      last_name: trimmedLast,
      profile_type: 'client',
    });
    const effectiveAuthUserId = createdAuth.uid || localAuthId;

    const committed = commitRegisteredProfile(newPersonId, effectiveAuthUserId);

    // Await the parent row first so the child inserts pass RLS ownership checks.
    await persistPerson(committed.newPerson);
    await persistPersonEmail(committed.newEmail);
    if (committed.createdIdentity) {
      await persistPersonIdentity(committed.createdIdentity);
    }

    const pendingEmailConfirmation = isSupabaseConfigured() && !createdAuth.hasSession;
    if (pendingEmailConfirmation) {
      savePendingEmailConfirmation(trimmedEmail);
    }

    return {
      success: true,
      personId: newPersonId,
      // With Supabase "confirm email" enabled, signUp returns NO session, so the
      // DB writes above are deferred until the user confirms and signs in. Flag
      // it so the UI can prompt the confirmation (and offer a resend link).
      pendingEmailConfirmation,
    };
  };

  const submitEndorsement = async (data: {
    person_id: string;
    profession_id: string;
    place_id?: string;
    role_id?: string;
    scores: EndorsementScores;
    is_public?: boolean;
    verification_source?: VerificationSource;
    appointment_id?: string;
    evaluation_request_id?: string;
    relationship_type?: RelationshipType | string;
    organization_or_place?: string;
    role_at_time?: string;
    started_at?: string;
    ended_at?: string;
    would_work_again?: boolean;
    visibility?: EndorsementVisibility;
    comments?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const refreshed = stateRef.current;
    // A visitor / guest must register first
    if (refreshed.currentUser.role === 'guest' || !refreshed.currentUser.person_id) {
      return {
        success: false,
        error: 'Para emitir una recomendación debes darte de alta o iniciar sesión.',
      };
    }

    const voterId = refreshed.currentUser.person_id;
    const voterPerson = refreshed.persons.find((p) => p.id === voterId);

    // CHECK: voter_person_id != person_id
    if (voterId === data.person_id) {
      return { success: false, error: 'No está permitido auto-recomendarse según las reglas de integridad.' };
    }

    // UNIQUE: 1 vote per person per profession
    if (hasAlreadyEndorsed(voterId, data.person_id, data.profession_id)) {
      return { success: false, error: 'Ya has emitido una recomendación para este profesional en esta especialidad.' };
    }

    // Server-first integrity & trust-score calculation when Supabase is active
    if (isSupabaseConfigured()) {
      const serverRes = await submitEndorsementViaServer({
        person_id: data.person_id,
        profession_id: data.profession_id,
        place_id: data.place_id,
        role_id: data.role_id,
        scores: data.scores,
        is_public: data.is_public,
        relationship_type: data.relationship_type,
        organization_or_place: data.organization_or_place,
        role_at_time: data.role_at_time,
        started_at: data.started_at,
        ended_at: data.ended_at,
        would_work_again: data.would_work_again,
        visibility: data.visibility,
        comments: data.comments,
      });

      if (serverRes.success && serverRes.endorsement) {
        const createdEnd = serverRes.endorsement;
        setState((prev) => {
          const nextEndorsements = [createdEnd, ...prev.endorsements.filter((e) => e.id !== createdEnd.id)];
          const resolvedMetric =
            serverRes.roleMetrics ||
            recalculateRoleMetrics(
              data.person_id,
              data.profession_id,
              nextEndorsements,
              prev.persons,
              prev.roleMetrics.find((rm) => rm.person_id === data.person_id && rm.profession_id === data.profession_id)?.id
            );
          const otherMetrics = prev.roleMetrics.filter(
            (rm) => !(rm.person_id === data.person_id && rm.profession_id === data.profession_id)
          );
          return {
            ...prev,
            endorsements: nextEndorsements,
            roleMetrics: [...otherMetrics, resolvedMetric],
          };
        });
        return { success: true };
      }

      if (!serverRes.serverUnreachable) {
        return { success: false, error: serverRes.error || 'No se pudo registrar la recomendación.' };
      }
    }

    // Fallback (offline / demo / direct Supabase session without Node proxy)
    let verifSource: VerificationSource = data.verification_source || 'none';
    let linkedAppointmentId = data.appointment_id;
    let linkedEvaluationRequestId = data.evaluation_request_id;

    // Check Camino A (Approved appointment between voter and professional)
    if (!linkedAppointmentId) {
      const existingApt = (refreshed.appointments || []).find(
        (a) =>
          a.professional_person_id === data.person_id &&
          a.requester_person_id === voterId &&
          (a.status === 'approved' || (a as any).status === 'completed')
      );
      if (existingApt) {
        linkedAppointmentId = existingApt.id;
        if (!data.verification_source) {
          verifSource = 'appointment';
        }
      }
    }

    // Check Camino B (Confirmed evaluation request between professional and voter)
    if (!linkedEvaluationRequestId && verifSource !== 'appointment') {
      const voterEmail = voterPerson ? refreshed.personEmails.find((pe) => pe.person_id === voterId)?.email : undefined;
      const existingReq = (refreshed.evaluationRequests || []).find(
        (r) =>
          ((r.requester_id === data.person_id && (r.invited_evaluator_id === voterId || (voterEmail && r.invited_email?.toLowerCase() === voterEmail.toLowerCase()))) ||
            (r.requester_id === voterId && (r.invited_evaluator_id === data.person_id || (voterEmail && r.invited_email?.toLowerCase() === voterEmail.toLowerCase())))) &&
          r.status === 'confirmed'
      );
      if (existingReq) {
        linkedEvaluationRequestId = existingReq.id;
        if (!data.verification_source) {
          verifSource = 'confirmed_relationship';
        }
      }
    }

    const countsTowardTrustScore = verifSource === 'appointment' || verifSource === 'confirmed_relationship';

    const newEndorsement: Endorsement = {
      id: `end_${Date.now()}_${secureId('e_')}`,
      voter_person_id: voterId,
      person_id: data.person_id,
      profession_id: data.profession_id,
      place_id: data.place_id,
      role_id: data.role_id,
      scores: data.scores,
      is_public: data.is_public !== undefined ? data.is_public : true,
      source: 'qr',
      verification_source: verifSource,
      appointment_id: linkedAppointmentId,
      evaluation_request_id: linkedEvaluationRequestId,
      counts_toward_trust_score: countsTowardTrustScore,
      relationship_type: data.relationship_type || 'paciente',
      organization_or_place: data.organization_or_place,
      role_at_time: data.role_at_time,
      started_at: data.started_at,
      ended_at: data.ended_at || new Date().toISOString().slice(0, 10),
      would_work_again: data.would_work_again !== undefined ? data.would_work_again : true,
      visibility: data.visibility || 'public',
      comments: data.comments?.trim() || undefined,
      evaluator_name: voterPerson ? `${voterPerson.first_name} ${voterPerson.last_name}` : undefined,
      created_at: new Date().toISOString(),
    };

    setState((prev) => {
      const updatedEndorsements = [newEndorsement, ...prev.endorsements];
      const existingMetricId = prev.roleMetrics.find(
        (rm) => rm.person_id === data.person_id && rm.profession_id === data.profession_id
      )?.id;
      const updatedMetric = recalculateRoleMetrics(
        data.person_id,
        data.profession_id,
        updatedEndorsements,
        prev.persons,
        existingMetricId
      );
      const existingMetrics = prev.roleMetrics.filter(
        (rm) => !(rm.person_id === data.person_id && rm.profession_id === data.profession_id)
      );
      return {
        ...prev,
        endorsements: updatedEndorsements,
        roleMetrics: [...existingMetrics, updatedMetric],
      };
    });

    await persistEndorsement(newEndorsement);
    if (isSupabaseConfigured()) {
      const remoteMetric = await fetchRoleMetricsForPerson(data.person_id, data.profession_id);
      if (remoteMetric) {
        setState((prev) => {
          const others = prev.roleMetrics.filter(
            (rm) => !(rm.person_id === data.person_id && rm.profession_id === data.profession_id)
          );
          return { ...prev, roleMetrics: [...others, remoteMetric] };
        });
      }
    }

    return { success: true };
  };

  const {
    createEvaluationRequest,
    confirmEvaluationRequest,
    declineEvaluationRequest,
    getEvaluationEligibility,
    createAppointmentRequest,
    approveAppointment,
    rejectAppointment,
    rescheduleAppointment,
    getAppointmentsForProfessional,
    getAppointmentsForRequester,
    cancelAppointment,
    hasActiveAppointmentWithProfessional,
    addBlockedAvailability,
    removeBlockedAvailability,
    checkDateAvailability,
    createQuoteRequest,
    answerQuoteRequestWithProforma,
    rejectQuoteRequest,
    acceptQuoteProforma,
    getQuoteRequestsForProfessional,
    getQuoteRequestsForRequester,
  } = createAppointmentsAndQuotesActions({ state, setState, isAuthorizedForPerson });

  const updateQuoteRequestsEnabled = (personId: string, enabled: boolean) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar recepción de presupuestos en ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const updatedPerson: Person = {
      ...target,
      allow_quote_requests: enabled,
      updated_at: new Date().toISOString(),
    };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    saveState(nextState);
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };


  // Claim Profile (Camino A) - Real dynamic OTP & official identity verification

  // Sends the OTP through Supabase Auth email (out-of-band) when the platform is
  // configured AND the profile has a primary registered email. Returns null when
  // the real channel is unavailable so callers fall back to the local simulation.
  const sendClaimOtpByEmail = async (person: Person): Promise<{ ok: boolean; email?: string } | null> => {
    if (!isSupabaseConfigured() || !supabase) return null;
    const email = (state.personEmails || []).find((e) => e.person_id === person.id && e.is_primary)?.email;
    if (!email) return null;
    try {
      // shouldCreateUser:false → the code is only delivered to an EXISTING auth
      // account, so the challenge cannot be used to silently register anyone.
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (error) {
        console.error('Supabase OTP email delivery failed:', error.message, '- falling back to local code.');
        return null;
      }
      return { ok: true, email };
    } catch (err) {
      console.error('Supabase OTP email delivery threw:', err, '- falling back to local code.');
      return null;
    }
  };

  const verifyClaimIdentity = async (slug: string, nationalId: string, _licenseNumber?: string) => {
    const person = state.persons.find((p) => p.slug === slug);
    if (!person) return { success: false, error: 'Perfil no encontrado en el sistema.' };

    // Direct claim is strictly allowed for seeded profiles that have NOT been locked
    const isDirectEligible = (person.origin === 'seeded' || person.profile_status === 'seeded') && !person.identity_locked;
    if (!isDirectEligible) {
      return {
        success: false,
        error: 'Este perfil ya fue validado o fue registrado manualmente. Debe presentarse una Disputa de Identidad.',
        requiresDispute: true,
      };
    }

    const identity = state.personIdentities.find((i) => i.person_id === person.id);
    if (!identity) return { success: false, error: 'Identidad no vinculada en el padrón.' };

    const normInputDNI = normalizeNationalId(nationalId, 'DNI');
    const inputDniHash = await hashIdentitySha256(normInputDNI);

    // Matrícula is NOT an identity validator in Argentina! Identity verification uses exclusively DNI
    const dniMatches =
      (identity.national_id_raw && normInputDNI === identity.national_id_raw) ||
      (isModernIdentityHash(identity.national_id_hash) && inputDniHash === identity.national_id_hash) ||
      (identity.national_id_hash && hashIdentity(normInputDNI) === identity.national_id_hash);

    if (!dniMatches) {
      return {
        success: false,
        error: 'El número de DNI no coincide con el registro oficial precargado en el padrón.',
        attemptsLeft: 2,
      };
    }

    // Dynamic 6-digit verification code (cryptographically random)
    const dynamicCode = generateSecureOtp();
    const phoneRaw = person.phones?.[0]?.number || '+54 9 376 499-4455';
    const maskedPhone = phoneRaw.replace(/(\+?\d{1,4}\s?\d{1,3}\s?)\d+(\d{4})/, '$1•••• $2');
    const expiresAt = Date.now() + 10 * 60 * 1000;

    // Real out-of-band delivery (FIX #2): when Supabase is configured, the code is
    // sent through Supabase Auth by email (never exposed to the page). The demo
    // (no Supabase) keeps the local simulation so the flow stays testable offline.
    const emailDelivery = await sendClaimOtpByEmail(person);

    setActiveChallenges((prev) => ({
      ...prev,
      [slug]: {
        code: dynamicCode,
        expiresAt,
        attemptsLeft: 3,
        maskedPhone,
        kind: emailDelivery?.ok ? 'email' : 'local',
        email: emailDelivery?.ok ? emailDelivery.email : undefined,
      },
    }));

    if (emailDelivery?.ok) {
      return {
        success: true,
        maskedPhone,
        expiresAt,
        deliveredByEmail: true,
        email: emailDelivery.email,
      };
    }

    return {
      success: true,
      maskedPhone,
      verificationCode: dynamicCode,
      simulatedOtp: dynamicCode,
      expiresAt,
    };
  };

  const resendClaimOtp = async (slug: string) => {
    const person = state.persons.find((p) => p.slug === slug);
    if (!person) return { success: false, error: 'Perfil no encontrado.' };

    const dynamicCode = generateSecureOtp();
    const phoneRaw = person.phones?.[0]?.number || '+54 9 376 499-4455';
    const maskedPhone = phoneRaw.replace(/(\+?\d{1,4}\s?\d{1,3}\s?)\d+(\d{4})/, '$1•••• $2');
    const expiresAt = Date.now() + 10 * 60 * 1000;

    const emailDelivery = await sendClaimOtpByEmail(person);

    setActiveChallenges((prev) => ({
      ...prev,
      [slug]: {
        code: dynamicCode,
        expiresAt,
        attemptsLeft: 3,
        maskedPhone,
        kind: emailDelivery?.ok ? 'email' : 'local',
        email: emailDelivery?.ok ? emailDelivery.email : undefined,
      },
    }));

    if (emailDelivery?.ok) {
      return { success: true, deliveredByEmail: true, maskedPhone, email: emailDelivery.email };
    }
    return { success: true, verificationCode: dynamicCode, maskedPhone };
  };

  const verifyClaimOtp = async (slug: string, otp: string) => {
    const cleanOtp = otp.trim().replace(/\D/g, '');
    const challenge = activeChallenges[slug];

    if (!challenge) {
      // Security: reject every code without an active challenge (-no more 6-digit no-op).
      return { success: false, error: 'No hay una solicitud de verificación activa. Por favor solicita un nuevo código.' };
    }

    if (Date.now() > challenge.expiresAt) {
      return { success: false, error: 'El código de seguridad ha expirado (validez 10 minutos). Solicita un nuevo código.' };
    }

    // Email-delivered OTPs are verified by Supabase Auth itself: the code is
    // never known client-side, only the mailbox owner can complete the claim.
    if (challenge.kind === 'email' && challenge.email) {
      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email: challenge.email,
          token: cleanOtp,
          type: 'email',
        });
        if (error || !data?.user) {
          return { success: false, error: 'Código incorrecto o no reconocido por la casilla de correo. Solicitá un nuevo código.' };
        }
      } catch {
        return { success: false, error: 'No se pudo validar el código por correo. Intentalo nuevamente.' };
      }
      // Success: consume the challenge so it cannot be replayed.
      setActiveChallenges((prev) => {
        const rest = { ...prev };
        delete rest[slug];
        return rest;
      });
      return { success: true };
    }

    if (cleanOtp !== challenge.code) {
      const remaining = challenge.attemptsLeft - 1;
      setActiveChallenges((prev) => ({
        ...prev,
        [slug]: {
          ...challenge,
          attemptsLeft: remaining,
        },
      }));

      if (remaining <= 0) {
        return { success: false, error: 'Has superado el límite de intentos. Por seguridad, debes revalidar tus datos.' };
      }
      return { success: false, error: `Código incorrecto. Te quedan ${remaining} intentos.` };
    }

    // Success: consume the challenge so it cannot be replayed.
    setActiveChallenges((prev) => {
      const rest = { ...prev };
      delete rest[slug];
      return rest;
    });
    return { success: true };
  };

  const completeClaimWithEmail = (slug: string, email: string) => {
    const person = state.persons.find((p) => p.slug === slug);
    if (!person) return { success: false, error: 'Perfil no encontrado.' };

    const newAuthId = `auth_${person.id}_claimed`;
    const now = new Date().toISOString();

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        persons: prev.persons.map((p) =>
          p.slug === slug
            ? {
                ...p,
                profile_status: 'claimed',
                verification_level: 1,
                claimed_at: now,
                auth_user_id: newAuthId,
                identity_locked: true,
                identity_verified_method: 'padron_otp',
                identity_verified_at: now,
                updated_at: now,
              }
            : p
        ),
        personEmails: [
          ...prev.personEmails,
          {
            id: `em_${Date.now()}`,
            person_id: person.id,
            email,
            is_primary: true,
            is_public: false,
            created_at: now,
          },
        ],
        currentUser: {
          id: person.id,
          auth_user_id: newAuthId,
          email,
          name: `${person.first_name} ${person.last_name}`,
          role: 'person',
          person_id: person.id,
        },
      };
      saveState(nextState);
      return nextState;
    });

    return { success: true };
  };

  // Identity Disputes & Ownership Claims (Camino B)
  const getDisputeEligibility = (personIdOrSlug: string) => {
    const person = state.persons.find((p) => p.id === personIdOrSlug || p.slug === personIdOrSlug);
    if (!person) {
      return {
        eligibleForDirectClaim: false,
        requiresDispute: false,
        message: 'Perfil no encontrado.',
      };
    }

    const isDirectEligible = (person.origin === 'seeded' || person.profile_status === 'seeded') && !person.identity_locked;

    if (isDirectEligible) {
      return {
        eligibleForDirectClaim: true,
        requiresDispute: false,
        message: 'Perfil precargado del padrón oficial disponible para Reclamo Directo mediante DNI.',
        person,
      };
    } else {
      return {
        eligibleForDirectClaim: false,
        requiresDispute: true,
        message: 'Perfil con titularidad asignada o registro independiente. Requiere Disputa de Identidad.',
        person,
      };
    }
  };

  const getPendingDisputeForClaimant = (personId: string, claimantAuthUserId?: string) => {
    const authId = claimantAuthUserId || state.currentUser.auth_user_id || state.currentUser.id;
    return (state.profileDisputes || []).find(
      (d) =>
        d.target_person_id === personId &&
        (d.status === 'pending' || d.status === 'in_review') &&
        (d.claimant_auth_user_id === authId || (state.currentUser.email && d.claimant_email.toLowerCase() === state.currentUser.email.toLowerCase()))
    );
  };

  const submitProfileDispute = async (data: {
    target_person_id: string;
    claimant_first_name: string;
    claimant_last_name: string;
    claimant_email: string;
    claimant_phone: string;
    claimant_dni: string;
    documents: DisputeDocuments;
    explanation: string;
    extraction_warnings?: string[];
  }): Promise<{ success: boolean; error?: string; disputeId?: string }> => {
    const targetPerson = state.persons.find((p) => p.id === data.target_person_id);
    if (!targetPerson) {
      return { success: false, error: 'El perfil al que intentás disputar no existe.' };
    }

    if (!data.claimant_first_name || !data.claimant_last_name) {
      return { success: false, error: 'Ingresá tu nombre y apellido completos.' };
    }
    const cleanDni = data.claimant_dni.trim().replace(/\D/g, '');
    if (!data.claimant_dni || cleanDni.length < 7) {
      return { success: false, error: 'Ingresá un número de DNI válido.' };
    }
    if (!data.claimant_phone) {
      return { success: false, error: 'Ingresá un teléfono de contacto.' };
    }
    if (!data.explanation || data.explanation.trim().length < 40) {
      return { success: false, error: 'Por favor explicá la situación con al menos 40 caracteres.' };
    }
    if (!data.documents.dni_front_url || !data.documents.dni_back_url || !data.documents.utility_bill_url) {
      return { success: false, error: 'Debés adjuntar DNI frente, DNI dorso y una factura de servicio reciente.' };
    }

    // Never store the raw claimant number — only a one-way sha256$ hash (matches
    // what the server historically accepted; the admin verifies against documents).
    const claimantDniHash = await hashIdentitySha256(cleanDni);

    // Check duplicate
    const existing = (state.profileDisputes || []).find(
      (d) =>
        d.target_person_id === data.target_person_id &&
        (d.status === 'pending' || d.status === 'in_review') &&
        (d.claimant_dni === claimantDniHash ||
          d.claimant_email.toLowerCase() === data.claimant_email.toLowerCase())
    );

    if (existing) {
      return {
        success: false,
        error: 'Ya tenés una disputa activa en revisión para este perfil.',
        disputeId: existing.id,
      };
    }

    const newDisputeId = `disp_${Date.now()}_${secureId('dsp_')}`;
    const claimantAuth = state.currentUser.role !== 'guest' ? (state.currentUser.auth_user_id || state.currentUser.id) : null;

    const [frontUp, backUp, utilityUp, licenseUp] = await Promise.all([
      data.documents.dni_front_url
        ? uploadPrivateDocAsset({
            personId: data.target_person_id,
            kind: 'dispute_doc',
            subType: 'dni_front',
            source: data.documents.dni_front_url,
          })
        : Promise.resolve(null),
      data.documents.dni_back_url
        ? uploadPrivateDocAsset({
            personId: data.target_person_id,
            kind: 'dispute_doc',
            subType: 'dni_back',
            source: data.documents.dni_back_url,
          })
        : Promise.resolve(null),
      data.documents.utility_bill_url
        ? uploadPrivateDocAsset({
            personId: data.target_person_id,
            kind: 'dispute_doc',
            subType: 'utility_bill',
            source: data.documents.utility_bill_url,
          })
        : Promise.resolve(null),
      data.documents.license_or_title_url
        ? uploadPrivateDocAsset({
            personId: data.target_person_id,
            kind: 'dispute_doc',
            subType: 'license_or_title',
            source: data.documents.license_or_title_url,
          })
        : Promise.resolve(null),
    ]);

    const storedDocuments: DisputeDocuments = {
      dni_front_url: frontUp?.url || data.documents.dni_front_url,
      dni_back_url: backUp?.url || data.documents.dni_back_url,
      utility_bill_url: utilityUp?.url || data.documents.utility_bill_url,
      ...(data.documents.license_or_title_url
        ? { license_or_title_url: licenseUp?.url || data.documents.license_or_title_url }
        : {}),
    };
    const previewDocuments: Partial<DisputeDocuments> = {};
    if (frontUp?.previewUrl) previewDocuments.dni_front_url = frontUp.previewUrl;
    if (backUp?.previewUrl) previewDocuments.dni_back_url = backUp.previewUrl;
    if (utilityUp?.previewUrl) previewDocuments.utility_bill_url = utilityUp.previewUrl;
    if (licenseUp?.previewUrl) previewDocuments.license_or_title_url = licenseUp.previewUrl;

    const newDispute: ProfileDispute = {
      id: newDisputeId,
      target_person_id: data.target_person_id,
      claimant_first_name: data.claimant_first_name.trim(),
      claimant_last_name: data.claimant_last_name.trim(),
      claimant_email: data.claimant_email.trim().toLowerCase(),
      claimant_phone: data.claimant_phone.trim(),
      claimant_dni: claimantDniHash,
      claimant_auth_user_id: claimantAuth,
      status: 'pending',
      documents: storedDocuments,
      ...(Object.keys(previewDocuments).length > 0 ? { documents_preview: previewDocuments } : {}),
      explanation: data.explanation.trim(),
      extraction_warnings: data.extraction_warnings || [],
      created_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        profileDisputes: [newDispute, ...(prev.profileDisputes || [])],
      };
      saveState(nextState);
      return nextState;
    });

    persistProfileDispute(newDispute);

    return { success: true, disputeId: newDisputeId };
  };

  const resolveProfileDispute = (
    disputeId: string,
    decision: 'approve' | 'reject',
    adminNotes?: string
  ) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (resolveProfileDispute).');
      return { success: false, error: 'No autorizado.' };
    }
    const dispute = (state.profileDisputes || []).find((d) => d.id === disputeId);
    if (!dispute) {
      return { success: false, error: 'Disputa no encontrada.' };
    }

    if (dispute.status === 'approved' || dispute.status === 'rejected') {
      return { success: false, error: `Esta disputa ya fue resuelta anteriormente con estado ${dispute.status}.` };
    }

    const targetPerson = state.persons.find((p) => p.id === dispute.target_person_id);
    if (!targetPerson) {
      return { success: false, error: 'Perfil de destino no encontrado.' };
    }

    const now = new Date().toISOString();
    const adminId = state.currentUser.id || 'admin_master';

    if (decision === 'reject') {
      const auditEntry: DisputeAuditLog = {
        id: `audit_${Date.now()}`,
        dispute_id: disputeId,
        target_person_id: dispute.target_person_id,
        previous_auth_user_id: null,
        new_auth_user_id: null,
        action: 'rejected',
        admin_id: adminId,
        admin_notes: adminNotes,
        created_at: now,
      };

      setState((prev) => {
        const nextState: AppState = {
          ...prev,
          profileDisputes: (prev.profileDisputes || []).map((d) =>
            d.id === disputeId
              ? {
                  ...d,
                  status: 'rejected',
                  resolved_by: adminId,
                  resolved_at: now,
                  admin_notes: adminNotes,
                }
              : d
          ),
          disputeAuditLogs: [auditEntry, ...(prev.disputeAuditLogs || [])],
        };
        saveState(nextState);
        return nextState;
      });

      runAdminAction('resolve_dispute', { disputeId, decision }).catch(() => undefined);
      return { success: true };
    }

    // APPROVE & TRANSFER OWNERSHIP
    const previousAuthId = targetPerson.auth_user_id;
    const newAuthId = dispute.claimant_auth_user_id || `auth_claimant_${dispute.id}`;

    const auditEntry: DisputeAuditLog = {
      id: `audit_${Date.now()}`,
      dispute_id: disputeId,
      target_person_id: dispute.target_person_id,
      previous_auth_user_id: previousAuthId,
      new_auth_user_id: newAuthId,
      action: 'approved_transfer',
      admin_id: adminId,
      admin_notes: adminNotes,
      created_at: now,
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        persons: prev.persons.map((p) =>
          p.id === dispute.target_person_id
            ? {
                ...p,
                auth_user_id: newAuthId,
                profile_status: 'claimed',
                identity_locked: true,
                identity_verified_method: 'admin_review',
                identity_verified_at: now,
                claimed_at: p.claimed_at || now,
                updated_at: now,
              }
            : p
        ),
        profileDisputes: (prev.profileDisputes || []).map((d) =>
          d.id === disputeId
            ? {
                ...d,
                status: 'approved',
                resolved_by: adminId,
                resolved_at: now,
                admin_notes: adminNotes,
              }
            : d
        ),
        disputeAuditLogs: [auditEntry, ...(prev.disputeAuditLogs || [])],
      };
      saveState(nextState);
      return nextState;
    });

    runAdminAction('resolve_dispute', { disputeId, decision }).catch(() => undefined);
    return { success: true };
  };

  // Register New Professional (Camino B & C)
  const registerNewProfessional = async (data: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    branch_id: string;
    profession_id: string;
    custom_profession_name?: string;
    national_id?: string;
    license_number?: string;
    is_public?: boolean;
  }) => {
    const trimmedEmail = data.email.trim().toLowerCase();
    const rawPassword = (data.password || '').trim();

    // The email was already proven via OTP; the chosen password is what the
    // professional uses to log back in (Supabase Auth + local fallback hash).
    if (!rawPassword || rawPassword.length < 6) {
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.', slug: '' };
    }
    const passwordHash = await hashPassword(rawPassword);

    const slugBase = `${data.first_name}-${data.last_name}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-');

    const hasNationalId = !!data.national_id && data.national_id.trim().length > 0;
    const hasLicense = !!data.license_number && data.license_number.trim().length > 0;
    const nationalIdHash = hasNationalId ? await hashIdentitySha256(normalizeNationalId(data.national_id!, 'DNI')) : '';
    const licenseHash = hasLicense ? await hashIdentitySha256(data.license_number!.trim()) : undefined;

    let actualProfId = data.profession_id;
    let newProfessions = [...state.professions];

    if (data.custom_profession_name && data.profession_id === 'custom') {
      actualProfId = `prof_cust_${Date.now()}`;
      newProfessions.push({
        id: actualProfId,
        branch_id: data.branch_id,
        name_es: data.custom_profession_name,
        name_en: data.custom_profession_name,
        name_pt: data.custom_profession_name,
        slug: data.custom_profession_name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }

    // 1) Server-side registration (service-role): persists the auth user + the
    //    professional profile rows IMMEDIATELY. emailConfirm:true is safe here
    //    because this flow already proved the email via OTP — the identity is
    //    created pre-confirmed so the user can log back in by password at once.
    const serverRes = await registerViaServer({
      email: trimmedEmail,
      password: rawPassword,
      first_name: data.first_name,
      last_name: data.last_name,
      national_id_hash: nationalIdHash || undefined,
      license_number_hash: licenseHash,
      profession_id: actualProfId,
      ...(data.custom_profession_name && actualProfId.startsWith('prof_cust_')
        ? { custom_profession_name: data.custom_profession_name, branch_id: data.branch_id }
        : {}),
      profile_type: 'professional',
      emailConfirm: true,
    });

    let newPersonId: string;
    let effectiveAuthUserId: string;
    let pendingEmailConfirmation = false;
    let persistedServerSide = false;
    const localAuthIdOf = (personId: string) => `user_${personId}`;

    if (serverRes.success && serverRes.personId) {
      newPersonId = serverRes.personId;
      effectiveAuthUserId = serverRes.authUserId || localAuthIdOf(newPersonId);
      pendingEmailConfirmation = !!serverRes.pendingEmailConfirmation;
      persistedServerSide = true;
    } else if (serverRes.error && serverRes.error !== '__SERVER_UNREACHABLE__') {
      return { success: false, error: serverRes.error, slug: '' };
    } else {
      // 2) Client-side fallback (Node server unreachable — offline/demo): build
      //    a real Supabase Auth identity so RLS accepts the row inserts when a
      //    session exists. Without the server, the identity cannot be
      //    pre-confirmed, so persistence is deferred to first confirmed login.
      newPersonId = `p_${Date.now()}`;
      const createdAuth = await createAuthIdentity(trimmedEmail, rawPassword, newPersonId, {
        first_name: data.first_name,
        last_name: data.last_name,
        profile_type: 'professional',
      });
      effectiveAuthUserId = createdAuth.uid || localAuthIdOf(newPersonId);
      pendingEmailConfirmation = isSupabaseConfigured() && !createdAuth.hasSession;
    }

    const uniqueSuffix = secureId('u_');
    const slug = `${slugBase}-${uniqueSuffix}`;

    const newPerson: Person = {
      id: newPersonId,
      first_name: data.first_name,
      last_name: data.last_name,
      avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face`,
      bio: `Profesional en ejercicio en ${data.custom_profession_name || 'su disciplina'}.`,
      slug,
      profile_type: 'professional',
      is_public: data.is_public !== undefined ? data.is_public : true,
      plan: 'free',
      plan_expires_at: null,
      profile_status: 'registered',
      verification_level: 1,
      auth_user_id: effectiveAuthUserId,
      password_hash: passwordHash,
      claimed_at: new Date().toISOString(),
      phones: [],
      declared_professions: [actualProfId],
      declared_specialties: [],
      cta_preference: 'whatsapp',
      allow_appointments: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const newIdentity: PersonIdentity = {
      person_id: newPersonId,
      country_id: 'c_ar',
      national_id_type_id: 'id_dni',
      // Privacy: only one-way SHA-256 hashes are persisted for new accounts.
      national_id_hash: nationalIdHash,
      license_number_hash: licenseHash,
      tax_id_is_public: false,
      license_number_is_public: hasLicense,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const newEmail: PersonEmail = {
      id: `em_${Date.now()}`,
      person_id: newPersonId,
      email: trimmedEmail,
      is_primary: true,
      is_public: false,
      created_at: new Date().toISOString(),
    };

    // Remember the credential on THIS device so the professional can log back in
    // by password even when the server is unreachable / the view omits hashes.
    saveRegisteredIdentity({ person_id: newPersonId, email: trimmedEmail, password_hash: passwordHash });

    // Offline fallback only: the server path already persisted the rows.
    if (!persistedServerSide) {
      // Await the parent row first so the child inserts pass RLS ownership checks.
      await persistPerson(newPerson);
      await persistPersonEmail(newEmail);
      await persistPersonIdentity(newIdentity);
    }

    setState((prev) => ({
      ...prev,
      professions: newProfessions,
      persons: [newPerson, ...prev.persons],
      personIdentities: [...prev.personIdentities, newIdentity],
      personEmails: [...prev.personEmails, newEmail],
      currentUser: {
        id: newPersonId,
        auth_user_id: effectiveAuthUserId,
        email: trimmedEmail,
        name: `${data.first_name} ${data.last_name}`,
        role: 'person',
        person_id: newPersonId,
      },
    }));

    return { success: true, slug, pendingEmailConfirmation };
  };

  // Profile Updates
  const updateBasicInfo = (
    personId: string,
    data: {
      first_name: string;
      last_name: string;
      bio: string;
      avatar_url?: string;
      cta_preference?: any;
      allow_appointments?: boolean;
      is_public?: boolean;
      cv_attachment?: Person['cv_attachment'];
      profile_type?: 'professional' | 'client';
    }
  ) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar datos básicos de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const updatedPerson: Person = {
      ...target,
      first_name: data.first_name,
      last_name: data.last_name,
      bio: data.bio,
      avatar_url: data.avatar_url !== undefined ? data.avatar_url : target.avatar_url,
      cta_preference: data.cta_preference || target.cta_preference,
      is_public: data.is_public !== undefined ? data.is_public : target.is_public,
      cv_attachment: data.cv_attachment !== undefined ? data.cv_attachment : target.cv_attachment,
      profile_type: data.profile_type || target.profile_type,
      allow_appointments:
        data.allow_appointments !== undefined
          ? data.allow_appointments
          : target.allow_appointments !== undefined
          ? target.allow_appointments
          : true,
      updated_at: nowIso,
    };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
      currentUser:
        refreshed.currentUser.person_id === personId
          ? {
              ...refreshed.currentUser,
              name: `${data.first_name} ${data.last_name}`,
            }
          : refreshed.currentUser,
    };
    stateRef.current = nextState;
    setState(nextState);

    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const updateProfileVisibility = (personId: string, isPublic: boolean) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar visibilidad de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const updatedPerson: Person = { ...target, is_public: isPublic, updated_at: new Date().toISOString() };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const submitIdentityVerification = async (
    personId: string,
    data: {
      national_id: string;
      id_front_url?: string;
      id_back_url?: string;
      auto_verified?: boolean;
      front_metadata?: Record<string, any> | null;
      back_metadata?: Record<string, any> | null;
    }
  ): Promise<{ success: boolean; message: string; auto_verified?: boolean; status?: 'approved' | 'pending' }> => {
    if (!isAuthorizedForPerson(personId)) {
      return { success: false, auto_verified: false, status: 'pending' as const, message: 'No estás autorizado para enviar documentos de identidad para este perfil.' };
    }
    const hasNationalId = !!data.national_id && data.national_id.trim().length > 0;
    const isAutoVerified = data.auto_verified === true;
    const docStatus: VerificationDocStatus = isAutoVerified ? 'approved' : 'pending';

    // Compute one-way hash before state updates (never persist the raw value).
    const nationalIdHash = hasNationalId ? await hashIdentitySha256(normalizeNationalId(data.national_id.trim(), 'DNI')) : null;

    // Upload private DNI sides to Supabase Storage (verification-docs) when configured,
    // falling back to embeddable data-URLs only in local/offline mode.
    const [uploadedFront, uploadedBack] = await Promise.all([
      data.id_front_url
        ? uploadPrivateDocAsset({
            personId,
            kind: 'verification_doc',
            subType: 'id_front',
            source: data.id_front_url,
          })
        : Promise.resolve(null),
      data.id_back_url
        ? uploadPrivateDocAsset({
            personId,
            kind: 'verification_doc',
            subType: 'id_back',
            source: data.id_back_url,
          })
        : Promise.resolve(null),
    ]);

    const nowIso = new Date().toISOString();
    const stamp = Date.now();

    // Reuse the id of an existing pending/rejected doc of the same type so a
    // re-upload upserts the same row instead of piling up duplicate queue
    // entries. Approved docs keep their id (a fresh re-check needs a new row).
    const existingByType = new Map<string, PersonVerificationDoc>();
    for (const d of state.personVerificationDocs) {
      if (d.person_id !== personId) continue;
      const type = d.document_type || d.doc_type || '';
      if (!existingByType.has(type)) existingByType.set(type, d);
    }
    const docIdFor = (type: string, suffix: number): string => {
      const stale = existingByType.get(type);
      if (stale && (stale.status === 'pending' || stale.status === 'rejected')) return stale.id;
      return `pvd_${stamp}_${suffix}`;
    };

    const newDocs: PersonVerificationDoc[] = [];
    if (uploadedFront?.url) {
      newDocs.push({
        id: docIdFor('id_front', 1),
        person_id: personId,
        document_type: 'id_front',
        file_url: uploadedFront.url,
        ...(uploadedFront.previewUrl ? { preview_url: uploadedFront.previewUrl } : {}),
        status: docStatus,
        extracted_metadata: data.front_metadata || null,
        created_at: nowIso,
      });
    }
    if (uploadedBack?.url) {
      newDocs.push({
        id: docIdFor('id_back', 2),
        person_id: personId,
        document_type: 'id_back',
        file_url: uploadedBack.url,
        ...(uploadedBack.previewUrl ? { preview_url: uploadedBack.previewUrl } : {}),
        status: docStatus,
        extracted_metadata: data.back_metadata || null,
        created_at: nowIso,
      });
    }

    // Build the identity row to persist (one-way hashes only, no new raw PII).
    const existingIdentity = state.personIdentities.find((pi) => pi.person_id === personId);
    const identityToPersist: PersonIdentity = existingIdentity
      ? {
          ...existingIdentity,
          national_id_hash: nationalIdHash || existingIdentity.national_id_hash,
          updated_at: nowIso,
        }
      : {
          person_id: personId,
          country_id: 'c_ar',
          national_id_type_id: 'id_dni',
          national_id_hash: nationalIdHash || '',
          tax_id_is_public: false,
          created_at: nowIso,
          updated_at: nowIso,
        };

    setState((prev) => {
      const existingIdentityIndex = prev.personIdentities.findIndex((pi) => pi.person_id === personId);
      let updatedIdentities = [...prev.personIdentities];
      if (existingIdentityIndex >= 0) {
        updatedIdentities[existingIdentityIndex] = identityToPersist;
      } else {
        updatedIdentities.push(identityToPersist);
      }

      // Upgrade person to verification_level: 2 ONLY if auto_verified is true
      const updatedPersons = prev.persons.map((p) =>
        p.id === personId
          ? {
              ...p,
              verification_level: isAutoVerified ? (2 as const) : p.verification_level,
              updated_at: nowIso,
            }
          : p
      );

      return {
        ...prev,
        persons: updatedPersons,
        personIdentities: updatedIdentities,
        personVerificationDocs: [...prev.personVerificationDocs.filter((d) => d.person_id !== personId), ...newDocs],
      };
    });

    // Persist to Supabase so the submission survives reloads, shows in the admin
    // queue and (when auto-verified) sticks as verification_level 2.
    if (isSupabaseConfigured()) {
      for (const doc of newDocs) {
        await persistVerificationDoc(doc);
      }
      await persistPersonIdentity(identityToPersist);
      const currentPerson = state.persons.find((p) => p.id === personId);
      if (isAutoVerified && currentPerson) {
        await persistPerson({
          ...currentPerson,
          verification_level: 2,
          updated_at: nowIso,
        });
      }
    }

    if (isAutoVerified) {
      return { success: true, auto_verified: true, status: 'approved' as const, message: '¡Identidad validada con éxito! Nivel 2 otorgado.' };
    } else {
      return { success: true, auto_verified: false, status: 'pending' as const, message: 'Tus documentos fueron recibidos correctamente. Quedaron registrados y enviados a revisión para verificación por parte del equipo de administración.' };
    }
  };

  const deleteAccountAndProfile = async (personId: string): Promise<{ success: boolean; error?: string }> => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para eliminar cuenta o perfil de ${personId}.`);
      return { success: false, error: 'No autorizado para eliminar esta cuenta.' };
    }

    const targetPerson = stateRef.current.persons.find((p) => p.id === personId);
    const targetAuthId = targetPerson?.auth_user_id;

    if (isSupabaseConfigured()) {
      const serverRes = await deleteAccountViaServer(personId);
      if (!serverRes.success && !serverRes.serverUnreachable) {
        return { success: false, error: serverRes.error || 'No se pudo eliminar la cuenta en el servidor.' };
      }
      if (serverRes.serverUnreachable) {
        await deletePersonFromSupabase(personId);
      }
    }

    signOutOAuth().catch((err) => console.warn('[Auth] SignOut OAuth warning:', err));
    removeRegisteredIdentity(personId);
    clearPendingEmailConfirmation();

    setState((prev) => {
      const filteredPersons = prev.persons.filter((p) => p.id !== personId);
      const filteredRoleIds = prev.roles.filter((r) => r.person_id === personId).map((r) => r.id);
      const filteredRoles = prev.roles.filter((r) => r.person_id !== personId);
      const filteredSchedules = prev.workSchedules.filter((ws) => !filteredRoleIds.includes(ws.role_id));
      const filteredIdentities = prev.personIdentities.filter((pi) => pi.person_id !== personId);
      const filteredEmails = prev.personEmails.filter((pe) => pe.person_id !== personId);
      const filteredCreds = prev.credentials.filter((c) => c.person_id !== personId);
      const filteredAppointments = prev.appointments.filter(
        (a) => a.professional_person_id !== personId && a.requester_person_id !== personId
      );
      const filteredDocs = prev.personVerificationDocs.filter((d) => d.person_id !== personId);
      const filteredMetrics = prev.roleMetrics.filter((rm) => rm.person_id !== personId);
      const filteredConnections = (prev.connections || []).filter(
        (c) =>
          c.user_id !== personId &&
          c.person_id !== personId &&
          !(targetAuthId && c.user_id === targetAuthId)
      );

      return {
        ...prev,
        persons: filteredPersons,
        roles: filteredRoles,
        workSchedules: filteredSchedules,
        personIdentities: filteredIdentities,
        personEmails: filteredEmails,
        credentials: filteredCreds,
        appointments: filteredAppointments,
        personVerificationDocs: filteredDocs,
        roleMetrics: filteredMetrics,
        connections: filteredConnections,
        currentUser: {
          id: 'guest_user',
          auth_user_id: 'user_guest',
          email: '',
          name: 'Invitado',
          role: 'guest',
          person_id: undefined,
        },
      };
    });

    return { success: true };
  };


  const updateAppointmentsEnabled = (personId: string, enabled: boolean) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar habilitación de turnos de ${personId}.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) =>
        p.id === personId
          ? {
              ...p,
              allow_appointments: enabled,
              updated_at: new Date().toISOString(),
            }
          : p
      ),
    }));
  };

  const updateIdentityFields = async (personId: string, data: { tax_id?: string; tax_id_is_public?: boolean; license_number?: string; license_number_is_public?: boolean; birthday?: string }) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar campos de identidad de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const currentIdentity = refreshed.personIdentities.find((pi) => pi.person_id === personId);
    if (!currentIdentity) return;
    const rawLicense = data.license_number !== undefined ? data.license_number.trim() : undefined;
    const licenseHash = rawLicense
      ? await hashIdentitySha256(rawLicense)
      : currentIdentity.license_number_hash;
    const updatedIdentity: PersonIdentity = {
      ...currentIdentity,
      // tax_id (CUIT/CUIL) is read from the DNI by the user and saved here;
      // the public profile only exposes it when tax_id_is_public is true.
      tax_id_raw: data.tax_id !== undefined ? data.tax_id.trim() || null : currentIdentity.tax_id_raw,
      tax_id_is_public: data.tax_id_is_public !== undefined ? data.tax_id_is_public : currentIdentity.tax_id_is_public,
      license_number_raw: rawLicense !== undefined ? rawLicense : currentIdentity.license_number_raw,
      license_number_hash: licenseHash,
      license_number_is_public: data.license_number_is_public !== undefined ? data.license_number_is_public : currentIdentity.license_number_is_public,
      birthday: data.birthday !== undefined ? data.birthday : currentIdentity.birthday,
      updated_at: new Date().toISOString(),
    };
    const nextState: AppState = {
      ...stateRef.current,
      personIdentities: stateRef.current.personIdentities.map((pi) => (pi.person_id === personId ? updatedIdentity : pi)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (isSupabaseConfigured()) {
      await persistPersonIdentity(updatedIdentity);
    }
  };

  const updatePhones = (personId: string, phones: PhoneEntry[]) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar teléfonos de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const updatedPerson: Person = { ...target, phones, updated_at: new Date().toISOString() };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const updateAddresses = (personId: string, homeAddress?: AddressEntry, workAddress?: AddressEntry) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar direcciones de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const updatedPerson: Person = {
      ...target,
      home_address: homeAddress !== undefined ? homeAddress : target.home_address,
      work_address: workAddress !== undefined ? workAddress : target.work_address,
      updated_at: new Date().toISOString(),
    };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const updateSocialLinks = (personId: string, socialLinks: any) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar redes sociales de ${personId}.`);
      return;
    }
    const refreshed = stateRef.current;
    const target = refreshed.persons.find((p) => p.id === personId);
    if (!target) return;
    const updatedPerson: Person = { ...target, social_links: socialLinks, updated_at: new Date().toISOString() };
    const nextState: AppState = {
      ...refreshed,
      persons: refreshed.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const updateProfileWidgets = (personId: string, widgets: ProfileWidgetConfig[]) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar widgets o apariencia de ${personId}.`);
      return;
    }
    const targetPerson = state.persons.find((p) => p.id === personId);
    if (!isAdmin && (targetPerson?.plan || 'free') !== 'premium') {
      console.warn(`[Premium] Bloqueado: La personalización de widgets requiere plan Premium (${personId}).`);
      return;
    }
    const updatedPerson: Person = {
      ...targetPerson,
      widget_layout: widgets,
      updated_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    }));
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const resetProfileWidgets = (personId: string) => {
    if (!isAuthorizedForPerson(personId)) {
      console.warn(`[Security] Bloqueado: No autorizado para restablecer widgets de ${personId}.`);
      return;
    }
    const targetPerson = state.persons.find((p) => p.id === personId);
    if (!isAdmin && (targetPerson?.plan || 'free') !== 'premium') {
      console.warn(`[Premium] Bloqueado: El restablecimiento de widgets requiere plan Premium (${personId}).`);
      return;
    }
    if (!targetPerson) return;
    const updatedPerson: Person = { ...targetPerson, widget_layout: undefined, updated_at: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) => (p.id === personId ? updatedPerson : p)),
    }));
    if (isSupabaseConfigured()) {
      void persistPerson(updatedPerson);
    }
  };

  const {
    createPlaceAndRole,
    createRoleForExistingPlace,
    searchGooglePlaces,
    syncGooglePlace,
    unlinkGooglePlace,
    isPlaceOwner,
    canManagePlaceGoogleSync,
    upgradeCurrentUserToPro,
    requestPremium,
    approvePremiumRequest,
    rejectPremiumRequest,
    claimPlace,
    updatePlace,
    deactivateRole,
    addWorkSchedule,
    deleteWorkSchedule,
    addCredential,
    updateCredential,
    attachCredentialDocument,
    deleteCredential,
    reorderCredentials,
    isFollowingPerson,
    toggleFollowPerson,
    unfollowPerson,
    updateConnectionNotes,
    getFollowedConnections,
  } = createPlacesCredentialsConnectionsActions({
    state,
    stateRef,
    setState,
    isAdmin,
    isAuthorizedForPerson,
    grantPlanManual: (personId, newPlan, expiresAt) => grantPlanManual(personId, newPlan, expiresAt),
  });

  const matchesCredentialForDoc = (cred: Credential, doc: PersonVerificationDoc): boolean => {
    const metaCredId = (doc.extracted_metadata as Record<string, unknown> | null | undefined)?.credential_id;
    if (typeof metaCredId === 'string' && cred.id === metaCredId) return true;
    return Boolean(cred.file_url && doc.file_url && cred.file_url === doc.file_url);
  };

  // Admin Actions
  const reviewVerificationDoc = (docId: string, decision: 'approved' | 'rejected', reason?: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (reviewVerificationDoc).');
      return;
    }
    setState((prev) => {
      const targetDoc = prev.personVerificationDocs.find((d) => d.id === docId);
      const updatedDocs = prev.personVerificationDocs.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              status: decision,
              rejection_reason: reason,
              reviewed_by: state.currentUser.id,
              reviewed_at: new Date().toISOString(),
            }
          : doc
      );
      const updatedCreds =
        decision === 'rejected' && targetDoc?.document_type === 'license_or_degree'
          ? prev.credentials.map((c) =>
              matchesCredentialForDoc(c, targetDoc) ? { ...c, verification_status: 'unverified' as const } : c
            )
          : prev.credentials;
      return {
        ...prev,
        credentials: updatedCreds,
        personVerificationDocs: updatedDocs,
      };
    });
    if (decision === 'rejected') {
      runAdminAction('reject_doc', { docId, reason }).catch(() => undefined);
    }
  };

  const approvePersonDoc = (docId: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (approvePersonDoc).');
      return;
    }
    setState((prev) => {
      const targetDoc = prev.personVerificationDocs.find((d) => d.id === docId);
      if (!targetDoc) return prev;

      const updatedDocs = prev.personVerificationDocs.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              status: 'approved' as const,
              reviewed_by: state.currentUser.id,
              reviewed_at: new Date().toISOString(),
            }
          : doc
      );

      const isDniDoc = targetDoc.document_type === 'id_front' || targetDoc.document_type === 'id_back';
      const approvedTypes = new Set(
        updatedDocs
          .filter((d) => d.person_id === targetDoc.person_id && d.status === 'approved')
          .map((d) => d.document_type)
      );
      const bothDniApproved = approvedTypes.has('id_front') && approvedTypes.has('id_back');

      // Upgrade person to verification_level: 2 ONLY when both DNI sides are approved
      const updatedPersons =
        isDniDoc && bothDniApproved
          ? prev.persons.map((p) =>
              p.id === targetDoc.person_id
                ? {
                    ...p,
                    verification_level: (2 as const),
                    updated_at: new Date().toISOString(),
                  }
                : p
            )
          : prev.persons;

      // Update matching credential only for license_or_degree documents
      const updatedCreds =
        targetDoc.document_type === 'license_or_degree'
          ? prev.credentials.map((c) =>
              matchesCredentialForDoc(c, targetDoc)
                ? { ...c, verification_status: 'verified' as const, is_visible: true }
                : c
            )
          : prev.credentials;

      return {
        ...prev,
        persons: updatedPersons,
        credentials: updatedCreds,
        personVerificationDocs: updatedDocs,
      };
    });
    runAdminAction('approve_doc', { docId }).catch(() => undefined);
  };

  // Mirrors the REAL verification-docs queue (all users) from the server into
  // state. The client anon role is RLS-scoped to the owner, so the admin queue
  // must be fetched through the service role proxy.
  const refreshAdminVerifications = async () => {
    if (!isAdmin) return;
    const res = await adminListVerifications();
    if (!res.success || !res.docs) return;
    const docs = (res.docs as unknown) as PersonVerificationDoc[];
    setState((prev: AppState) => ({
      ...prev,
      persons: mergeAdminSnapshotRows(prev.persons, res.persons, (p) => p.id),
      personIdentities: mergeAdminSnapshotRows(
        prev.personIdentities,
        res.identities,
        (i) => i.person_id,
        'person_id'
      ),
      credentials: mergeAdminSnapshotRows(prev.credentials, res.credentials, (c) => c.id),
      personVerificationDocs: docs,
    }));
  };

  const rejectPersonDoc = (docId: string, reason?: string) => {
    reviewVerificationDoc(docId, 'rejected', reason);
  };

  const confirmVerificationLevel2 = (personId: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (confirmVerificationLevel2).');
      return { success: false, error: 'No autorizado.' };
    }
    // Check if the 2 identity documents (id_front, id_back) are approved
    const personDocs = state.personVerificationDocs.filter((d) => d.person_id === personId);
    const approvedDocs = personDocs.filter(
      (d) => d.status === 'approved' && (d.document_type === 'id_front' || d.document_type === 'id_back')
    );

    if (approvedDocs.length < 2) {
      return { success: false, error: 'Se requiere la aprobación del frente y dorso del DNI antes de otorgar el Nivel 2.' };
    }

    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) =>
        p.id === personId
          ? {
              ...p,
              verification_level: 2,
              updated_at: new Date().toISOString(),
            }
          : p
      ),
    }));
    runAdminAction('confirm_level2', { personId }).catch(() => undefined);

    return { success: true };
  };

  const reviewPlaceVerification = (verifId: string, decision: 'approved' | 'rejected', scoreAwarded: number) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (reviewPlaceVerification).');
      return;
    }
    const verif = state.placeVerifications.find((pv) => pv.id === verifId);
    if (!verif) return;

    setState((prev) => ({
      ...prev,
      placeVerifications: prev.placeVerifications.map((pv) =>
        pv.id === verifId
          ? {
              ...pv,
              status: decision,
              score_awarded: decision === 'approved' ? scoreAwarded : 0,
              reviewed_by: state.currentUser.id,
              reviewed_at: new Date().toISOString(),
            }
          : pv
      ),
      places:
        decision === 'approved'
          ? prev.places.map((pl) =>
              pl.id === verif.place_id
                ? { ...pl, verification_score: pl.verification_score + scoreAwarded, updated_at: new Date().toISOString() }
                : pl
            )
          : prev.places,
    }));
    if (decision === 'approved') {
      runAdminAction('approve_place_verification', { verificationId: verifId }).catch(() => undefined);
    } else {
      runAdminAction('reject_place_verification', { verificationId: verifId }).catch(() => undefined);
    }
  };

  const approvePlaceVerification = (verifId: string, scoreAwarded: number = 25) => {
    reviewPlaceVerification(verifId, 'approved', scoreAwarded);
  };

  const submitPlaceVerification = (placeId: string): { success: boolean; error?: string } => {
    const personId = state.currentUser.person_id;
    if (!personId) return { success: false, error: 'Debes iniciar sesión para solicitar la verificación.' };
    const place = state.places.find((p) => p.id === placeId);
    if (!place) return { success: false, error: 'Establecimiento no encontrado.' };
    if (!isPlaceOwner(place, personId)) {
      return { success: false, error: 'No sos dueño de este establecimiento.' };
    }
    const existingPending = (state.placeVerifications || []).find((pv) => pv.place_id === placeId && pv.status === 'pending');
    if (existingPending) {
      return { success: false, error: 'Este establecimiento ya tiene una verificación en revisión.' };
    }
    const existingApproved = (state.placeVerifications || []).find((pv) => pv.place_id === placeId && pv.status === 'approved');
    if (existingApproved) {
      return { success: false, error: 'Este establecimiento ya fue verificado.' };
    }

    const newVerif: PlaceVerification = {
      id: `plv_${Date.now()}_${secureId('pv_')}`,
      place_id: placeId,
      document_type: 'Habilitación Comercial',
      file_url: place.website || '',
      status: 'pending',
      score_awarded: 25,
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      placeVerifications: [newVerif, ...(prev.placeVerifications || [])],
    }));

    persistPlaceVerification(newVerif);

    return { success: true };
  };

  // Mirrors the REAL cross-user place-verification queue from the server.
  // place_verifications RLS is owner-only, so the admin list must come through
  // the service-role proxy (same reason as refreshAdminVerifications).
  const refreshAdminPlaceVerifications = async () => {
    if (!isAdmin) return;
    const res = await adminListPlaceVerifications();
    if (!res.success || !res.placeVerifications) return;
    setState((prev: AppState) => ({
      ...prev,
      places: mergeAdminSnapshotRows(prev.places, res.places, (p) => p.id),
      placeVerifications: res.placeVerifications as unknown as PlaceVerification[],
    }));
  };

  const refreshAdminPremiumRequests = async () => {
    if (!isAdmin) return;
    const res = await adminListPremiumRequests();
    if (!res.success || !res.premiumRequests) return;
    setState((prev: AppState) => ({
      ...prev,
      persons: mergeAdminSnapshotRows(prev.persons, res.persons, (p) => p.id),
      premiumRequests: res.premiumRequests as unknown as PremiumRequest[],
    }));
  };

  const refreshAdminDisputes = async () => {
    if (!isAdmin) return;
    const res = await adminListDisputes();
    if (!res.success || !res.disputes) return;
    setState((prev: AppState) => ({
      ...prev,
      persons: mergeAdminSnapshotRows(prev.persons, res.persons, (p) => p.id),
      profileDisputes: res.disputes as unknown as ProfileDispute[],
      disputeAuditLogs: (res.auditLogs as unknown as DisputeAuditLog[]) || prev.disputeAuditLogs,
    }));
  };

  const refreshAdminDeletionRequests = async () => {
    if (!isAdmin) return;
    const res = await adminListDeletionRequests();
    if (!res.success || !res.deletionRequests) return;
    setState((prev) => ({
      ...prev,
      privacyDeletionRequests: res.deletionRequests as unknown as PrivacyDeletionRequest[],
    }));
  };

  const resolvePrivacyDeletionRequest = async (
    requestId: string,
    decision: 'approve' | 'reject',
    adminNotes?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isAdmin) return { success: false, error: 'No autorizado.' };
    const reqItem = (stateRef.current.privacyDeletionRequests || []).find((r) => r.id === requestId);
    const res = await runAdminAction('resolve_deletion_request', { requestId, decision, adminNotes });
    if (!res.success) return { success: false, error: res.error || 'No se pudo resolver la solicitud.' };

    const nowIso = new Date().toISOString();
    const deletedPersonId = decision === 'approve' ? reqItem?.target_person_id : undefined;
    setState((prev) => ({
      ...prev,
      persons: deletedPersonId ? prev.persons.filter((p) => p.id !== deletedPersonId) : prev.persons,
      privacyDeletionRequests: (prev.privacyDeletionRequests || []).map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: decision === 'approve' ? 'approved_deleted' : 'rejected',
              resolved_by: prev.currentUser.email || 'admin@recommend.ar',
              resolved_at: nowIso,
              admin_notes: adminNotes || null,
            }
          : r
      ),
    }));
    return { success: true };
  };

  const approveProfession = (professionId: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (approveProfession).');
      return;
    }
    setState((prev) => ({
      ...prev,
      professions: prev.professions.map((prof) =>
        prof.id === professionId ? { ...prof, status: 'active' } : prof
      ),
    }));
    runAdminAction('approve_profession', { professionId }).catch(() => undefined);
  };

  const mergeProfession = (pendingId: string, targetId: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (mergeProfession).');
      return;
    }
    setState((prev) => ({
      ...prev,
      professions: prev.professions.filter((p) => p.id !== pendingId),
      roles: prev.roles.map((r) => (r.profession_id === pendingId ? { ...r, profession_id: targetId } : r)),
      persons: prev.persons.map((p) => ({
        ...p,
        declared_professions: p.declared_professions.map((dp) => (dp === pendingId ? targetId : dp)),
      })),
    }));
    runAdminAction('merge_profession', { pendingId, targetId }).catch(() => undefined);
  };

  const grantPlanManual = (personId: string, newPlan: Plan, expiresAt: string | null) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (grantPlanManual).');
      return;
    }
    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) =>
        p.id === personId
          ? {
              ...p,
              plan: newPlan,
              plan_expires_at: expiresAt,
              updated_at: new Date().toISOString(),
            }
          : p
      ),
    }));
    runAdminAction('update_plan', { personId, plan: newPlan, planExpiresAt: expiresAt }).catch(() => undefined);
  };

  const updatePersonPlan = (personId: string, newPlan: Plan) => {
    grantPlanManual(personId, newPlan, null);
  };

  const unblockClaim = (personId: string) => {
    if (!isAdmin) {
      console.warn('[Security] Admin action blocked (unblockClaim).');
      return;
    }
    setState((prev) => ({
      ...prev,
      claimAttempts: [
        ...prev.claimAttempts,
        {
          id: `ca_${Date.now()}`,
          person_id: personId,
          ip_address: '127.0.0.1',
          status: 'success',
          failure_reason: 'unblocked_by_admin',
          attempted_at: new Date().toISOString(),
        },
      ],
    }));
  };

  // Helper getters
  const {
    getPersonBySlug,
    getPlaceBySlug,
    getRolesByPerson,
    getCredentialsByPerson,
    getMetricsForPerson,
    getPersonGlobalTrust,
  } = createEntitySelectors(state);

  return (
    <AppContext.Provider
      value={{
        state,
        isHydrating,
        ensurePersonHydrated,
        ensurePlaceHydrated,
        searchRemoteDirectory,
        currentUser: state.currentUser,
        currentPerson,
        isAdmin,
        setCurrentUser,
        authModal,
        openAuthModal,
        closeAuthModal,
        loginUser,
        logoutUser,
        resendEmailConfirmation,
        loginWithGoogle,
        loginWithLinkedIn,
        resetAllData,
        submitEndorsement,
        hasAlreadyEndorsed,
        evaluationRequests: state.evaluationRequests || [],
        createEvaluationRequest,
        confirmEvaluationRequest,
        declineEvaluationRequest,
        getEvaluationEligibility,
        createAppointmentRequest,
        approveAppointment,
        rejectAppointment,
        rescheduleAppointment,
        cancelAppointment,
        hasActiveAppointmentWithProfessional,
        getAppointmentsForProfessional,
        getAppointmentsForRequester,
        blockedAvailabilities: state.blockedAvailabilities || [],
        addBlockedAvailability,
        removeBlockedAvailability,
        checkDateAvailability,
        quoteRequests: state.quoteRequests || [],
        createQuoteRequest,
        answerQuoteRequestWithProforma,
        rejectQuoteRequest,
        acceptQuoteProforma,
        updateQuoteRequestsEnabled,
        getQuoteRequestsForProfessional,
        getQuoteRequestsForRequester,
        registerUser,
        verifyClaimIdentity,
        verifyClaimOtp,
        resendClaimOtp,
        completeClaimWithEmail,
        profileDisputes: state.profileDisputes || [],
        disputeAuditLogs: state.disputeAuditLogs || [],
        getDisputeEligibility,
        getPendingDisputeForClaimant,
        submitProfileDispute,
        resolveProfileDispute,
        registerNewProfessional,
        isAuthorizedForPerson,
        updateBasicInfo,
        updateProfileVisibility,
        submitIdentityVerification,
        deleteAccountAndProfile,
        updateAppointmentsEnabled,
        updateIdentityFields,
        updatePhones,
        updateAddresses,
        updateSocialLinks,
        updateProfileWidgets,
        resetProfileWidgets,
        createPlaceAndRole,
        createRoleForExistingPlace,
        searchGooglePlaces,
        syncGooglePlace,
        unlinkGooglePlace,
        isPlaceOwner,
        canManagePlaceGoogleSync,
        updatePlace,
        claimPlace,
        upgradeCurrentUserToPro,
        premiumRequests: state.premiumRequests || [],
        requestPremium,
        approvePremiumRequest,
        rejectPremiumRequest,
        deactivateRole,
        addWorkSchedule,
        deleteWorkSchedule,
        addCredential,
        updateCredential,
        attachCredentialDocument,
        deleteCredential,
        reorderCredentials,
        toggleFollowPerson,
        isFollowingPerson,
        getFollowedConnections,
        unfollowPerson,
        updateConnectionNotes,
        reviewVerificationDoc,
        approvePersonDoc,
        rejectPersonDoc,
        confirmVerificationLevel2,
        refreshAdminVerifications,
        reviewPlaceVerification,
        approvePlaceVerification,
        submitPlaceVerification,
        refreshAdminPlaceVerifications,
        approveProfession,
        mergeProfession,
        grantPlanManual,
        updatePersonPlan,
        unblockClaim,
        privacyDeletionRequests: state.privacyDeletionRequests || [],
        refreshAdminPremiumRequests,
        refreshAdminDisputes,
        refreshAdminDeletionRequests,
        resolvePrivacyDeletionRequest,
        getPersonBySlug,
        getPlaceBySlug,
        getRolesByPerson,
        getCredentialsByPerson,
        getMetricsForPerson,
        getPersonGlobalTrust,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
