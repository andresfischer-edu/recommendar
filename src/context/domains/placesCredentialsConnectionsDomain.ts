import type React from 'react';
import { AppState, saveState, secureId } from '../../lib/storage';
import {
  persistPlace,
  persistRole,
  persistCredential,
  deleteCredential as deleteSupabaseCredential,
  persistUserConnection,
  deleteUserConnection as deleteSupabaseConnection,
  persistVerificationDoc,
  persistPremiumRequest,
  uploadPrivateDocAsset,
} from '../../lib/supabaseService';
import { runAdminAction } from '../../lib/adminAuth';
import type {
  Credential,
  GooglePlaceSyncData,
  PersonVerificationDoc,
  Place,
  Plan,
  PremiumRequest,
  Role,
  UserConnection,
  WorkSchedule,
} from '../../types';

export interface PlacesCredentialsConnectionsDeps {
  state: AppState;
  stateRef: React.MutableRefObject<AppState>;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  isAdmin: boolean;
  isAuthorizedForPerson: (personId?: string) => boolean;
  grantPlanManual: (personId: string, newPlan: Plan, expiresAt: string | null) => void;
}

export function createPlacesCredentialsConnectionsActions({
  state,
  stateRef,
  setState,
  isAdmin,
  isAuthorizedForPerson,
  grantPlanManual,
}: PlacesCredentialsConnectionsDeps) {
  // Roles & Places
  const createPlaceAndRole = (data: {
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
  }) => {
    const personId = state.currentUser.person_id;
    if (!personId) return { success: false };

    const placeSlug = data.place_name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-');

    const newPlaceId = `pl_${Date.now()}`;
    const newPlace: Place = {
      id: newPlaceId,
      name: data.place_name,
      slug: `${placeSlug}-${secureId('u_')}`,
      type: data.place_type,
      status: 'active',
      street: data.street,
      city_id: data.city_id,
      province_id: 'p_mis',
      country_id: 'c_ar',
      phone: data.phone,
      website: data.website || '',
      verification_score: 0,
      needs_review: false,
      health_coverages: data.health_coverages,
      created_by_person_id: personId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const newRoleId = `role_${Date.now()}`;
    const newRole: Role = {
      id: newRoleId,
      person_id: personId,
      place_id: newPlaceId,
      profession_id: data.profession_id,
      is_active: true,
      charge_type: data.charge_type,
      custom_title: data.custom_title,
      slot_duration_minutes: data.slot_duration_minutes,
      timezone: data.timezone,
      payment_methods: data.payment_methods,
      health_coverages: data.health_coverages,
      specialties: data.specialties,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      places: [newPlace, ...prev.places],
      roles: [newRole, ...prev.roles],
    }));

    persistPlace(newPlace);
    persistRole(newRole);

    return { success: true, roleId: newRoleId };
  };

  const createRoleForExistingPlace = (data: {
    place_id: string;
    profession_id: string;
    charge_type: any;
    custom_title?: string;
    slot_duration_minutes: number;
    timezone: string;
    payment_methods: any[];
    health_coverages: string[];
    specialties: string[];
  }) => {
    const personId = state.currentUser.person_id;
    if (!personId) return { success: false };

    const newRoleId = `role_${Date.now()}`;
    const newRole: Role = {
      id: newRoleId,
      person_id: personId,
      place_id: data.place_id,
      profession_id: data.profession_id,
      is_active: true,
      charge_type: data.charge_type,
      custom_title: data.custom_title,
      slot_duration_minutes: data.slot_duration_minutes,
      timezone: data.timezone,
      payment_methods: data.payment_methods,
      health_coverages: data.health_coverages,
      specialties: data.specialties,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      roles: [newRole, ...prev.roles],
    }));

    persistRole(newRole);

    return { success: true, roleId: newRoleId };
  };

  // Google Places API Integration
  const searchGooglePlaces = async (query: string) => {
    try {
      const res = await fetch('/api/places/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          error: data.error || 'Servicio no disponible',
        };
      }
      return { success: true, places: data.places || [] };
    } catch {
      return { success: false, error: 'Servicio no disponible' };
    }
  };

  const syncGooglePlace = async (placeId: string, googlePlaceId: string) => {
    try {
      const res = await fetch('/api/places/details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placeId: googlePlaceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          error: data.error || 'Servicio no disponible',
        };
      }

      const googlePlaceData: GooglePlaceSyncData = data.placeData;

      setState((prev) => {
        const updatedPlaces = prev.places.map((pl) => {
          if (pl.id === placeId) {
            const updated: Place = {
              ...pl,
              google_place: googlePlaceData,
              updated_at: new Date().toISOString(),
            };
            persistPlace(updated);
            return updated;
          }
          return pl;
        });
        return {
          ...prev,
          places: updatedPlaces,
        };
      });

      return { success: true, data: googlePlaceData };
    } catch {
      return { success: false, error: 'Servicio no disponible' };
    }
  };

  const unlinkGooglePlace = (placeId: string) => {
    setState((prev) => {
      const updatedPlaces = prev.places.map((pl) => {
        if (pl.id === placeId) {
          const updated: Place = {
            ...pl,
            google_place: null,
            updated_at: new Date().toISOString(),
          };
          persistPlace(updated);
          return updated;
        }
        return pl;
      });
      return {
        ...prev,
        places: updatedPlaces,
      };
    });
  };

  const isPlaceOwner = (place: Place, personId?: string): boolean => {
    const targetId = personId || state.currentUser.person_id;
    if (!targetId) return false;
    if (place.owner_person_id === targetId) return true;
    if (place.claimed_by_person_id === targetId) return true;
    if (place.created_by_person_id === targetId) return true;
    return state.roles.some(
      (r) =>
        r.place_id === place.id &&
        r.person_id === targetId &&
        r.charge_type === 'owner' &&
        r.is_active
    );
  };

  const canManagePlaceGoogleSync = (place: Place): boolean => {
    if (isAdmin) return true;
    if (!state.currentUser.person_id) return false;
    return isPlaceOwner(place, state.currentUser.person_id);
  };

  const upgradeCurrentUserToPro = () => {
    const personId = state.currentUser.person_id;
    if (!personId) return;
    grantPlanManual(personId, 'pro', null);
  };

  // Premium Plan Requests
  const requestPremium = (notes?: string): { success: boolean; error?: string } => {
    const personId = state.currentUser.person_id;
    if (!personId) {
      return { success: false, error: 'Debes iniciar sesión para solicitar el plan Premium.' };
    }

    const existingPending = (state.premiumRequests || []).find(
      (r) => r.person_id === personId && r.status === 'pending'
    );
    if (existingPending) {
      return { success: false, error: 'Ya tienes una solicitud de Premium pendiente de revisión.' };
    }

    const currentPerson = state.persons.find((p) => p.id === personId);
    if (currentPerson?.plan === 'premium') {
      return {
        success: false,
        error: 'Ya disfrutas del plan Premium. No es necesario solicitarlo nuevamente.',
      };
    }

    const newRequest: PremiumRequest = {
      id: `prem_req_${Date.now()}_${secureId('pr_')}`,
      person_id: personId,
      requester_name: currentPerson
        ? `${currentPerson.first_name} ${currentPerson.last_name}`.trim()
        : state.currentUser.name,
      notes: notes?.trim() || undefined,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      premiumRequests: [newRequest, ...(prev.premiumRequests || [])],
    }));

    persistPremiumRequest(newRequest);

    return { success: true };
  };

  const approvePremiumRequest = (id: string): { success: boolean; error?: string } => {
    if (!isAdmin) return { success: false, error: 'Acción exclusiva de administración.' };

    const req = (state.premiumRequests || []).find((r) => r.id === id);
    if (!req) return { success: false, error: 'Solicitud no encontrada.' };

    const nowIso = new Date().toISOString();
    const updatedReq: PremiumRequest = {
      ...req,
      status: 'approved',
      reviewed_by: state.currentUser.auth_user_id || state.currentUser.id,
      reviewed_at: nowIso,
    };

    setState((prev) => ({
      ...prev,
      persons: prev.persons.map((p) =>
        p.id === req.person_id ? { ...p, plan: 'premium', updated_at: nowIso } : p
      ),
      premiumRequests: (prev.premiumRequests || []).map((r) => (r.id === id ? updatedReq : r)),
    }));

    runAdminAction('approve_premium_request', { requestId: id }).catch(() => undefined);

    return { success: true };
  };

  const rejectPremiumRequest = (id: string): { success: boolean; error?: string } => {
    if (!isAdmin) return { success: false, error: 'Acción exclusiva de administración.' };

    const req = (state.premiumRequests || []).find((r) => r.id === id);
    if (!req) return { success: false, error: 'Solicitud no encontrada.' };

    const updatedReq: PremiumRequest = {
      ...req,
      status: 'rejected',
      reviewed_by: state.currentUser.auth_user_id || state.currentUser.id,
      reviewed_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      premiumRequests: (prev.premiumRequests || []).map((r) => (r.id === id ? updatedReq : r)),
    }));

    runAdminAction('reject_premium_request', { requestId: id }).catch(() => undefined);

    return { success: true };
  };

  const claimPlace = (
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
  ) => {
    const personId = state.currentUser.person_id;
    if (!personId) {
      return { success: false, error: 'Debes iniciar sesión para reclamar este establecimiento.' };
    }

    const currentPerson = state.persons.find((p) => p.id === personId);
    if ((currentPerson?.plan || 'free') !== 'premium' && !isAdmin) {
      return { success: false, error: 'Reclamar un lugar requiere el plan Premium.' };
    }

    const targetPlace = state.places.find((p) => p.id === placeId);
    if (!targetPlace) {
      return { success: false, error: 'Establecimiento no encontrado.' };
    }

    const hasExistingOwnerRole = state.roles.some(
      (r) =>
        r.place_id === placeId &&
        r.charge_type === 'owner' &&
        r.is_active &&
        r.person_id !== personId
    );
    if (
      targetPlace.claim_status === 'claimed' ||
      targetPlace.claimed_at ||
      targetPlace.claimed_by_person_id ||
      targetPlace.owner_person_id ||
      hasExistingOwnerRole
    ) {
      return {
        success: false,
        error: 'Este establecimiento ya ha sido reclamado y verificado. No se puede volver a reclamar.',
      };
    }

    const personEmail = state.personEmails.find((e) => e.person_id === personId && e.is_primary)?.email;
    const personPhone = currentPerson?.phones?.[0]?.number || currentPerson?.phones?.[0]?.phone;
    const personIdentity = state.personIdentities.find((i) => i.person_id === personId);
    const cName =
      claimData?.claimant_name?.trim() ||
      (currentPerson
        ? `${currentPerson.first_name} ${currentPerson.last_name}`.trim()
        : state.currentUser.name || 'Titular');
    const cEmail = claimData?.claimant_email?.trim() || personEmail || state.currentUser.email || '';
    const cPhone = claimData?.claimant_phone?.trim() || personPhone || targetPlace.phone || '';
    const cDniCuit =
      claimData?.claimant_dni_cuit?.trim() ||
      personIdentity?.tax_id_raw ||
      personIdentity?.national_id_raw ||
      '';
    const cTitle = claimData?.claimant_role_title?.trim() || 'Propietario / Director';
    const cDocProof = claimData?.document_proof_type || 'declaracion_jurada';
    const cNotes = claimData?.notes?.trim() || '';

    const now = new Date().toISOString();
    const updatedPlace: Place = {
      ...targetPlace,
      owner_person_id: personId,
      claimed_by_person_id: personId,
      claimed_at: now,
      claim_status: 'claimed',
      verification_score: Math.max(targetPlace.verification_score, 85),
      claim_details: {
        claimant_name: cName,
        claimant_email: cEmail,
        claimant_phone: cPhone,
        claimant_dni_cuit: cDniCuit,
        claimant_role_title: cTitle,
        document_proof_type: cDocProof,
        notes: cNotes,
      },
      updated_at: now,
    };

    const existingRole = state.roles.find(
      (r) => r.place_id === placeId && r.person_id === personId
    );
    let updatedRoles = [...state.roles];

    if (existingRole) {
      updatedRoles = updatedRoles.map((r) =>
        r.id === existingRole.id
          ? {
              ...r,
              charge_type: 'owner',
              is_active: true,
              custom_title: cTitle || r.custom_title || 'Propietario / Director',
              updated_at: now,
            }
          : r
      );
      const roleToPersist = updatedRoles.find((r) => r.id === existingRole.id);
      if (roleToPersist) persistRole(roleToPersist);
    } else {
      const defaultProfId = currentPerson?.declared_professions?.[0] || 'prof_medico';
      const newRole: Role = {
        id: `role_${Date.now()}`,
        person_id: personId,
        place_id: placeId,
        profession_id: defaultProfId,
        is_active: true,
        charge_type: 'owner',
        custom_title: cTitle || 'Propietario / Director',
        slot_duration_minutes: 30,
        timezone: 'America/Argentina/Buenos_Aires',
        payment_methods: [{ type: 'efectivo' }, { type: 'transferencia' }],
        health_coverages: targetPlace.health_coverages || [],
        specialties: [],
        created_at: now,
        updated_at: now,
      };
      updatedRoles.unshift(newRole);
      persistRole(newRole);
    }

    persistPlace(updatedPlace);

    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === placeId ? updatedPlace : p)),
      roles: updatedRoles,
    }));

    return { success: true };
  };

  const updatePlace = (placeId: string, updates: Partial<Place>) => {
    const personId = state.currentUser.person_id;
    const targetPlace = state.places.find((p) => p.id === placeId);
    if (!targetPlace) {
      return { success: false, error: 'Establecimiento no encontrado.' };
    }

    if (!isAdmin && (!personId || !isPlaceOwner(targetPlace, personId))) {
      return {
        success: false,
        error: 'No tienes permisos de propietario para editar este establecimiento.',
      };
    }

    const now = new Date().toISOString();
    const updatedPlace: Place = {
      ...targetPlace,
      ...updates,
      id: targetPlace.id,
      updated_at: now,
    };

    persistPlace(updatedPlace);

    setState((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p.id === placeId ? updatedPlace : p)),
    }));

    return { success: true };
  };

  const deactivateRole = (roleId: string) => {
    const role = state.roles.find((r) => r.id === roleId);
    if (!role || !isAuthorizedForPerson(role.person_id)) {
      console.warn(`[Security] Bloqueado: No autorizado para alternar rol ${roleId}.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? { ...r, is_active: !r.is_active, updated_at: new Date().toISOString() }
          : r
      ),
    }));
  };

  // Work Schedules
  const addWorkSchedule = (data: {
    role_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
  }) => {
    const role = state.roles.find((r) => r.id === data.role_id);
    if (!role || !isAuthorizedForPerson(role.person_id)) {
      return {
        success: false,
        error: 'No tienes autorización para agregar horarios a este consultorio.',
      };
    }
    if (data.start_time >= data.end_time) {
      return { success: false, error: 'La hora de fin debe ser posterior a la de inicio.' };
    }

    const sameRoleSchedules = state.workSchedules.filter(
      (ws) => ws.role_id === data.role_id && ws.day_of_week === data.day_of_week
    );
    const hasSameRoleOverlap = sameRoleSchedules.some(
      (ws) =>
        (data.start_time >= ws.start_time && data.start_time < ws.end_time) ||
        (data.end_time > ws.start_time && data.end_time <= ws.end_time)
    );

    if (hasSameRoleOverlap) {
      return {
        success: false,
        error: 'Ya existe una franja horaria superpuesta en este mismo lugar para ese día.',
      };
    }

    const newSchedule: WorkSchedule = {
      id: `ws_${Date.now()}`,
      role_id: data.role_id,
      day_of_week: data.day_of_week,
      start_time: data.start_time,
      end_time: data.end_time,
      has_overlap: false,
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      workSchedules: [...prev.workSchedules, newSchedule],
    }));

    return { success: true };
  };

  const deleteWorkSchedule = (scheduleId: string) => {
    const schedule = state.workSchedules.find((ws) => ws.id === scheduleId);
    if (!schedule) return;
    const role = state.roles.find((r) => r.id === schedule.role_id);
    if (!role || !isAuthorizedForPerson(role.person_id)) {
      console.warn(
        `[Security] Bloqueado: No autorizado para eliminar franja horaria ${scheduleId}.`
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      workSchedules: prev.workSchedules.filter((ws) => ws.id !== scheduleId),
    }));
  };

  // Credentials
  const addCredential = (
    data: Omit<Credential, 'id' | 'created_at'> & {
      auto_verified?: boolean;
    }
  ) => {
    if (!isAuthorizedForPerson(data.person_id)) {
      console.warn(
        `[Security] Bloqueado: No autorizado para agregar credenciales a ${data.person_id}.`
      );
      return;
    }
    const isAutoVerified = data.auto_verified === true;
    const stamp = Date.now();
    const credId = `cred_${stamp}`;
    const docId = `pvd_${stamp}_cred`;
    const newCred: Credential = {
      ...data,
      id: credId,
      verification_status: isAutoVerified
        ? 'verified'
        : data.file_url
        ? 'pending'
        : 'unverified',
      created_at: new Date().toISOString(),
    };

    const newDocs: PersonVerificationDoc[] = [];
    if (data.file_url && !isAutoVerified) {
      newDocs.push({
        id: docId,
        person_id: data.person_id,
        document_type: 'license_or_degree',
        file_url: data.file_url,
        status: 'pending',
        extracted_metadata: {
          ...(data.extracted_metadata || {
            title: data.title,
            institution: data.institution,
            year: data.year,
          }),
          credential_id: credId,
        },
        created_at: new Date().toISOString(),
      });
    }

    setState((prev) => ({
      ...prev,
      credentials: [...prev.credentials, newCred],
      personVerificationDocs: [...prev.personVerificationDocs, ...newDocs],
    }));

    const isInlineAsset =
      typeof data.file_url === 'string' &&
      (data.file_url.startsWith('blob:') || data.file_url.startsWith('data:'));

    if (isInlineAsset && data.file_url) {
      void (async () => {
        const uploaded = await uploadPrivateDocAsset({
          personId: data.person_id,
          kind: 'credential_doc',
          subType: `cred_${credId}`,
          source: data.file_url!,
        });
        const resolvedUrl = uploaded?.url || data.file_url!;
        const finalCred: Credential = { ...newCred, file_url: resolvedUrl };
        const finalDoc: PersonVerificationDoc | undefined = newDocs[0]
          ? {
              ...newDocs[0],
              file_url: resolvedUrl,
              ...(uploaded?.previewUrl ? { preview_url: uploaded.previewUrl } : {}),
            }
          : undefined;
        setState((prev) => ({
          ...prev,
          credentials: prev.credentials.map((c) => (c.id === credId ? finalCred : c)),
          personVerificationDocs: finalDoc
            ? prev.personVerificationDocs.map((d) => (d.id === docId ? finalDoc : d))
            : prev.personVerificationDocs,
        }));
        await persistCredential(finalCred);
        if (finalDoc) await persistVerificationDoc(finalDoc);
      })();
    } else {
      persistCredential(newCred);
      if (newDocs[0]) persistVerificationDoc(newDocs[0]);
    }
  };

  const updateCredential = (id: string, data: Partial<Credential>) => {
    const cred = state.credentials.find((c) => c.id === id);
    if (!cred || !isAuthorizedForPerson(cred.person_id)) {
      console.warn(`[Security] Bloqueado: No autorizado para modificar credencial ${id}.`);
      return;
    }
    const updatedCred = { ...cred, ...data };
    setState((prev) => ({
      ...prev,
      credentials: prev.credentials.map((c) => (c.id === id ? updatedCred : c)),
    }));

    persistCredential(updatedCred);
  };

  const attachCredentialDocument = (
    id: string,
    changes: {
      file_url?: string;
      title?: string;
      institution?: string;
      extracted_metadata?: Record<string, any> | null;
    }
  ) => {
    const cred = state.credentials.find((c) => c.id === id);
    if (!cred || !isAuthorizedForPerson(cred.person_id)) {
      console.warn(
        `[Security] Bloqueado: No autorizado para adjuntar documento a credencial ${id}.`
      );
      return;
    }
    const rawUrl = changes.file_url || cred.file_url || '';
    const updatedCred: Credential = {
      ...cred,
      ...changes,
      file_url: rawUrl,
      verification_status: 'pending',
    };
    const docId = `pvd_${Date.now()}_${String(cred.id).slice(-6)}`;
    const newDoc: PersonVerificationDoc = {
      id: docId,
      person_id: cred.person_id,
      document_type: 'license_or_degree',
      file_url: rawUrl,
      status: 'pending',
      extracted_metadata: {
        ...(changes.extracted_metadata ||
          cred.extracted_metadata || {
            title: cred.title,
            institution: cred.institution,
            year: cred.year,
          }),
        credential_id: cred.id,
      },
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      credentials: prev.credentials.map((c) => (c.id === id ? updatedCred : c)),
      personVerificationDocs: [
        ...prev.personVerificationDocs.filter((d) => d.id !== docId),
        newDoc,
      ],
    }));

    const isInlineAsset = rawUrl.startsWith('blob:') || rawUrl.startsWith('data:');
    if (isInlineAsset) {
      void (async () => {
        const uploaded = await uploadPrivateDocAsset({
          personId: cred.person_id,
          kind: 'credential_doc',
          subType: `cred_${cred.id}`,
          source: rawUrl,
        });
        const resolvedUrl = uploaded?.url || rawUrl;
        const finalCred: Credential = { ...updatedCred, file_url: resolvedUrl };
        const finalDoc: PersonVerificationDoc = {
          ...newDoc,
          file_url: resolvedUrl,
          ...(uploaded?.previewUrl ? { preview_url: uploaded.previewUrl } : {}),
        };
        setState((prev) => ({
          ...prev,
          credentials: prev.credentials.map((c) => (c.id === id ? finalCred : c)),
          personVerificationDocs: prev.personVerificationDocs.map((d) =>
            d.id === docId ? finalDoc : d
          ),
        }));
        await persistCredential(finalCred);
        await persistVerificationDoc(finalDoc);
      })();
    } else {
      persistCredential(updatedCred);
      persistVerificationDoc(newDoc);
    }
  };

  const deleteCredential = (id: string) => {
    const cred = state.credentials.find((c) => c.id === id);
    if (!cred || !isAuthorizedForPerson(cred.person_id)) {
      console.warn(`[Security] Bloqueado: No autorizado para eliminar credencial ${id}.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      credentials: prev.credentials.filter((c) => c.id !== id),
    }));

    deleteSupabaseCredential(id);
  };

  const reorderCredentials = (orderedIds: string[]) => {
    const affected = state.credentials.filter((c) => orderedIds.includes(c.id));
    if (affected.some((c) => !isAuthorizedForPerson(c.person_id))) {
      console.warn(`[Security] Bloqueado: No autorizado para reordenar credenciales ajenas.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      credentials: prev.credentials.map((c) => {
        const idx = orderedIds.indexOf(c.id);
        return idx !== -1 ? { ...c, display_order: idx + 1 } : c;
      }),
    }));
  };

  // Connections / Following
  const isFollowingPerson = (personId: string) => {
    const currentUserId =
      state.currentUser.person_id || state.currentUser.id || state.currentUser.auth_user_id;
    return (state.connections || []).some(
      (c) =>
        (c.user_id === currentUserId ||
          c.user_id === state.currentUser.auth_user_id ||
          c.user_id === state.currentUser.person_id) &&
        c.person_id === personId
    );
  };

  const toggleFollowPerson = (personId: string, category: string = 'General') => {
    const refreshed = stateRef.current;
    if (refreshed.currentUser.role === 'guest') {
      return { isFollowing: false, message: 'Debes iniciar sesión para seguir profesionales.' };
    }
    const currentUserId =
      refreshed.currentUser.person_id ||
      refreshed.currentUser.id ||
      refreshed.currentUser.auth_user_id;
    if (currentUserId === personId) {
      return { isFollowing: false, message: 'No puedes seguirte a ti mismo.' };
    }
    const targetPerson = refreshed.persons.find((p) => p.id === personId);
    const targetName = targetPerson
      ? `${targetPerson.first_name} ${targetPerson.last_name}`
      : 'Profesional';

    const existingIndex = (refreshed.connections || []).findIndex(
      (c) =>
        (c.user_id === currentUserId ||
          c.user_id === refreshed.currentUser.auth_user_id ||
          c.user_id === refreshed.currentUser.person_id) &&
        c.person_id === personId
    );

    if (existingIndex >= 0) {
      const removed = (refreshed.connections || [])[existingIndex];
      setState((prev) => {
        const nextState = {
          ...prev,
          connections: prev.connections.filter((c) => c.id !== removed?.id),
        };
        saveState(nextState);
        return nextState;
      });
      if (removed) {
        deleteSupabaseConnection(removed.id);
      }
      return { isFollowing: false, message: `Has dejado de seguir a ${targetName}.` };
    } else {
      const newConnection: UserConnection = {
        id: `conn_${Date.now()}_${secureId('c_')}`,
        user_id: currentUserId,
        person_id: personId,
        created_at: new Date().toISOString(),
        category,
      };

      setState((prev) => {
        const nextState = {
          ...prev,
          connections: [newConnection, ...(prev.connections || [])],
        };
        saveState(nextState);
        return nextState;
      });
      persistUserConnection(newConnection);
      return {
        isFollowing: true,
        message: `¡Agregaste a ${targetName} a tu Directorio de Conexiones!`,
      };
    }
  };

  const unfollowPerson = (personId: string) => {
    const refreshed = stateRef.current;
    const currentUserId =
      refreshed.currentUser.person_id ||
      refreshed.currentUser.id ||
      refreshed.currentUser.auth_user_id;
    const connsToDelete = (refreshed.connections || []).filter(
      (c) =>
        (c.user_id === currentUserId ||
          c.user_id === refreshed.currentUser.auth_user_id ||
          c.user_id === refreshed.currentUser.person_id) &&
        c.person_id === personId
    );
    setState((prev) => {
      const nextState = {
        ...prev,
        connections: (prev.connections || []).filter(
          (c) =>
            !(
              (c.user_id === currentUserId ||
                c.user_id === prev.currentUser.auth_user_id ||
                c.user_id === prev.currentUser.person_id) &&
              c.person_id === personId
            )
        ),
      };
      saveState(nextState);
      return nextState;
    });
    connsToDelete.forEach((c) => deleteSupabaseConnection(c.id));
  };

  const updateConnectionNotes = (connectionId: string, notes: string, category?: string) => {
    const refreshed = stateRef.current;
    const targetConn = (refreshed.connections || []).find((c) => c.id === connectionId);
    const updatedConn: UserConnection | undefined = targetConn
      ? {
          ...targetConn,
          notes,
          category: category !== undefined ? category : targetConn.category,
        }
      : undefined;
    setState((prev) => {
      const nextState = {
        ...prev,
        connections: (prev.connections || []).map((c) =>
          c.id === connectionId && updatedConn ? updatedConn : c
        ),
      };
      saveState(nextState);
      return nextState;
    });
    if (updatedConn) {
      persistUserConnection(updatedConn);
    }
  };

  const getFollowedConnections = (userId?: string) => {
    const targetUserId =
      userId ||
      state.currentUser.person_id ||
      state.currentUser.id ||
      state.currentUser.auth_user_id;
    const userConns = (state.connections || []).filter(
      (c) =>
        c.user_id === targetUserId ||
        c.user_id === state.currentUser.auth_user_id ||
        c.user_id === state.currentUser.person_id
    );

    return userConns
      .map((conn) => {
        const person = state.persons.find((p) => p.id === conn.person_id);
        const metrics = state.roleMetrics.find((rm) => rm.person_id === conn.person_id);
        return {
          connection: conn,
          person: person!,
          metrics,
        };
      })
      .filter((item) => !!item.person);
  };

  return {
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
  };
}
