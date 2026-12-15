/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Plan = "free" | "pro" | "premium";
export type ProfileType = "client" | "professional";
export type ProfileStatus = "seeded" | "claim_pending" | "claimed" | "active" | "registered" | "opted_out";
export type ChargeType = "owner" | "employee" | "contractor" | "volunteer";
export type ProfessionStatus = "active" | "pending";
export type PlaceStatus = "draft" | "active";
export type CredentialType = "degree" | "certification" | "award" | "publication" | "course";
export type EndorsementSource = "qr" | "token";
export type VerificationSource = "none" | "appointment" | "confirmed_relationship";
export type RelationshipType =
  | "paciente"
  | "cliente"
  | "colega"
  | "manager"
  | "proveedor"
  | "alumno"
  | "colaborador"
  | "otro";
export type EndorsementVisibility = "public" | "connections" | "private";
export type EvaluationRequestStatus = "pending" | "confirmed" | "declined";
export type CtaPreference = "booking" | "whatsapp" | "phone";
export type NotificationChannel = "whatsapp" | "email";
export type NotificationStatus = "pending" | "sent" | "failed";
export type IdTypeCategory = "national_id" | "tax_id";
export type VerificationDocType = "id_front" | "id_back" | "license_or_degree";
export type VerificationDocStatus = "pending" | "approved" | "rejected";

export type Locale = "es";

export interface PhoneEntry {
  id?: string;
  number?: string;
  phone?: string;
  type: "personal" | "professional" | "whatsapp" | "phone" | "both";
  is_public: boolean;
  label?: string;
}

export interface AddressEntry {
  street: string;
  city_id: string;
  province_id: string;
  country_id: string;
  is_public: boolean;
}

export interface PaymentMethod {
  type: "efectivo" | "transferencia" | "debito" | "credito" | "obra_social" | "mercadopago" | "qr";
  note?: string;
}

export interface EndorsementScores {
  punctuality: number;     // Puntualidad
  communication: number;   // Comunicación
  price_quality: number;   // Relación Precio/Calidad
  effectiveness: number;   // Efectividad
  treatment: number;       // Trato y Calidez
  transparency: number;    // Transparencia y Honestidad
  expertise: number;       // Idoneidad y Conocimiento
  availability: number;    // Disponibilidad
  organization: number;    // Organización del espacio/servicio
  retention: number;       // Fidelización / Volvería a elegir
}

export interface PublicEndorser {
  person_id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  profile_url: string | null;
}

export interface IdentityMasked {
  country_code: string;
  id_type_code: string;
  masked_value: string;
  is_public: boolean;
}

export interface RefCountry {
  id: string;
  code: string;
  name_es: string;
  name_en: string;
  name_pt: string;
}

export interface RefIdType {
  id: string;
  country_id: string;
  code: string; // DNI, CUIT_CUIL, CI, CPF, RUT
  category: IdTypeCategory;
  name_es: string;
  name_en: string;
  name_pt: string;
  validation_regex: string;
  sort_order: number;
}

export interface RefProvince {
  id: string;
  country_id: string;
  code: string;
  name_es: string;
  name_en: string;
  name_pt: string;
}

export interface RefCity {
  id: string;
  province_id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface RefBranch {
  id: string;
  name_es: string;
  name_en: string;
  name_pt: string;
  icon_name: string;
  slug: string;
  sort_order: number;
}

export interface RefProfession {
  id: string;
  branch_id: string;
  name_es: string;
  name_en: string;
  name_pt: string;
  slug: string;
  status: ProfessionStatus;
  created_at: string;
}

export interface RefSpecialty {
  id: string;
  profession_id: string;
  name_es: string;
  name_en: string;
  name_pt: string;
  slug: string;
  status: ProfessionStatus;
  created_at: string;
}

export type ProfileWidgetType =
  | 'bio'
  | 'radar'
  | 'places'
  | 'credentials'
  | 'identity'
  | 'contact'
  | 'endorsers'
  | 'booking'
  | 'stats'
  | 'faq';

export type WidgetColSpan = 'full' | 'half' | 'third';
export type WidgetDensity = 'compact' | 'normal' | 'detailed';

export interface ProfileWidgetConfig {
  id: string;
  type: ProfileWidgetType;
  title: string;
  visible: boolean;
  colSpan: WidgetColSpan; // 'full' (col-span-12), 'half' (col-span-6 on lg), 'third' (col-span-4 on lg)
  density: WidgetDensity; // 'compact' | 'normal' | 'detailed'
  order: number;
  customSettings?: {
    showStrengths?: boolean; // For radar
    showSchedules?: boolean; // For places
    showCoverages?: boolean; // For places
    showPaymentMethods?: boolean; // For places
    maxItems?: number; // max items to show
    showBio?: boolean;
    showMapButton?: boolean;
    showQrButton?: boolean;
    faqItems?: Array<{ q: string; a: string }>;
  };
}

export interface Person {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  bio: string;
  slug: string;
  profile_type: ProfileType;
  is_public: boolean;
  plan: Plan;
  plan_expires_at: string | null;
  profile_status: ProfileStatus;
  verification_level: number; // 1 = basic, 2 = advanced verified
  auth_user_id: string | null;
  claimed_at: string | null;
  phones: PhoneEntry[];
  home_address?: AddressEntry;
  work_address?: AddressEntry;
  social_links?: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
    x?: string;
    youtube?: string;
    tiktok?: string;
    whatsapp_business?: string;
    website?: string;
  };
  declared_professions: string[];
  declared_specialties: string[];
  cta_preference: CtaPreference;
  allow_appointments?: boolean;
  allow_quote_requests?: boolean;
  widget_layout?: ProfileWidgetConfig[];
  cv_attachment?: {
    file_name: string;
    file_size_kb: number;
    file_url: string;
    uploaded_at: string;
  } | null;
  origin?: 'seeded' | 'self_registered';
  password_hash?: string;
  identity_locked?: boolean;
  identity_verified_method?: 'padron_otp' | 'admin_review' | null;
  identity_verified_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type PersonOrigin = 'seeded' | 'self_registered';
export type IdentityVerifiedMethod = 'padron_otp' | 'admin_review';
export type DisputeStatus = 'pending' | 'in_review' | 'approved' | 'rejected';

export interface DisputeDocuments {
  dni_front_url?: string;
  dni_back_url?: string;
  utility_bill_url?: string;
  license_or_title_url?: string;
}

export interface ProfileDispute {
  id: string;
  target_person_id: string;
  claimant_first_name: string;
  claimant_last_name: string;
  claimant_email: string;
  claimant_phone: string;
  claimant_dni: string;
  claimant_auth_user_id: string | null;
  status: DisputeStatus;
  documents: DisputeDocuments;
  documents_preview?: Partial<DisputeDocuments>;
  explanation: string;
  extraction_warnings?: string[];
  admin_notes?: string;
  resolved_by?: string;
  resolved_at?: string;
  created_at: string;
}

export interface DisputeAuditLog {
  id: string;
  dispute_id: string;
  target_person_id: string;
  previous_auth_user_id: string | null;
  new_auth_user_id: string | null;
  action: 'approved_transfer' | 'rejected';
  admin_id: string;
  admin_notes?: string;
  created_at: string;
}

export interface PersonIdentity {
  person_id: string;
  country_id: string;
  national_id_type_id: string;
  national_id_raw?: string;
  national_id_hash: string;
  tax_id_type_id?: string;
  tax_id_raw?: string;
  tax_id_is_public: boolean;
  license_number_raw?: string;
  license_number_hash?: string;
  license_number_is_public: boolean;
  birthday?: string;
  created_at: string;
  updated_at: string;
}

export interface PersonEmail {
  id: string;
  person_id: string;
  email: string;
  is_primary: boolean;
  is_public: boolean;
  /**
   * Validación de la casilla por correo. `false` = pendiente de confirmar
   * (bloquea el login cross-device en el flujo propio); `true`/`undefined` =
   * confirmada o legado. Ver `docs/EMAIL_Y_NOTIFICACIONES.md`.
   */
  confirmed?: boolean;
  confirmed_at?: string | null;
  created_at: string;
}

export interface GoogleReviewItem {
  id?: string;
  author_name: string;
  author_photo_url?: string;
  author_profile_url?: string;
  rating: number; // 1 to 5
  relative_time_description: string; // ej. "hace 2 semanas"
  text: string;
  publish_time?: string;
}

export interface GooglePlaceSyncData {
  google_place_id: string; // ej. "ChIJN1t_tDeuEmsRUsoyG83frY4"
  place_resource_name?: string; // ej. "places/ChIJ..."
  google_maps_url: string; // Enlace canónico a Google Maps
  formatted_address?: string;
  rating: number; // Promedio, ej. 4.8
  user_rating_count: number; // Cantidad total de opiniones, ej. 142
  price_level?: string;
  business_status?: 'OPERATIONAL' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY' | string;
  editorial_summary?: string; // Resumen descriptivo redactado por Google
  reviews: GoogleReviewItem[]; // Últimas 3 a 5 reseñas
  regular_opening_hours?: {
    open_now?: boolean;
    weekday_descriptions: string[]; // ["Lunes: 8:00 - 20:00", ...]
  };
  last_synced_at: string; // Timestamp ISO 8601
  sync_enabled: boolean;
}

export interface Place {
  id: string;
  name: string;
  slug: string;
  type: string;
  description?: string;
  status: PlaceStatus;
  street: string;
  city_id: string;
  province_id: string;
  country_id: string;
  phone: string;
  website: string;
  verification_score: number; // badge if >= 50
  needs_review: boolean;
  health_coverages: string[];
  created_by_person_id?: string;
  owner_person_id?: string | null;
  claimed_by_person_id?: string | null;
  claimed_at?: string | null;
  claim_status?: 'unclaimed' | 'pending' | 'claimed';
  claim_details?: {
    claimant_name: string;
    claimant_email: string;
    claimant_phone: string;
    claimant_dni_cuit?: string;
    claimant_role_title?: string;
    document_proof_type?: string;
    notes?: string;
  } | null;
  google_place?: GooglePlaceSyncData | null;
  created_at: string;
  updated_at: string;
}

export interface PlaceVerification {
  id: string;
  place_id: string;
  document_type: string;
  file_url: string;
  status: VerificationDocStatus;
  reviewed_by?: string;
  reviewed_at?: string;
  score_awarded: number;
  created_at: string;
}

export interface PersonVerificationDoc {
  id: string;
  person_id: string;
  document_type: VerificationDocType | string;
  doc_type?: VerificationDocType | string;
  file_url: string;
  preview_url?: string;
  status: VerificationDocStatus;
  rejection_reason?: string;
  extracted_metadata?: Record<string, any> | null;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface Role {
  id: string;
  person_id: string;
  place_id: string;
  profession_id: string;
  is_active: boolean;
  charge_type: ChargeType;
  custom_title?: string;
  slot_duration_minutes: number;
  timezone: string;
  payment_methods: PaymentMethod[];
  health_coverages: string[];
  specialties: string[];
  created_at: string;
  updated_at: string;
}

export interface WorkSchedule {
  id: string;
  role_id: string;
  day_of_week: number; // 0=Domingo, 1=Lunes, ..., 6=Sábado
  start_time: string; // HH:MM
  end_time: string;   // HH:MM
  has_overlap: boolean;
  created_at: string;
}

export interface Credential {
  id: string;
  person_id: string;
  type: CredentialType;
  title: string;
  institution: string;
  year: number;
  profession_id?: string;
  file_url?: string;
  is_visible: boolean;
  display_order: number;
  extracted_metadata?: Record<string, any> | null;
  verification_status?: 'pending' | 'verified' | 'unverified';
  created_at: string;
}

export interface Endorsement {
  id: string;
  voter_person_id: string | null;
  person_id: string;
  profession_id: string;
  place_id?: string;
  role_id?: string;
  scores: EndorsementScores;
  is_public: boolean;
  source: EndorsementSource;

  // FASE 1: Verificación, contexto relacional y visibilidad
  verification_source: VerificationSource;
  appointment_id?: string;
  evaluation_request_id?: string;
  counts_toward_trust_score: boolean; // derivado de verification_source !== 'none'
  relationship_type?: RelationshipType | string;
  organization_or_place?: string;
  role_at_time?: string;
  started_at?: string;
  ended_at?: string;
  would_work_again?: boolean;
  visibility: EndorsementVisibility;
  comments?: string;
  evaluator_name?: string;
  evaluator_type?: 'colleague' | 'patient' | 'client';

  created_at: string;
}

export interface EvaluationRequest {
  id: string;
  requester_id: string; // Profesional que solicita la evaluación (person_id)
  invited_evaluator_id: string; // Usuario invitado a evaluar (person_id)
  invited_email?: string;
  invited_name?: string;
  relationship_type?: RelationshipType | string;
  organization_or_place?: string;
  role_at_time?: string;
  message?: string;
  status: EvaluationRequestStatus; // 'pending' | 'confirmed' | 'declined'
  created_at: string;
  confirmed_at?: string;
  declined_at?: string;
}

export interface TrustScoreBreakdown {
  dimensions_score: number; // 70% (Promedio ponderado bayesiano con recencia de las 10 dimensiones)
  volume_score: number; // 15% (Densidad y volumen de avales verificados)
  verification_score: number; // 15% (Nivel de acreditación oficial)
  verified_count: number;
  social_count: number;
  has_verified: boolean;
  recency_weight_avg?: number;
}

export interface MetricRank {
  metric: keyof EndorsementScores;
  label: string;
  avg: number;
}

export interface RoleMetrics {
  id: string;
  person_id: string;
  profession_id: string;
  avg_punctuality: number;
  avg_communication: number;
  avg_price_quality: number;
  avg_effectiveness: number;
  avg_treatment: number;
  avg_transparency: number;
  avg_expertise: number;
  avg_availability: number;
  avg_organization: number;
  avg_retention: number;
  trust_score: number; // 1 to 100
  has_verified: boolean;
  breakdown?: TrustScoreBreakdown;
  total_endorsements: number; // todos los avales (verificados + sociales)
  verified_endorsements: number; // solo los que cuentan hacia el score
  unique_endorsers: number;
  would_work_again_pct?: number; // porcentaje positivo de would_work_again
  top_strengths: MetricRank[];
  bottom_areas: MetricRank[];
  public_endorsers: PublicEndorser[];
  updated_at: string;
}

export interface ClaimAttempt {
  id: string;
  person_id: string;
  ip_address: string;
  status: "success" | "failed" | "blocked";
  failure_reason?: string;
  attempted_at: string;
}

export interface AdminUser {
  id: string;
  auth_user_id: string;
  email: string;
  name: string;
  created_at: string;
}

export type AppointmentStatus = 'pending' | 'approved' | 'rejected' | 'rescheduled' | 'cancelled';

export type BlockedAvailabilityType = 'date' | 'date_range' | 'day_of_week' | 'month';

export interface BlockedAvailability {
  id: string;
  person_id: string;
  type: BlockedAvailabilityType;
  date?: string; // YYYY-MM-DD (para 'date')
  start_date?: string; // YYYY-MM-DD (para 'date_range')
  end_date?: string; // YYYY-MM-DD (para 'date_range')
  day_of_week?: number; // 0=Domingo, 1=Lunes, ..., 6=Sábado (para 'day_of_week')
  month?: number; // 1-12 (para 'month')
  year?: number; // Ej: 2026, 2027 (para 'month')
  reason?: string; // Motivo: "Vacaciones", "Congreso", "Licencia médica", etc.
  created_at: string;
}

export interface AppointmentRequest {
  id: string;
  professional_person_id: string;
  requester_person_id: string;
  requester_name: string;
  requester_email: string;
  requester_phone?: string;
  role_id?: string;
  place_id: string;
  place_name: string;
  profession_id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  notes?: string;
  status: AppointmentStatus;
  response_note?: string;
  proposed_date?: string;
  proposed_time?: string;
  proposed_place_id?: string;
  created_at: string;
  updated_at: string;
}

export interface UserConnection {
  id: string;
  user_id: string; // auth_user_id or person_id of the user
  person_id: string; // id of the professional followed
  created_at: string;
  notes?: string;
  category?: string;
}

export type QuoteRequestStatus = 'pending' | 'answered' | 'rejected' | 'accepted' | 'cancelled';

export interface QuoteProformaItem {
  id: string;
  concept: string; // Concepto o detalle del item
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface QuoteProforma {
  id: string;
  quote_request_id: string;
  items: QuoteProformaItem[];
  subtotal: number;
  discount_percentage?: number;
  discount_amount?: number;
  tax_percentage?: number;
  tax_amount?: number;
  total: number;
  currency: string; // 'ARS', 'USD'
  estimated_duration?: string; // ej: "3 a 5 días hábiles"
  validity_days: number; // ej: 15, 30 días
  payment_terms?: string; // ej: "50% de anticipo y 50% contra entrega"
  notes?: string; // Observaciones técnicas, aclaraciones
  created_at: string;
  updated_at?: string;
}

export interface QuoteRequest {
  id: string;
  professional_person_id: string;
  requester_person_id: string;
  requester_name: string;
  requester_email: string;
  requester_phone?: string;
  title: string; // Título o servicio solicitado
  description: string; // Descripción detallada de lo requerido
  urgency?: 'low' | 'normal' | 'high' | 'urgent';
  preferred_deadline?: string; // Plazo o fecha estimada
  estimated_budget_range?: string; // Rango estimado aproximado que maneja el cliente
  status: QuoteRequestStatus;
  rejection_reason?: string;
  proforma?: QuoteProforma; // Proforma enviada por el profesional
  created_at: string;
  updated_at: string;
}

export type PremiumRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PremiumRequest {
  id: string;
  person_id: string;
  requester_name?: string;
  notes?: string;
  status: PremiumRequestStatus;
  created_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
}

export interface PrivacyDeletionRequest {
  id: string;
  ticket_ref: string;
  requester_name: string;
  requester_email: string;
  profile_url_or_dni_hash: string;
  target_person_id?: string | null;
  reason?: string | null;
  status: 'pending' | 'approved_deleted' | 'rejected';
  resolved_by?: string | null;
  resolved_at?: string | null;
  admin_notes?: string | null;
  created_at: string;
}


