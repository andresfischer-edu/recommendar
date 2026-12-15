-- ==============================================================================
-- RECOMMEND PLATFORM - SUPABASE POSTGRESQL SCHEMA
-- ==============================================================================
-- Script de creación de base de datos para Supabase
-- Incluye: Extensiones, Tablas, Restricciones, Índices y Row Level Security (RLS)
-- Generado para Recommend (Directorio de Profesionales y Avales de Confianza)
-- ==============================================================================

-- Habilitar extensiones requeridas en PostgreSQL / Supabase
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ------------------------------------------------------------------------------
-- ELIMINACIÓN PREVENTIVA DE TABLAS (ORDEN REVERSO DE DEPENDENCIAS)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS privacy_deletion_requests CASCADE;
DROP TABLE IF EXISTS dispute_audit_logs CASCADE;
DROP TABLE IF EXISTS profile_disputes CASCADE;
DROP TABLE IF EXISTS evaluation_requests CASCADE;
DROP TABLE IF EXISTS quote_requests CASCADE;
DROP TABLE IF EXISTS user_connections CASCADE;
DROP TABLE IF EXISTS appointment_requests CASCADE;
DROP TABLE IF EXISTS blocked_availabilities CASCADE;
DROP TABLE IF EXISTS role_metrics CASCADE;
DROP TABLE IF EXISTS endorsements CASCADE;
DROP TABLE IF EXISTS credentials CASCADE;
DROP TABLE IF EXISTS work_schedules CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS person_verification_docs CASCADE;
DROP TABLE IF EXISTS person_emails CASCADE;
DROP TABLE IF EXISTS person_identities CASCADE;
DROP TABLE IF EXISTS place_verifications CASCADE;
DROP TABLE IF EXISTS places CASCADE;
DROP TABLE IF EXISTS persons CASCADE;
DROP TABLE IF EXISTS ref_specialties CASCADE;
DROP TABLE IF EXISTS ref_professions CASCADE;
DROP TABLE IF EXISTS ref_branches CASCADE;
DROP TABLE IF EXISTS ref_cities CASCADE;
DROP TABLE IF EXISTS ref_provinces CASCADE;
DROP TABLE IF EXISTS ref_id_types CASCADE;
DROP TABLE IF EXISTS ref_countries CASCADE;
DROP TABLE IF EXISTS admin_users CASCADE;
DROP TABLE IF EXISTS premium_requests CASCADE;

-- ------------------------------------------------------------------------------
-- 1. TABLAS MAESTRAS GEOGRÁFICAS Y DE IDENTIFICACIÓN (CATÁLOGOS)
-- ------------------------------------------------------------------------------

-- Países de referencia
CREATE TABLE ref_countries (
    id TEXT PRIMARY KEY,
    code VARCHAR(10) NOT NULL UNIQUE,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Tipos de Documentos de Identidad (DNI, CUIT, CI, RUT, CPF, etc.)
CREATE TABLE ref_id_types (
    id TEXT PRIMARY KEY,
    country_id TEXT NOT NULL REFERENCES ref_countries(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'national_id' | 'tax_id'
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    validation_regex TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Provincias / Estados
CREATE TABLE ref_provinces (
    id TEXT PRIMARY KEY,
    country_id TEXT NOT NULL REFERENCES ref_countries(id) ON DELETE CASCADE,
    code VARCHAR(20) NOT NULL,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Ciudades / Localidades
CREATE TABLE ref_cities (
    id TEXT PRIMARY KEY,
    province_id TEXT NOT NULL REFERENCES ref_provinces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    latitude NUMERIC(10, 6),
    longitude NUMERIC(10, 6),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Ramas de Actividad (Salud, Legal, Construcción, etc.)
CREATE TABLE ref_branches (
    id TEXT PRIMARY KEY,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    icon_name VARCHAR(100) DEFAULT 'Briefcase',
    slug TEXT NOT NULL UNIQUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Profesiones
CREATE TABLE ref_professions (
    id TEXT PRIMARY KEY,
    branch_id TEXT NOT NULL REFERENCES ref_branches(id) ON DELETE CASCADE,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    status VARCHAR(30) DEFAULT 'active', -- 'active' | 'pending'
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Especialidades por Profesión
CREATE TABLE ref_specialties (
    id TEXT PRIMARY KEY,
    profession_id TEXT NOT NULL REFERENCES ref_professions(id) ON DELETE CASCADE,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    slug TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 2. LUGARES / ESTABLECIMIENTOS / CLÍNICAS
-- ------------------------------------------------------------------------------
CREATE TABLE places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'active', -- 'draft' | 'active'
    street TEXT,
    city_id TEXT REFERENCES ref_cities(id) ON DELETE SET NULL,
    province_id TEXT REFERENCES ref_provinces(id) ON DELETE SET NULL,
    country_id TEXT REFERENCES ref_countries(id) ON DELETE SET NULL,
    phone TEXT,
    website TEXT,
    verification_score INT DEFAULT 0,
    needs_review BOOLEAN DEFAULT false,
    health_coverages JSONB DEFAULT '[]'::jsonb,
    created_by_person_id TEXT,
    owner_person_id TEXT,
    claimed_by_person_id TEXT,
    claimed_at TIMESTAMPTZ,
    claim_status VARCHAR(30) DEFAULT 'unclaimed', -- 'unclaimed' | 'pending' | 'claimed'
    claim_details JSONB,
    google_place JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Verificaciones documentales de establecimientos
CREATE TABLE place_verifications (
    id TEXT PRIMARY KEY,
    place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    file_url TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    score_awarded INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 3. PERSONAS (PROFESIONALES Y CLIENTES)
-- ------------------------------------------------------------------------------
CREATE TABLE persons (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    slug TEXT NOT NULL UNIQUE,
    profile_type VARCHAR(30) DEFAULT 'professional', -- 'professional' | 'client'
    is_public BOOLEAN DEFAULT true,
    plan VARCHAR(20) DEFAULT 'free', -- 'free' | 'pro' | 'premium'
    plan_expires_at TIMESTAMPTZ,
    profile_status VARCHAR(40) DEFAULT 'registered', -- 'seeded' | 'claim_pending' | 'claimed' | 'active' | 'registered' | 'opted_out'
    verification_level INT DEFAULT 0, -- 0=none, 1=verified id, 2=advanced credentials
    auth_user_id TEXT, -- Vinculación con auth.users de Supabase
    claimed_at TIMESTAMPTZ,
    phones JSONB DEFAULT '[]'::jsonb,
    home_address JSONB,
    work_address JSONB,
    social_links JSONB DEFAULT '{}'::jsonb,
    declared_professions JSONB DEFAULT '[]'::jsonb,
    declared_specialties JSONB DEFAULT '[]'::jsonb,
    cta_preference VARCHAR(30) DEFAULT 'whatsapp', -- 'booking' | 'whatsapp' | 'phone'
    allow_appointments BOOLEAN DEFAULT true,
    allow_quote_requests BOOLEAN DEFAULT true,
    widget_layout JSONB DEFAULT '[]'::jsonb,
    origin VARCHAR(30) DEFAULT 'self_registered', -- 'seeded' | 'self_registered'
    identity_locked BOOLEAN DEFAULT false,
    identity_verified_method VARCHAR(50), -- 'padron_otp' | 'admin_review'
    identity_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Identidades legales de personas (DNI, CUIT, Matrícula con hash para resguardo)
CREATE TABLE person_identities (
    person_id TEXT PRIMARY KEY REFERENCES persons(id) ON DELETE CASCADE,
    country_id TEXT NOT NULL REFERENCES ref_countries(id) ON DELETE CASCADE,
    national_id_type_id TEXT NOT NULL REFERENCES ref_id_types(id),
    national_id_raw TEXT,
    national_id_hash TEXT NOT NULL,
    tax_id_type_id TEXT REFERENCES ref_id_types(id),
    tax_id_raw TEXT,
    tax_id_is_public BOOLEAN DEFAULT false,
    license_number_raw TEXT,
    license_number_hash TEXT,
    license_number_is_public BOOLEAN DEFAULT false,
    birthday DATE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Correos electrónicos de personas
CREATE TABLE person_emails (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT true,
    is_public BOOLEAN DEFAULT false,
    -- Validación propia de la casilla (ver docs/EMAIL_Y_NOTIFICACIONES.md):
    -- false = pendiente de confirmar; true = confirmada. Las filas históricas
    -- se consideran confirmadas (backfill en la migración 0012).
    confirmed BOOLEAN DEFAULT true,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Documentos de verificación de identidad y matrícula
CREATE TABLE person_verification_docs (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL, -- 'id_front' | 'id_back' | 'license_or_degree'
    doc_type VARCHAR(50),
    file_url TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
    rejection_reason TEXT,
    extracted_metadata JSONB,
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 4. ROLES PROFESIONALES Y LUGARES DE ATENCIÓN
-- ------------------------------------------------------------------------------
CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    place_id TEXT REFERENCES places(id) ON DELETE SET NULL,
    profession_id TEXT NOT NULL REFERENCES ref_professions(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    charge_type VARCHAR(30) DEFAULT 'contractor', -- 'owner' | 'employee' | 'contractor' | 'volunteer'
    custom_title TEXT,
    slot_duration_minutes INT DEFAULT 30,
    timezone VARCHAR(50) DEFAULT 'America/Argentina/Buenos_Aires',
    payment_methods JSONB DEFAULT '[]'::jsonb,
    health_coverages JSONB DEFAULT '[]'::jsonb,
    specialties JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Horarios de atención semanales
CREATE TABLE work_schedules (
    id TEXT PRIMARY KEY,
    role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Domingo, 1=Lunes, ..., 6=Sábado
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    has_overlap BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Fechas o períodos bloqueados en la agenda
CREATE TABLE blocked_availabilities (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL, -- 'date' | 'date_range' | 'day_of_week' | 'month'
    date DATE,
    start_date DATE,
    end_date DATE,
    day_of_week INT,
    month INT,
    year INT,
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Títulos, Certificaciones y Acreditaciones
CREATE TABLE credentials (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    type VARCHAR(40) DEFAULT 'degree', -- 'degree' | 'certification' | 'award' | 'publication' | 'course'
    title TEXT NOT NULL,
    institution TEXT NOT NULL,
    year INT,
    profession_id TEXT REFERENCES ref_professions(id) ON DELETE SET NULL,
    file_url TEXT,
    is_visible BOOLEAN DEFAULT true,
    display_order INT DEFAULT 0,
    extracted_metadata JSONB,
    verification_status VARCHAR(30) DEFAULT 'unverified', -- 'pending' | 'verified' | 'unverified'
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 5. SISTEMA DE EVALUACIONES Y AVALES DE CONFIANZA (ENDORSEMENTS)
-- ------------------------------------------------------------------------------
CREATE TABLE endorsements (
    id TEXT PRIMARY KEY,
    voter_person_id TEXT,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    profession_id TEXT NOT NULL REFERENCES ref_professions(id) ON DELETE CASCADE,
    place_id TEXT REFERENCES places(id) ON DELETE SET NULL,
    role_id TEXT REFERENCES roles(id) ON DELETE SET NULL,
    scores JSONB NOT NULL, -- { punctuality, communication, price_quality, etc. }
    is_public BOOLEAN DEFAULT true,
    source VARCHAR(30) DEFAULT 'token', -- 'qr' | 'token'
    verification_source VARCHAR(40) DEFAULT 'none', -- 'none' | 'appointment' | 'confirmed_relationship'
    appointment_id TEXT,
    evaluation_request_id TEXT,
    counts_toward_trust_score BOOLEAN DEFAULT false,
    relationship_type VARCHAR(50), -- 'paciente' | 'cliente' | 'colega' | etc.
    organization_or_place TEXT,
    role_at_time TEXT,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    would_work_again BOOLEAN DEFAULT true,
    visibility VARCHAR(30) DEFAULT 'public', -- 'public' | 'connections' | 'private'
    comments TEXT,
    evaluator_name TEXT,
    evaluator_type VARCHAR(30), -- 'colleague' | 'patient' | 'client'
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT chk_endorsements_no_self_vote CHECK (voter_person_id IS NULL OR voter_person_id <> person_id)
);

-- Métricas agregadas y Trust Score por Profesional/Rol
CREATE TABLE role_metrics (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    profession_id TEXT NOT NULL REFERENCES ref_professions(id) ON DELETE CASCADE,
    avg_punctuality NUMERIC(4, 2) DEFAULT 0,
    avg_communication NUMERIC(4, 2) DEFAULT 0,
    avg_price_quality NUMERIC(4, 2) DEFAULT 0,
    avg_effectiveness NUMERIC(4, 2) DEFAULT 0,
    avg_treatment NUMERIC(4, 2) DEFAULT 0,
    avg_transparency NUMERIC(4, 2) DEFAULT 0,
    avg_expertise NUMERIC(4, 2) DEFAULT 0,
    avg_availability NUMERIC(4, 2) DEFAULT 0,
    avg_organization NUMERIC(4, 2) DEFAULT 0,
    avg_retention NUMERIC(4, 2) DEFAULT 0,
    trust_score NUMERIC(5, 2) DEFAULT 0,
    has_verified BOOLEAN DEFAULT false,
    breakdown JSONB,
    total_endorsements INT DEFAULT 0,
    verified_endorsements INT DEFAULT 0,
    unique_endorsers INT DEFAULT 0,
    would_work_again_pct NUMERIC(5, 2),
    top_strengths JSONB DEFAULT '[]'::jsonb,
    bottom_areas JSONB DEFAULT '[]'::jsonb,
    public_endorsers JSONB DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Solicitudes de evaluación por invitación
CREATE TABLE evaluation_requests (
    id TEXT PRIMARY KEY,
    requester_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    invited_evaluator_id TEXT,
    invited_email TEXT,
    invited_name TEXT,
    relationship_type VARCHAR(50),
    organization_or_place TEXT,
    role_at_time TEXT,
    message TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'confirmed' | 'declined'
    created_at TIMESTAMPTZ DEFAULT now(),
    confirmed_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ
);

-- ------------------------------------------------------------------------------
-- 6. TURNOS, CITAS Y PRESUPUESTOS (COTIZACIONES)
-- ------------------------------------------------------------------------------
CREATE TABLE appointment_requests (
    id TEXT PRIMARY KEY,
    professional_person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    requester_person_id TEXT,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    requester_phone TEXT,
    role_id TEXT,
    place_id TEXT NOT NULL,
    place_name TEXT NOT NULL,
    profession_id TEXT NOT NULL REFERENCES ref_professions(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time TIME NOT NULL,
    notes TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected' | 'rescheduled' | 'cancelled'
    response_note TEXT,
    proposed_date DATE,
    proposed_time TIME,
    proposed_place_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Solicitudes de presupuesto y cotizaciones (Quote Requests + Proformas)
CREATE TABLE quote_requests (
    id TEXT PRIMARY KEY,
    professional_person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    requester_person_id TEXT,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    requester_phone TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    urgency VARCHAR(20) DEFAULT 'normal', -- 'low' | 'normal' | 'high' | 'urgent'
    preferred_deadline DATE,
    estimated_budget_range TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'answered' | 'rejected' | 'accepted' | 'cancelled'
    rejection_reason TEXT,
    proforma JSONB, -- Contiene items, subtotales, descuentos, total, validez y términos
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Conexiones y contactos de libreta entre usuarios
CREATE TABLE user_connections (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    person_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    notes TEXT,
    category TEXT
);

-- ------------------------------------------------------------------------------
-- 7. RECLAMOS DE PERFIL, AUDITORÍA Y ADMINISTRACIÓN
-- ------------------------------------------------------------------------------
CREATE TABLE admin_users (
    id TEXT PRIMARY KEY,
    auth_user_id TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE profile_disputes (
    id TEXT PRIMARY KEY,
    target_person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    claimant_first_name TEXT NOT NULL,
    claimant_last_name TEXT NOT NULL,
    claimant_email TEXT NOT NULL,
    claimant_phone TEXT NOT NULL,
    claimant_dni TEXT NOT NULL,
    claimant_auth_user_id TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'in_review' | 'approved' | 'rejected'
    documents JSONB DEFAULT '{}'::jsonb,
    explanation TEXT NOT NULL,
    extraction_warnings JSONB DEFAULT '[]'::jsonb,
    admin_notes TEXT,
    resolved_by TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE dispute_audit_logs (
    id TEXT PRIMARY KEY,
    dispute_id TEXT NOT NULL REFERENCES profile_disputes(id) ON DELETE CASCADE,
    target_person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    previous_auth_user_id TEXT,
    new_auth_user_id TEXT,
    action VARCHAR(50) NOT NULL, -- 'approved_transfer' | 'rejected'
    admin_id TEXT NOT NULL,
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE premium_requests (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    requester_name TEXT,
    notes TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
    created_at TIMESTAMPTZ DEFAULT now(),
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ
);

CREATE TABLE privacy_deletion_requests (
    id TEXT PRIMARY KEY,
    ticket_ref VARCHAR(32) NOT NULL UNIQUE,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    profile_url_or_dni_hash TEXT NOT NULL,
    target_person_id TEXT REFERENCES persons(id) ON DELETE SET NULL,
    reason TEXT,
    status VARCHAR(30) DEFAULT 'pending', -- 'pending' | 'approved_deleted' | 'rejected'
    resolved_by TEXT,
    resolved_at TIMESTAMPTZ,
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 8. ÍNDICES DE ALTO RENDIMIENTO
-- ------------------------------------------------------------------------------
CREATE INDEX idx_persons_slug ON persons(slug);
CREATE INDEX idx_persons_public_plan ON persons(is_public, plan);
CREATE INDEX idx_persons_auth_user ON persons(auth_user_id);
CREATE INDEX idx_places_slug ON places(slug);
CREATE INDEX idx_places_city ON places(city_id);
CREATE INDEX idx_places_claim_status ON places(claim_status);
CREATE INDEX idx_places_owner ON places(owner_person_id);
CREATE INDEX idx_places_claimed_by ON places(claimed_by_person_id);
CREATE INDEX idx_ref_professions_status ON ref_professions(status);
CREATE INDEX idx_place_verifications_status ON place_verifications(place_id, status);
CREATE INDEX idx_credentials_person_verification ON credentials(person_id, verification_status);
CREATE UNIQUE INDEX uq_person_emails_person_id_email ON person_emails(person_id, email);
CREATE INDEX idx_person_emails_lower_email ON person_emails(lower(email));
CREATE INDEX idx_roles_person ON roles(person_id);
CREATE INDEX idx_roles_place ON roles(place_id);
CREATE INDEX idx_roles_profession ON roles(profession_id);
CREATE INDEX idx_endorsements_person ON endorsements(person_id);
CREATE INDEX idx_endorsements_profession ON endorsements(profession_id);
CREATE UNIQUE INDEX uq_endorsements_voter_person_prof ON endorsements(voter_person_id, person_id, profession_id) WHERE voter_person_id IS NOT NULL;
CREATE INDEX idx_role_metrics_person ON role_metrics(person_id);
CREATE UNIQUE INDEX uq_role_metrics_person_prof ON role_metrics(person_id, profession_id);
CREATE INDEX idx_appointment_professional ON appointment_requests(professional_person_id, date);
CREATE INDEX idx_quote_professional ON quote_requests(professional_person_id);
CREATE UNIQUE INDEX uq_user_connections_user_person ON user_connections(user_id, person_id);
CREATE INDEX idx_premium_requests_person ON premium_requests(person_id, status);
CREATE INDEX idx_privacy_deletion_requests_status ON privacy_deletion_requests(status, created_at DESC);

-- ------------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) & POLÍTICAS EN SUPABASE
-- ------------------------------------------------------------------------------
ALTER TABLE ref_countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_id_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_provinces ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE person_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE person_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE person_verification_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_availabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE endorsements ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_deletion_requests ENABLE ROW LEVEL SECURITY;

-- Helpers de propiedad para políticas RLS (respetan RLS del llamador)
CREATE OR REPLACE FUNCTION public.is_person_owner(target_person_id TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM persons p
    WHERE p.id = target_person_id AND p.auth_user_id = auth.uid()::text
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_connection_owner(target_user_id TEXT)
RETURNS boolean AS $$
  SELECT auth.uid() IS NOT NULL AND (
    target_user_id = auth.uid()::text
    OR public.is_person_owner(target_user_id)
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_place_owner(target_place_id TEXT)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM places p
    JOIN persons owner_candidate
      ON owner_candidate.id IN (p.created_by_person_id, p.owner_person_id, p.claimed_by_person_id)
    WHERE p.id = target_place_id
      AND (
        owner_candidate.auth_user_id = auth.uid()::text
        OR EXISTS (
          SELECT 1 FROM roles r
          WHERE r.place_id = p.id
            AND r.person_id = owner_candidate.id
            AND r.charge_type = 'owner'
            AND r.is_active
        )
      )
  );
$$ LANGUAGE sql STABLE;

-- Políticas de lectura pública SOLO para datos de catálogo y perfiles (sin PII sensible)
CREATE POLICY "Public read on ref_countries" ON ref_countries FOR SELECT USING (true);
CREATE POLICY "Public read on ref_id_types" ON ref_id_types FOR SELECT USING (true);
CREATE POLICY "Public read on ref_provinces" ON ref_provinces FOR SELECT USING (true);
CREATE POLICY "Public read on ref_cities" ON ref_cities FOR SELECT USING (true);
CREATE POLICY "Public read on ref_branches" ON ref_branches FOR SELECT USING (true);
CREATE POLICY "Public read on ref_professions" ON ref_professions FOR SELECT USING (true);
CREATE POLICY "Public read on ref_specialties" ON ref_specialties FOR SELECT USING (true);
-- NO public read on the persons / places base tables: anonymous access to PII
-- (auth_user_id, phones, home/work address, owner ids) is forbidden. Público rojo
-- data is exposed ONLY through the redaction views below.
CREATE POLICY "Public read on roles" ON roles FOR SELECT USING (true);
CREATE POLICY "Public read on work_schedules" ON work_schedules FOR SELECT USING (true);
CREATE POLICY "Public read on credentials" ON credentials FOR SELECT USING (true);
CREATE POLICY "Public read on endorsements" ON endorsements FOR SELECT USING (visibility = 'public' OR public.is_person_owner(voter_person_id) OR public.is_person_owner(person_id));
CREATE POLICY "Public read on role_metrics" ON role_metrics FOR SELECT USING (true);

-- Datos sensibles: lectura SOLO para el dueño del perfil (nunca para anónimos)
CREATE POLICY "Owner read on persons" ON persons FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(id));
CREATE POLICY "Owner read on places" ON places FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_place_owner(id));
CREATE POLICY "Owner read on person_identities" ON person_identities FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Owner read on person_emails" ON person_emails FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Owner read on person_verification_docs" ON person_verification_docs FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Owner read on place_verifications" ON place_verifications FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
CREATE POLICY "Owner read on appointment_requests" ON appointment_requests FOR SELECT USING (auth.uid() IS NOT NULL AND (public.is_person_owner(professional_person_id) OR public.is_person_owner(requester_person_id)));
CREATE POLICY "Owner read on quote_requests" ON quote_requests FOR SELECT USING (auth.uid() IS NOT NULL AND (public.is_person_owner(professional_person_id) OR public.is_person_owner(requester_person_id)));
CREATE POLICY "Owner read on user_connections" ON user_connections FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id));
CREATE POLICY "Owner read on evaluation_requests" ON evaluation_requests FOR SELECT USING (auth.uid() IS NOT NULL AND (public.is_person_owner(requester_id) OR public.is_person_owner(invited_evaluator_id)));
CREATE POLICY "Owner read on blocked_availabilities" ON blocked_availabilities FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Owner read on profile_disputes" ON profile_disputes FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(target_person_id));
CREATE POLICY "Owner read on dispute_audit_logs" ON dispute_audit_logs FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(target_person_id));
-- admin_users: SIN política de lectura -> anónimos y usuarios normales no ven nada.

-- Políticas de escritura: SOLO autenticados y sobre perfiles propios
CREATE POLICY "Insert own persons" ON persons FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND COALESCE(auth_user_id, '') = auth.uid()::text);
CREATE POLICY "Update own persons" ON persons FOR UPDATE USING (auth.uid() IS NOT NULL AND auth_user_id = auth.uid()::text);
CREATE POLICY "Insert own roles" ON roles FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own roles" ON roles FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own places" ON places FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(created_by_person_id));
CREATE POLICY "Update own places" ON places FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_place_owner(id));
CREATE POLICY "Insert own work_schedules" ON work_schedules FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM roles r WHERE r.id = work_schedules.role_id AND public.is_person_owner(r.person_id)));
CREATE POLICY "Update own work_schedules" ON work_schedules FOR UPDATE USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM roles r WHERE r.id = work_schedules.role_id AND public.is_person_owner(r.person_id)));
CREATE POLICY "Insert own blocked_availabilities" ON blocked_availabilities FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own blocked_availabilities" ON blocked_availabilities FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Delete own blocked_availabilities" ON blocked_availabilities FOR DELETE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own credentials" ON credentials FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own credentials" ON credentials FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Delete own credentials" ON credentials FOR DELETE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
-- Avales: SOLO el emisor (voter_person_id) puede crear/editar/borrar su propia recomendación.
CREATE POLICY "Insert own endorsements" ON endorsements FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(voter_person_id));
CREATE POLICY "Update own endorsements" ON endorsements FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(voter_person_id));
CREATE POLICY "Delete own endorsements" ON endorsements FOR DELETE USING (auth.uid() IS NOT NULL AND public.is_person_owner(voter_person_id));
-- role_metrics: solo lectura para el cliente; las métricas se calculan server-side (service role).
CREATE POLICY "Insert own person_identities" ON person_identities FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own person_identities" ON person_identities FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own person_emails" ON person_emails FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own person_emails" ON person_emails FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own person_verification_docs" ON person_verification_docs FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Update own person_verification_docs" ON person_verification_docs FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own place_verifications" ON place_verifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
CREATE POLICY "Update own place_verifications" ON place_verifications FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_place_owner(place_id));
CREATE POLICY "Insert own appointment_requests" ON appointment_requests FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND (public.is_person_owner(professional_person_id) OR public.is_person_owner(requester_person_id)));
-- The professional may update freely (approve / reject / reschedule); the requester
-- may ONLY cancel their own request (no self-approval). Two UPDATE policies combine by OR.
CREATE POLICY "Professional update appointment_requests" ON appointment_requests FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(professional_person_id));
CREATE POLICY "Requester cancel appointment_requests" ON appointment_requests FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(requester_person_id)) WITH CHECK (NEW.status = 'cancelled');
CREATE POLICY "Insert own quote_requests" ON quote_requests FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND (public.is_person_owner(professional_person_id) OR public.is_person_owner(requester_person_id)));
CREATE POLICY "Professional update quote_requests" ON quote_requests FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(professional_person_id));
CREATE POLICY "Requester cancel quote_requests" ON quote_requests FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(requester_person_id)) WITH CHECK (NEW.status = 'cancelled');
CREATE POLICY "Insert own user_connections" ON user_connections FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id) AND user_id <> person_id);
CREATE POLICY "Update own user_connections" ON user_connections FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id)) WITH CHECK (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id) AND user_id <> person_id);
CREATE POLICY "Delete own user_connections" ON user_connections FOR DELETE USING (auth.uid() IS NOT NULL AND public.is_connection_owner(user_id));
CREATE POLICY "Insert own evaluation_requests" ON evaluation_requests FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(requester_id));
CREATE POLICY "Update own evaluation_requests" ON evaluation_requests FOR UPDATE USING (auth.uid() IS NOT NULL AND (public.is_person_owner(requester_id) OR public.is_person_owner(invited_evaluator_id)));
-- Disputas: cualquier usuario autenticado puede reportar, la gestión es del dueño/admin
CREATE POLICY "Insert profile_disputes" ON profile_disputes FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Update own profile_disputes" ON profile_disputes FOR UPDATE USING (auth.uid() IS NOT NULL AND public.is_person_owner(target_person_id));
-- premium_requests: lectura e inserción SOLO para el dueño; aprobación/rechazo exclusivos de service_role (admin).
CREATE POLICY "Owner read on premium_requests" ON premium_requests FOR SELECT USING (auth.uid() IS NOT NULL AND public.is_person_owner(person_id));
CREATE POLICY "Insert own premium_requests" ON premium_requests FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND public.is_person_owner(person_id) AND COALESCE(status, 'pending') = 'pending');
-- privacy_deletion_requests: SIN políticas de lectura/escritura cliente -> exclusivo service_role (server/admin).
-- dispute_audit_logs: SOLO escritura con rol de servicio (admin via server); el objetivo no manipula su propio historial.


-- ==============================================================================
-- SEED DATA SECTION
-- ==============================================================================

-- ==============================================================================
-- RECOMMEND PLATFORM - SUPABASE TEST DATA (SEED DATA)
-- ==============================================================================
-- Carga de datos de prueba para Supabase
-- ==============================================================================

-- Data for table: ref_countries (5 rows)
INSERT INTO ref_countries (id, code, name_es, name_en, name_pt) VALUES
  ('c_ar', 'AR', 'Argentina', 'Argentina', 'Argentina'),
  ('c_uy', 'UY', 'Uruguay', 'Uruguay', 'Uruguai'),
  ('c_br', 'BR', 'Brasil', 'Brazil', 'Brasil'),
  ('c_cl', 'CL', 'Chile', 'Chile', 'Chile'),
  ('c_py', 'PY', 'Paraguay', 'Paraguay', 'Paraguai');

-- Data for table: ref_id_types (2 rows)
INSERT INTO ref_id_types (id, country_id, code, category, name_es, name_en, name_pt, validation_regex, sort_order) VALUES
  ('id_dni', 'c_ar', 'DNI', 'national_id', 'Documento Nacional de Identidad', 'National Identity Document', 'Documento Nacional de Identidade', '^[0-9]{7,8}$', 1),
  ('id_cuit', 'c_ar', 'CUIT_CUIL', 'tax_id', 'CUIT / CUIL', 'Tax Identification Number', 'Identificação Tributária', '^[0-9]{11}$', 2);

-- Data for table: ref_provinces (6 rows)
INSERT INTO ref_provinces (id, country_id, code, name_es, name_en, name_pt) VALUES
  ('p_mis', 'c_ar', 'MIS', 'Misiones', 'Misiones', 'Misiones'),
  ('p_caba', 'c_ar', 'CABA', 'Ciudad Autónoma de Buenos Aires', 'Buenos Aires City', 'Cidade de Buenos Aires'),
  ('p_bue', 'c_ar', 'BUE', 'Buenos Aires', 'Buenos Aires', 'Buenos Aires'),
  ('p_cba', 'c_ar', 'CBA', 'Córdoba', 'Cordoba', 'Córdoba'),
  ('p_sfe', 'c_ar', 'SFE', 'Santa Fe', 'Santa Fe', 'Santa Fé'),
  ('p_mdz', 'c_ar', 'MDZ', 'Mendoza', 'Mendoza', 'Mendoza');

-- Data for table: ref_cities (8 rows)
INSERT INTO ref_cities (id, province_id, name, latitude, longitude) VALUES
  ('city_pos', 'p_mis', 'Posadas', -27.3671, -55.8961),
  ('city_obe', 'p_mis', 'Oberá', -27.4871, -55.1199),
  ('city_caba', 'p_caba', 'Buenos Aires', -34.6037, -58.3816),
  ('city_sis', 'p_bue', 'San Isidro', -34.4716, -58.5284),
  ('city_mdp', 'p_bue', 'Mar del Plata', -38.0055, -57.5562),
  ('city_cba', 'p_cba', 'Córdoba Capital', -31.4201, -64.1888),
  ('city_ros', 'p_sfe', 'Rosario', -32.9587, -60.693),
  ('city_mdz', 'p_mdz', 'Mendoza Capital', -32.8895, -68.8458);

-- Data for table: ref_branches (8 rows)
INSERT INTO ref_branches (id, name_es, name_en, name_pt, icon_name, slug, sort_order) VALUES
  ('br_salud', 'Salud y Medicina', 'Health & Medicine', 'Saúde e Medicina', 'Stethoscope', 'salud', 1),
  ('br_legal', 'Legal y Jurídico', 'Legal & Judicial', 'Jurídico', 'Scale', 'legal', 2),
  ('br_tec', 'Técnica e Ingeniería', 'Tech & Engineering', 'Tecnologia e Engenharia', 'Cpu', 'tecnica', 3),
  ('br_const', 'Construcción y Arquitectura', 'Construction & Architecture', 'Construção e Arquitetura', 'Building2', 'construccion', 4),
  ('br_psi', 'Psicología y Bienestar', 'Psychology & Wellness', 'Psicologia e Bem-estar', 'Brain', 'bienestar', 5),
  ('br_fin', 'Finanzas y Contabilidad', 'Finance & Accounting', 'Finanças e Contabilidade', 'TrendingUp', 'finanzas', 6),
  ('br_oficios', 'Oficios Especializados', 'Skilled Trades', 'Ofícios Especializados', 'Wrench', 'oficios', 7),
  ('br_edu', 'Educación y Capacitación', 'Education', 'Educação', 'GraduationCap', 'educacion', 8);

-- Data for table: ref_professions (9 rows)
INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at) VALUES
  ('prof_cardio', 'br_salud', 'Médico/a Cardiólogo/a', 'Cardiologist', 'Cardiologista', 'cardiologia', 'active', '2026-01-01T00:00:00Z'),
  ('prof_odonto', 'br_salud', 'Odontólogo/a Integral', 'Dentist', 'Dentista', 'odontologia', 'active', '2026-01-01T00:00:00Z'),
  ('prof_pediatra', 'br_salud', 'Médico/a Pediatra', 'Pediatrician', 'Pediatra', 'pediatria', 'active', '2026-01-01T00:00:00Z'),
  ('prof_abog_civil', 'br_legal', 'Abogado/a Civil y Comercial', 'Civil Lawyer', 'Advogado Civil', 'abogacia-civil', 'active', '2026-01-01T00:00:00Z'),
  ('prof_abog_lab', 'br_legal', 'Abogado/a Laboral', 'Labor Lawyer', 'Advogado Trabalhista', 'abogacia-laboral', 'active', '2026-01-01T00:00:00Z'),
  ('prof_arqui', 'br_const', 'Arquitecto/a Proyectista', 'Architect', 'Arquiteto', 'arquitectura', 'active', '2026-01-01T00:00:00Z'),
  ('prof_psico', 'br_psi', 'Lic. en Psicología Clínica', 'Clinical Psychologist', 'Psicólogo Clínico', 'psicologia-clinica', 'active', '2026-01-01T00:00:00Z'),
  ('prof_conta', 'br_fin', 'Contador/a Público/a', 'Certified Public Accountant', 'Contador', 'contador-publico', 'active', '2026-01-01T00:00:00Z'),
  ('prof_mecanica', 'br_oficios', 'Mecánico/a Electrónico Automotriz', 'Auto Mechanic', 'Mecânico Automotivo', 'mecanica-automotriz', 'active', '2026-01-01T00:00:00Z');

-- Data for table: ref_specialties (6 rows)
INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at) VALUES
  ('spec_ecocardio', 'prof_cardio', 'Ecocardiografía Doppler', 'Doppler Echocardiography', 'Ecocardiograma', 'ecocardiografia', 'active', '2026-01-01T00:00:00Z'),
  ('spec_arritmias', 'prof_cardio', 'Electrocardiografía y Arritmias', 'Arrhythmia', 'Arritmias', 'arritmias', 'active', '2026-01-01T00:00:00Z'),
  ('spec_implantes', 'prof_odonto', 'Implantología y Prótesis Fijas', 'Implantology', 'Implantodontia', 'implantologia', 'active', '2026-01-01T00:00:00Z'),
  ('spec_ortodoncia', 'prof_odonto', 'Ortodoncia Invisible', 'Orthodontics', 'Ortodontia', 'ortodoncia', 'active', '2026-01-01T00:00:00Z'),
  ('spec_tcc', 'prof_psico', 'Terapia Cognitivo Conductual (TCC)', 'CBT', 'TCC', 'terapia-tcc', 'active', '2026-01-01T00:00:00Z'),
  ('spec_sustentable', 'prof_arqui', 'Arquitectura Bioclimática', 'Bioclimatic Design', 'Arquitetura Bioclimática', 'bioclimatica', 'active', '2026-01-01T00:00:00Z');

-- Data for table: places (6 rows)
INSERT INTO places (id, name, slug, type, status, street, city_id, province_id, country_id, phone, website, verification_score, needs_review, health_coverages, created_at, updated_at) VALUES
  ('pl_sanlucas', 'Instituto Cardiovascular San Lucas', 'instituto-cardiovascular-san-lucas', 'Centro Médico de Alta Complejidad', 'active', 'Av. Corrientes 1845, Piso 4', 'city_pos', 'p_mis', 'c_ar', '+54 376 443-8822', 'https://sanlucas-salud.ar', 85, FALSE, '["OSDE","Swiss Medical","Galeno","IPS Misiones","Medifé"]'::jsonb, '2026-01-10T10:00:00Z', '2026-01-10T10:00:00Z'),
  ('pl_estudio_ferraro', 'Estudio Ferraro & Asociados', 'estudio-ferraro-asociados', 'Estudio Jurídico', 'active', 'San Martín 1230, Of. 6B', 'city_pos', 'p_mis', 'c_ar', '+54 376 442-9900', 'https://ferrarolegal.com.ar', 70, FALSE, '[]'::jsonb, '2026-01-15T12:00:00Z', '2026-01-15T12:00:00Z'),
  ('pl_dental_norte', 'Clínica Odontológica Norte', 'clinica-odontologica-norte', 'Consultorio Odontológico', 'active', 'Av. Santa Fe 3420', 'city_caba', 'p_caba', 'c_ar', '+54 11 4822-9011', 'https://dentalnorte.com.ar', 90, FALSE, '["OSDE","Swiss Medical","Particular con reintegro"]'::jsonb, '2026-02-01T15:00:00Z', '2026-02-01T15:00:00Z'),
  ('pl_espacio_tcc', 'Espacio Psicológico Integral', 'espacio-psicologico-integral', 'Consultorio Psicológico', 'active', 'Félix de Azara 1740', 'city_pos', 'p_mis', 'c_ar', '+54 376 455-1122', 'https://espaciotcc.ar', 40, FALSE, '["IPS Misiones","OSDE","Particular con reintegro"]'::jsonb, '2026-02-10T10:00:00Z', '2026-02-10T10:00:00Z'),
  ('pl_cemeco', 'CEMECO Centro Médico', 'cemeco-centro-medico', 'Consultorios Médicos Integrados', 'active', 'San Lorenzo 2210', 'city_pos', 'p_mis', 'c_ar', '+54 376 442-1100', 'https://cemeco.ar', 60, FALSE, '["OSDE","Swiss Medical","Particular con reintegro"]'::jsonb, '2026-02-15T10:00:00Z', '2026-02-15T10:00:00Z'),
  ('pl_cemeco', 'CEMECO Centro Médico', 'cemeco-centro-medico', 'Consultorios Médicos Integrados', 'active', 'San Lorenzo 2210', 'city_pos', 'p_mis', 'c_ar', '+54 376 442-1100', 'https://cemeco.ar', 60, FALSE, '["OSDE","Swiss Medical","Particular con reintegro"]'::jsonb, '2026-02-15T10:00:00Z', '2026-02-15T10:00:00Z');

-- Data for table: persons (14 rows)
INSERT INTO persons (id, first_name, last_name, avatar_url, bio, slug, profile_type, is_public, plan, plan_expires_at, profile_status, verification_level, auth_user_id, claimed_at, phones, home_address, work_address, social_links, declared_professions, declared_specialties, cta_preference, allow_appointments, allow_quote_requests, widget_layout, origin, identity_locked, identity_verified_method, identity_verified_at, created_at, updated_at) VALUES
  ('p_santiago', 'Santiago', 'Albarracín', 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=400&fit=crop&crop=face', 'Médico Especialista en Cardiología e Hipertensión Arterial (UBA / SAC). Más de 14 años de experiencia en diagnóstico cardiovascular, ecocardiografía doppler y prevención coronaria.', 'santiago-albarracin', 'professional', TRUE, 'pro', '2027-01-01T00:00:00Z', 'active', 2, 'user_santiago', '2026-01-05T10:00:00Z', '[{"id":"ph_sant_1","phone":"+54 9 376 480-1234","number":"+54 9 376 480-1234","type":"whatsapp","is_public":true},{"id":"ph_sant_2","phone":"+54 376 443-8822","number":"+54 376 443-8822","type":"professional","is_public":true}]'::jsonb, '{"street":"Mitre 450","city_id":"city_pos","province_id":"p_mis","country_id":"c_ar","is_public":false}'::jsonb, '{"street":"Av. Corrientes 1845, Piso 4","city_id":"city_pos","province_id":"p_mis","country_id":"c_ar","is_public":true}'::jsonb, '{"linkedin":"https://linkedin.com/in/drsantiagoalbarracin","instagram":"https://instagram.com/dralbarracin.cardio","whatsapp_business":"https://wa.me/5493764801234"}'::jsonb, '["prof_cardio"]'::jsonb, '["spec_ecocardio","spec_arritmias"]'::jsonb, 'whatsapp', NULL, NULL, NULL, 'seeded', TRUE, 'padron_otp', '2026-01-05T10:00:00Z', '2026-01-01T10:00:00Z', '2026-08-15T10:00:00Z'),
  ('p_luciana', 'Luciana', 'Varela', 'https://images.unsplash.com/photo-1594824813566-7875a3594026?w=400&h=400&fit=crop&crop=face', 'Odontóloga Especialista en Rehabilitación Oral, Prótesis sobre Implantes y Estética Dental. Enfoque centrado en la mínima invasión, la tecnología digital y la calidez humana.', 'luciana-varela', 'professional', TRUE, 'pro', '2026-12-31T00:00:00Z', 'active', 2, 'user_luciana', '2026-01-10T12:00:00Z', '[{"id":"ph_luc_1","phone":"+54 9 11 3499-8877","number":"+54 9 11 3499-8877","type":"whatsapp","is_public":true}]'::jsonb, NULL, '{"street":"Av. Santa Fe 3420","city_id":"city_caba","province_id":"p_caba","country_id":"c_ar","is_public":true}'::jsonb, '{"instagram":"https://instagram.com/dralucianavarela","website":"https://dentalnorte.com.ar"}'::jsonb, '["prof_odonto"]'::jsonb, '["spec_implantes","spec_ortodoncia"]'::jsonb, 'whatsapp', NULL, NULL, NULL, 'seeded', TRUE, 'padron_otp', '2026-01-10T12:00:00Z', '2026-01-08T10:00:00Z', '2026-08-20T10:00:00Z'),
  ('p_martin_seeded', 'Martín', 'Benítez', 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&h=400&fit=crop&crop=face', 'Médico Pediatra y Neonatólogo con trayectoria asistencial en Posadas. Perfil precargado oficial de padrón profesional pendiente de verificación de titularidad.', 'martin-benitez', 'professional', TRUE, 'free', NULL, 'seeded', 1, NULL, NULL, '[{"id":"ph_martin_1","phone":"+54 9 376 499-4455","number":"+54 9 376 499-4455","type":"whatsapp","is_public":true}]'::jsonb, NULL, '{"street":"Junín 1420","city_id":"city_pos","province_id":"p_mis","country_id":"c_ar","is_public":true}'::jsonb, NULL, '["prof_pediatra"]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, 'seeded', FALSE, NULL, NULL, '2026-02-01T08:00:00Z', '2026-02-01T08:00:00Z'),
  ('p_florencia', 'Florencia', 'Morales', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face', 'Licenciada en Psicología (MP 4512). Atención a jóvenes y adultos en ansiedad, estrés y transiciones vitales mediante terapia cognitivo conductual.', 'florencia-morales', 'professional', TRUE, 'free', NULL, 'active', 1, 'user_florencia', '2026-02-15T09:00:00Z', '[{"id":"ph_flor_1","phone":"+54 9 376 466-9900","number":"+54 9 376 466-9900","type":"whatsapp","is_public":true}]'::jsonb, NULL, '{"street":"Félix de Azara 1740","city_id":"city_pos","province_id":"p_mis","country_id":"c_ar","is_public":true}'::jsonb, '{"instagram":"https://instagram.com/lic.flormorales"}'::jsonb, '["prof_psico"]'::jsonb, '["spec_tcc"]'::jsonb, 'whatsapp', NULL, NULL, NULL, 'self_registered', FALSE, NULL, NULL, '2026-02-15T09:00:00Z', '2026-08-25T11:00:00Z'),
  ('p_joaquin', 'Joaquín', 'Rossi', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face', 'Arquitecto y Director de Obra con foco en viviendas unifamiliares sostenibles, optimización energética y materiales regionales.', 'joaquin-rossi', 'professional', TRUE, 'free', NULL, 'active', 1, 'user_joaquin', '2026-03-01T10:00:00Z', '[{"id":"ph_joaq_1","phone":"+54 9 376 411-2233","number":"+54 9 376 411-2233","type":"whatsapp","is_public":true}]'::jsonb, NULL, '{"street":"3 de Febrero 2190","city_id":"city_pos","province_id":"p_mis","country_id":"c_ar","is_public":true}'::jsonb, NULL, '["prof_arqui"]'::jsonb, '["spec_sustentable"]'::jsonb, 'phone', NULL, NULL, NULL, 'self_registered', TRUE, 'admin_review', '2026-03-01T10:00:00Z', '2026-03-01T10:00:00Z', '2026-08-28T16:00:00Z'),
  ('p_carlos_eval', 'Carlos', 'Gómez', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face', 'Usuario de la comunidad Recommend.ar.', 'carlos-gomez', 'client', TRUE, 'free', NULL, 'registered', 1, 'user_carlos', '2026-03-10T10:00:00Z', '[{"id":"ph_carlos_1","phone":"+54 9 376 450-0011","number":"+54 9 376 450-0011","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, 'self_registered', FALSE, NULL, NULL, '2026-03-10T10:00:00Z', '2026-03-10T10:00:00Z'),
  ('p_marcos', 'Marcos', 'Benítez', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face', 'Paciente y cliente activo.', 'marcos-benitez', 'client', FALSE, 'free', NULL, 'registered', 1, 'user_marcos', '2026-02-01T10:00:00Z', '[{"id":"ph_m1","phone":"+54 9 376 499-1234","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_lucas', 'Lucas', 'Martínez', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face', 'Atleta aficionado de maratón y cliente en salud deportiva.', 'lucas-martinez', 'client', FALSE, 'free', NULL, 'registered', 1, 'user_lucas', '2026-02-01T10:00:00Z', '[{"id":"ph_l1","phone":"+54 376 455-8912","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_valeria', 'Valeria', 'Gómez', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=400&fit=crop&crop=face', 'Médica Generalista y colega interconsultora.', 'valeria-gomez', 'professional', TRUE, 'free', NULL, 'registered', 1, 'user_valeria', '2026-02-01T10:00:00Z', '[{"id":"ph_v1","phone":"+54 376 433-2211","type":"professional","is_public":true}]'::jsonb, NULL, NULL, NULL, '["prof_cardio"]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_carlos', 'Carlos', 'Domínguez', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face', 'Cliente particular.', 'carlos-dominguez', 'client', FALSE, 'free', NULL, 'registered', 0, 'user_carlos_dominguez', '2026-03-01T10:00:00Z', '[{"id":"ph_c1","phone":"+54 11 4788-1234","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'phone', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-01T10:00:00Z', '2026-03-01T10:00:00Z'),
  ('p_marcos', 'Marcos', 'Benítez', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face', 'Paciente y cliente activo.', 'marcos-benitez', 'client', FALSE, 'free', NULL, 'registered', 1, NULL, NULL, '[{"id":"ph_m1","phone":"+54 9 376 499-1234","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_lucas', 'Lucas', 'Martínez', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face', 'Atleta aficionado de maratón y cliente en salud deportiva.', 'lucas-martinez', 'client', FALSE, 'free', NULL, 'registered', 1, NULL, NULL, '[{"id":"ph_l1","phone":"+54 376 455-8912","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_valeria', 'Valeria', 'Gómez', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=400&fit=crop&crop=face', 'Médica Generalista y colega interconsultora.', 'valeria-gomez', 'professional', TRUE, 'free', NULL, 'registered', 1, NULL, NULL, '[{"id":"ph_v1","phone":"+54 376 433-2211","type":"professional","is_public":true}]'::jsonb, NULL, NULL, NULL, '["prof_cardio"]'::jsonb, '[]'::jsonb, 'whatsapp', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-01T10:00:00Z', '2026-02-01T10:00:00Z'),
  ('p_carlos', 'Carlos', 'Domínguez', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face', 'Cliente particular.', 'carlos-dominguez', 'client', FALSE, 'free', NULL, 'registered', 0, NULL, NULL, '[{"id":"ph_c1","phone":"+54 11 4788-1234","type":"personal","is_public":false}]'::jsonb, NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, 'phone', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-01T10:00:00Z', '2026-03-01T10:00:00Z');

-- Data for table: person_identities (5 rows)
INSERT INTO person_identities (person_id, country_id, national_id_type_id, national_id_raw, national_id_hash, tax_id_type_id, tax_id_raw, tax_id_is_public, license_number_raw, license_number_hash, license_number_is_public, birthday, created_at, updated_at) VALUES
  ('p_santiago', 'c_ar', 'id_dni', NULL, 'sha256$dbf88de32b392543efda9fd397d481af0ddbeea7c3c6dd231f64e7e94b55be26', 'id_cuit', NULL, TRUE, 'MN 114820 / MP 04518', 'sha256$35f4b65a140749f65800c19ce105414d49a74f85b8edeff3564e0726e52b1aa8', TRUE, '1986-07-14', '2026-01-01T10:00:00Z', '2026-01-01T10:00:00Z'),
  ('p_luciana', 'c_ar', 'id_dni', NULL, 'sha256$ca105f5476123d7b2dacf2580ed9ddd86195d199157e9e59d844460ad3bd468f', 'id_cuit', NULL, TRUE, 'MN 48210', 'sha256$234b35041af42597504df263bf0ad388d53637feb3f2a85e8876008c63976a82', TRUE, '1990-03-22', '2026-01-08T10:00:00Z', '2026-01-08T10:00:00Z'),
  ('p_martin_seeded', 'c_ar', 'id_dni', NULL, 'sha256$44d0a7c55a01ff8e9eda17b559fb2d173373e6836fe6e18aeabfa0b03b767fa5', 'id_cuit', NULL, FALSE, 'MP 03890', 'sha256$69ce3c999429e9bd05e0b9e4d96673260049894a4a54d2531f96c9c12e5ae015', FALSE, '1981-11-05', '2026-02-01T08:00:00Z', '2026-02-01T08:00:00Z'),
  ('p_florencia', 'c_ar', 'id_dni', NULL, 'sha256$1b886befb733732fff326e13dbd42023232a960857d765f90047eb3732141630', NULL, NULL, FALSE, 'MP 4512', 'sha256$527d4078a2b2380d19acc88f01a22f608cda5da15084b0c8804ef07a7c9f3723', TRUE, '1992-05-18', '2026-02-15T09:00:00Z', '2026-02-15T09:00:00Z'),
  ('p_joaquin', 'c_ar', 'id_dni', NULL, 'sha256$5ebe12d541d208d3b9fafda0d9667d604d0eea8bd30d1948ff944f72ab6de429', NULL, NULL, FALSE, 'CPAU 2410', 'sha256$702138375864a578ba7cd96940f26a8aa60769402bbb82996c1a43146217f8d6', TRUE, '1985-09-30', '2026-03-01T10:00:00Z', '2026-03-01T10:00:00Z');

-- Data for table: person_emails (4 rows)
INSERT INTO person_emails (id, person_id, email, is_primary, is_public, created_at) VALUES
  ('em_sant_pri', 'p_santiago', 'santiago.albarracin@recommend.ar', TRUE, FALSE, '2026-01-01T10:00:00Z'),
  ('em_sant_pub', 'p_santiago', 'consultas@dralbarracin.ar', FALSE, TRUE, '2026-01-02T10:00:00Z'),
  ('em_luc_pri', 'p_luciana', 'luciana.varela@dentalnorte.com.ar', TRUE, TRUE, '2026-01-08T10:00:00Z'),
  ('em_flor_pri', 'p_florencia', 'lic.moralesflorencia@gmail.com', TRUE, TRUE, '2026-02-15T09:00:00Z');

-- Data for table: roles (3 rows)
INSERT INTO roles (id, person_id, place_id, profession_id, is_active, charge_type, custom_title, slot_duration_minutes, timezone, payment_methods, health_coverages, specialties, created_at, updated_at) VALUES
  ('role_sant_sanlucas', 'p_santiago', 'pl_sanlucas', 'prof_cardio', TRUE, 'contractor', 'Jefe de Unidad de Ecocardiografía', 30, 'America/Argentina/Buenos_Aires', '[{"type":"obra_social","note":"OSDE, Swiss Medical, Galeno sin copago"},{"type":"transferencia","note":"Alias: DR.ALBARRACIN.CARDIO"},{"type":"efectivo","note":"10% reintegro en consulta particular"},{"type":"debito"}]'::jsonb, '["OSDE","Swiss Medical","Galeno","IPS Misiones","Medifé"]'::jsonb, '["spec_ecocardio","spec_arritmias"]'::jsonb, '2026-01-05T10:00:00Z', '2026-01-05T10:00:00Z'),
  ('role_luc_dentalnorte', 'p_luciana', 'pl_dental_norte', 'prof_odonto', TRUE, 'owner', 'Directora Odontológica', 45, 'America/Argentina/Buenos_Aires', '[{"type":"transferencia"},{"type":"debito"},{"type":"credito","note":"Hasta 3 cuotas sin interés"},{"type":"efectivo"},{"type":"mercadopago"}]'::jsonb, '["OSDE","Swiss Medical"]'::jsonb, '["spec_implantes","spec_ortodoncia"]'::jsonb, '2026-01-10T12:00:00Z', '2026-01-10T12:00:00Z'),
  ('role_flor_espacio', 'p_florencia', 'pl_espacio_tcc', 'prof_psico', TRUE, 'contractor', 'Psicóloga de Adultos', 50, 'America/Argentina/Buenos_Aires', '[{"type":"transferencia"},{"type":"efectivo"},{"type":"obra_social","note":"IPS Misiones con bono"}]'::jsonb, '["IPS Misiones","OSDE"]'::jsonb, '["spec_tcc"]'::jsonb, '2026-02-15T09:00:00Z', '2026-02-15T09:00:00Z');

-- Data for table: work_schedules (9 rows)
INSERT INTO work_schedules (id, role_id, day_of_week, start_time, end_time, has_overlap, created_at) VALUES
  ('ws_s1', 'role_sant_sanlucas', 1, '08:30', '13:00', FALSE, '2026-01-05T10:00:00Z'),
  ('ws_s2', 'role_sant_sanlucas', 1, '16:00', '20:00', FALSE, '2026-01-05T10:00:00Z'),
  ('ws_s3', 'role_sant_sanlucas', 3, '08:30', '13:00', FALSE, '2026-01-05T10:00:00Z'),
  ('ws_s4', 'role_sant_sanlucas', 5, '09:00', '14:00', FALSE, '2026-01-05T10:00:00Z'),
  ('ws_l1', 'role_luc_dentalnorte', 2, '09:00', '18:00', FALSE, '2026-01-10T12:00:00Z'),
  ('ws_l2', 'role_luc_dentalnorte', 4, '09:00', '18:00', FALSE, '2026-01-10T12:00:00Z'),
  ('ws_l3', 'role_luc_dentalnorte', 6, '09:00', '13:00', FALSE, '2026-01-10T12:00:00Z'),
  ('ws_f1', 'role_flor_espacio', 2, '14:00', '20:00', FALSE, '2026-02-15T09:00:00Z'),
  ('ws_f2', 'role_flor_espacio', 4, '14:00', '20:00', FALSE, '2026-02-15T09:00:00Z');

-- Data for table: credentials (4 rows)
INSERT INTO credentials (id, person_id, type, title, institution, year, profession_id, file_url, is_visible, display_order, extracted_metadata, verification_status, created_at) VALUES
  ('cred_s1', 'p_santiago', 'degree', 'Título de Médico con Diploma de Honor', 'Facultad de Medicina, Universidad de Buenos Aires (UBA)', 2011, 'prof_cardio', 'https://example.com/docs/titulo-santiago-uba.pdf', TRUE, 1, NULL, 'verified', '2026-01-05T10:00:00Z'),
  ('cred_s2', 'p_santiago', 'certification', 'Especialista Universitario en Cardiología Clínica', 'Sociedad Argentina de Cardiología (SAC) / UBA', 2015, 'prof_cardio', 'https://example.com/docs/cert-cardio-sac.pdf', TRUE, 2, NULL, 'verified', '2026-01-05T10:00:00Z'),
  ('cred_s3', 'p_santiago', 'certification', 'Fellowship en Ecocardiografía y Doppler Avanzado', 'Instituto Cardiovascular de Buenos Aires (ICBA)', 2017, 'prof_cardio', 'https://example.com/docs/fellowship-icba.pdf', TRUE, 3, NULL, 'verified', '2026-01-05T10:00:00Z'),
  ('cred_l1', 'p_luciana', 'degree', 'Odontóloga', 'Universidad Nacional de La Plata (UNLP)', 2013, 'prof_odonto', 'https://example.com/docs/unlp-odontologia.pdf', TRUE, 1, NULL, 'verified', '2026-01-10T12:00:00Z');

-- Data for table: endorsements (4 rows)
INSERT INTO endorsements (id, voter_person_id, person_id, profession_id, place_id, role_id, scores, is_public, source, verification_source, appointment_id, evaluation_request_id, counts_toward_trust_score, relationship_type, organization_or_place, role_at_time, started_at, ended_at, would_work_again, visibility, comments, evaluator_name, evaluator_type, created_at) VALUES
  ('end_s1', 'p_carlos_eval', 'p_santiago', 'prof_cardio', 'pl_sanlucas', 'role_sant_sanlucas', '{"punctuality":95,"communication":98,"price_quality":92,"effectiveness":99,"treatment":100,"transparency":96,"expertise":98,"availability":90,"organization":97,"retention":99}'::jsonb, TRUE, 'qr', 'appointment', 'apt_3', NULL, TRUE, 'paciente', 'Sanatorio San Lucas', 'Paciente ambulatorio de cardiología clínica', '2025-11-01', '2026-02-10', TRUE, 'public', 'Excelente atención y calidez profesional. Me explicó cada estudio cardiológico con absoluta claridad y dedicación.', 'Carlos Gómez', 'patient', '2026-02-10T14:20:00Z'),
  ('end_s2', 'p_florencia', 'p_santiago', 'prof_cardio', 'pl_sanlucas', 'role_sant_sanlucas', '{"punctuality":92,"communication":96,"price_quality":90,"effectiveness":98,"treatment":98,"transparency":98,"expertise":100,"availability":88,"organization":94,"retention":97}'::jsonb, TRUE, 'qr', 'confirmed_relationship', NULL, 'eval_req_1', TRUE, 'colega', 'Sanatorio San Lucas', 'Psicóloga interconsultora en salud integral', '2024-03-01', '2026-02-20', TRUE, 'public', 'Impecable criterio médico y rigurosidad diagnóstica. Muy recomendable en derivaciones complejas.', 'Lic. Florencia Morales', 'colleague', '2026-02-22T18:30:00Z'),
  ('end_s3', 'p_joaquin', 'p_santiago', 'prof_cardio', 'pl_sanlucas', 'role_sant_sanlucas', '{"punctuality":98,"communication":94,"price_quality":94,"effectiveness":97,"treatment":96,"transparency":95,"expertise":96,"availability":92,"organization":96,"retention":98}'::jsonb, TRUE, 'qr', 'appointment', NULL, NULL, TRUE, 'paciente', 'Sanatorio San Lucas', 'Chequeo médico de rutina y apto físico', '2025-08-15', '2026-03-05', TRUE, 'public', 'Puntualidad británica, instalaciones impecables y equipamiento de alta tecnología.', 'Arq. Joaquín Rossi', 'patient', '2026-03-05T11:15:00Z'),
  ('end_s4', 'p_luciana', 'p_santiago', 'prof_cardio', 'pl_sanlucas', 'role_sant_sanlucas', '{"punctuality":96,"communication":99,"price_quality":95,"effectiveness":100,"treatment":99,"transparency":98,"expertise":99,"availability":94,"organization":98,"retention":100}'::jsonb, TRUE, 'qr', 'confirmed_relationship', NULL, 'eval_req_2', TRUE, 'colega', 'Red de Salud Misiones', 'Odontóloga en derivaciones de riesgo cardiovascular', '2023-05-10', '2026-03-15', TRUE, 'public', 'Médico referente indiscutido en la provincia. Máxima confianza para interconsultas.', 'Dra. Luciana Varela', 'colleague', '2026-03-18T16:40:00Z');

-- Data for table: role_metrics (3 rows)
INSERT INTO role_metrics (id, person_id, profession_id, avg_punctuality, avg_communication, avg_price_quality, avg_effectiveness, avg_treatment, avg_transparency, avg_expertise, avg_availability, avg_organization, avg_retention, trust_score, has_verified, breakdown, total_endorsements, verified_endorsements, unique_endorsers, would_work_again_pct, top_strengths, bottom_areas, public_endorsers, updated_at) VALUES
  ('rm_santiago_cardio', 'p_santiago', 'prof_cardio', 94.6, 96.7, 92.1, 98.4, 98.3, 96.3, 98.3, 90.3, 95.4, 98.1, 96.4, TRUE, NULL, 7, 6, 7, 100, '[{"metric":"effectiveness","label":"Efectividad y Resultados","avg":98.4},{"metric":"treatment","label":"Trato Humano y Empatía","avg":98.3},{"metric":"expertise","label":"Idoneidad Técnica","avg":98.3}]'::jsonb, '[{"metric":"availability","label":"Disponibilidad y Accesibilidad","avg":90.3},{"metric":"price_quality","label":"Relación Precio / Calidad","avg":92.1}]'::jsonb, '[{"person_id":"p_carlos_eval","first_name":"Carlos","last_name":"Gómez","avatar_url":"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face","profile_url":"/es/p/carlos-gomez"},{"person_id":"p_florencia","first_name":"Florencia","last_name":"Morales","avatar_url":"https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face","profile_url":"/es/p/florencia-morales"},{"person_id":"p_joaquin","first_name":"Joaquín","last_name":"Rossi","avatar_url":"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face","profile_url":"/es/p/joaquin-rossi"},{"person_id":"p_luciana","first_name":"Luciana","last_name":"Varela","avatar_url":"https://images.unsplash.com/photo-1594824813566-7875a3594026?w=400&h=400&fit=crop&crop=face","profile_url":"/es/p/luciana-varela"}]'::jsonb, '2026-05-01T15:10:00Z'),
  ('rm_luciana_odonto', 'p_luciana', 'prof_odonto', 97, 98.5, 94, 99, 99.5, 98, 98.5, 93, 97.5, 99, 97.4, TRUE, NULL, 6, 5, 6, 100, '[{"metric":"treatment","label":"Trato Humano y Empatía","avg":99.5},{"metric":"effectiveness","label":"Efectividad y Resultados","avg":99},{"metric":"communication","label":"Claridad en la Comunicación","avg":98.5}]'::jsonb, '[{"metric":"availability","label":"Disponibilidad y Accesibilidad","avg":93},{"metric":"price_quality","label":"Relación Precio / Calidad","avg":94}]'::jsonb, '[{"person_id":"p_santiago","first_name":"Santiago","last_name":"Albarracín","avatar_url":"https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=400&fit=crop&crop=face","profile_url":"/es/p/santiago-albarracin"}]'::jsonb, '2026-06-01T10:00:00Z'),
  ('rm_flor_psico', 'p_florencia', 'prof_psico', 95, 98, 92, 96, 99, 96, 95, 91, 94, 97, 95.3, TRUE, NULL, 3, 3, 3, 100, '[{"metric":"treatment","label":"Trato Humano y Empatía","avg":99},{"metric":"communication","label":"Claridad en la Comunicación","avg":98},{"metric":"retention","label":"Fidelización y Recomendación","avg":97}]'::jsonb, '[{"metric":"availability","label":"Disponibilidad","avg":91},{"metric":"price_quality","label":"Relación Precio/Calidad","avg":92}]'::jsonb, '[]'::jsonb, '2026-07-01T12:00:00Z');

-- Data for table: person_verification_docs (3 rows)
INSERT INTO person_verification_docs (id, person_id, document_type, doc_type, file_url, status, rejection_reason, extracted_metadata, reviewed_by, reviewed_at, created_at) VALUES
  ('pvd_flor_front', 'p_florencia', 'id_front', NULL, 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&h=400&fit=crop', 'pending', NULL, NULL, NULL, NULL, '2026-08-20T10:00:00Z'),
  ('pvd_flor_back', 'p_florencia', 'id_back', NULL, 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&h=400&fit=crop', 'pending', NULL, NULL, NULL, NULL, '2026-08-20T10:00:00Z'),
  ('pvd_flor_lic', 'p_florencia', 'license_or_degree', NULL, 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&h=400&fit=crop', 'pending', NULL, NULL, NULL, NULL, '2026-08-20T10:00:00Z');

-- Data for table: place_verifications (1 rows)
INSERT INTO place_verifications (id, place_id, document_type, file_url, status, reviewed_by, reviewed_at, score_awarded, created_at) VALUES
  ('plv_espacio_tcc', 'pl_espacio_tcc', 'Habilitación Municipal y Registro Sanitario', 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&h=400&fit=crop', 'pending', NULL, NULL, 25, '2026-08-22T11:00:00Z');

-- Data for table: admin_users (1 rows)
INSERT INTO admin_users (id, auth_user_id, email, name, created_at) VALUES
  ('admin_master', 'user_admin', 'admin@recommend.ar', 'Super Administrador Recommend.ar', '2026-01-01T00:00:00.000Z');

-- Data for table: appointment_requests (4 rows)
INSERT INTO appointment_requests (id, professional_person_id, requester_person_id, requester_name, requester_email, requester_phone, role_id, place_id, place_name, profession_id, date, time, notes, status, response_note, proposed_date, proposed_time, proposed_place_id, created_at, updated_at) VALUES
  ('apt_1', 'p_santiago', 'p_lucas', 'Lucas Benítez', 'lucas.benitez@ejemplo.com', '+54 9 376 498-7654', 'role_sant_sanlucas', 'pl_sanlucas', 'Instituto Cardiovascular San Lucas', 'prof_cardio', '2026-09-04', '10:30', 'Consulta por chequeo cardiológico y apto físico anual.', 'pending', NULL, NULL, NULL, NULL, '2026-08-31T14:30:00Z', '2026-08-31T14:30:00Z'),
  ('apt_2', 'p_santiago', 'p_valeria', 'Valeria Rivas', 'valeria.rivas@ejemplo.com', '+54 9 376 433-2211', 'role_sant_sanlucas', 'pl_cemeco', 'CEMECO Centro Médico', 'prof_cardio', '2026-09-05', '16:00', 'Seguimiento de ecocardiograma Doppler solicitado.', 'pending', NULL, NULL, NULL, NULL, '2026-09-01T08:15:00Z', '2026-09-01T08:15:00Z'),
  ('apt_3', 'p_santiago', 'p_carlos', 'Dr. Carlos Mendoza', 'carlos.mendoza@ejemplo.com', '+54 9 376 411-2233', 'role_sant_sanlucas', 'pl_sanlucas', 'Instituto Cardiovascular San Lucas', 'prof_cardio', '2026-09-02', '11:00', 'Interconsulta cardiológica pre-quirúrgica.', 'approved', 'Turno confirmado. Presentarse en Piso 2, Consultorio 14.', NULL, NULL, NULL, '2026-08-28T10:00:00Z', '2026-08-29T09:00:00Z'),
  ('apt_4', 'p_florencia', 'p_lucas', 'Lucas Benítez', 'lucas.benitez@ejemplo.com', '+54 9 376 498-7654', 'role_flor_espacio', 'pl_espacio_tcc', 'Espacio Psicológico Integral', 'prof_psico', '2026-09-06', '17:00', 'Primera sesión de orientación psicológica TCC.', 'pending', NULL, NULL, NULL, NULL, '2026-09-01T08:45:00Z', '2026-09-01T08:45:00Z');

-- Data for table: user_connections (5 rows)
INSERT INTO user_connections (id, user_id, person_id, created_at, notes, category) VALUES
  ('conn_1', 'p_santiago', 'p_luciana', '2026-02-15T14:30:00Z', 'Odontóloga recomendada en Buenos Aires para rehabilitación y estética.', 'Salud'),
  ('conn_2', 'p_santiago', 'p_marcos', '2026-02-20T09:15:00Z', 'Kinesiólogo y osteópata para derivaciones posturales.', 'Salud'),
  ('conn_3', 'p_santiago', 'p_florencia', '2026-03-01T11:00:00Z', 'Psicóloga TCC - Centro Espacio Integral Posadas.', 'Colegas'),
  ('conn_4', 'p_lucas', 'p_santiago', '2026-02-10T10:00:00Z', 'Mi cardiólogo de cabecera.', 'Favoritos'),
  ('conn_5', 'p_lucas', 'p_florencia', '2026-02-25T16:00:00Z', 'Sesiones semanales de psicología.', 'Salud');

-- Data for table: blocked_availabilities (5 rows)
INSERT INTO blocked_availabilities (id, person_id, type, date, start_date, end_date, day_of_week, month, year, reason, created_at) VALUES
  ('block_santiago_sun', 'p_santiago', 'day_of_week', NULL, NULL, NULL, 0, NULL, NULL, 'Guardias pasivas de emergencias - Sin atención en consultorio', '2026-08-15T10:00:00Z'),
  ('block_santiago_congreso', 'p_santiago', 'date', '2026-09-25', NULL, NULL, NULL, NULL, NULL, 'Congreso Argentino de Cardiología (SAC 2026)', '2026-08-20T11:00:00Z'),
  ('block_santiago_jornadas', 'p_santiago', 'date_range', NULL, '2026-10-12', '2026-10-16', NULL, NULL, NULL, 'Jornadas de Actualización en Arritmias y Electrofisiología', '2026-08-25T14:00:00Z'),
  ('block_santiago_receso', 'p_santiago', 'month', NULL, NULL, NULL, NULL, 1, 2027, 'Receso estival y vacaciones anuales', '2026-09-01T09:00:00Z'),
  ('block_luciana_sab', 'p_luciana', 'day_of_week', NULL, NULL, NULL, 6, NULL, NULL, 'Cirugías de implantes en quirófano externo', '2026-08-10T12:00:00Z');

-- Data for table: evaluation_requests (4 rows)
INSERT INTO evaluation_requests (id, requester_id, invited_evaluator_id, invited_email, invited_name, relationship_type, organization_or_place, role_at_time, message, status, created_at) VALUES
  ('eval_req_1', 'p_santiago', 'p_florencia', 'florencia.morales.psico@gmail.com', 'Lic. Florencia Morales', 'colega', 'Sanatorio San Lucas', 'Psicóloga interconsultora en salud integral', 'Hola Florencia, te invito a confirmar nuestra relación profesional para habilitar tu evaluación verificada.', 'confirmed', '2026-02-15T10:00:00Z'),
  ('eval_req_2', 'p_santiago', 'p_luciana', 'luciana.varela@dentalnorte.com.ar', 'Dra. Luciana Varela', 'colega', 'Red de Salud Misiones', 'Odontóloga en derivaciones de riesgo cardiovascular', 'Estimada Luciana, solicito confirmación de relación profesional para validar recomendaciones mutuas.', 'confirmed', '2026-03-10T12:00:00Z'),
  ('eval_req_pending_1', 'p_santiago', 'p_lucas', 'lucas.benitez@ejemplo.com', 'Lucas Benítez', 'paciente', 'Sanatorio San Lucas', 'Paciente ambulatorio', 'Lucas, te invito a confirmar nuestra relación profesional para sumar tu aval verificado a mi perfil en Recommend.ar.', 'pending', '2026-09-01T16:00:00Z'),
  ('eval_req_incoming_santiago', 'p_luciana', 'p_santiago', 'santiago.albarracin@sanlucas.com.ar', 'Dr. Santiago Albarracín', 'colega', 'Sanatorio San Lucas', 'Médico cardiólogo interconsultor', 'Hola Santiago! Quisiera solicitar tu confirmación como colega interconsultor para que puedas dejar una evaluación verificada en mi perfil de Odontología.', 'pending', '2026-09-03T09:30:00Z');

-- Data for table: quote_requests (3 rows)
INSERT INTO quote_requests (id, professional_person_id, requester_person_id, requester_name, requester_email, requester_phone, title, description, urgency, preferred_deadline, estimated_budget_range, status, proforma, created_at, updated_at) VALUES
  ('quote_req_101', 'p_santiago', 'p_lucas', 'Lucas Martínez', 'lucas.martinez@gmail.com', '+54 376 455-8912', 'Apto médico cardiovascular de alta exigencia (Maratón 42K)', 'Hola Dr. Santiago, necesito presupuesto para una batería de estudios cardiológicos para habilitación de maratón: ergometría de esfuerzo graduado en cinta, ECG de reposo y certificado médico homologado.', 'high', '2026-09-20', '$40.000 - $70.000', 'pending', NULL, '2026-09-04T14:30:00Z', '2026-09-04T14:30:00Z'),
  ('quote_req_102', 'p_santiago', 'p_valeria', 'Dra. Valeria Gómez', 'valeria.gomez@clinica.com.ar', '+54 376 433-2211', 'Chequeo cardiológico particular: Holter 24hs y Ecocardiograma Doppler', 'Estimado colega, solicito presupuesto por atención particular para estudio Holter 24 horas y ecocardiograma transtorácico con informe detallado.', 'normal', '2026-09-30', NULL, 'answered', '{"id":"prof_102","quote_request_id":"quote_req_102","items":[{"id":"item_1","concept":"Ecocardiograma bidimensional Doppler Color Transtorácico","quantity":1,"unit_price":48000,"subtotal":48000},{"id":"item_2","concept":"Monitoreo Holter digital continuo de 3 canales (24 horas)","quantity":1,"unit_price":42000,"subtotal":42000},{"id":"item_3","concept":"Consulta médica de análisis, informe escrito y recomendaciones","quantity":1,"unit_price":20000,"subtotal":20000}],"subtotal":110000,"discount_percentage":10,"discount_amount":11000,"total":99000,"currency":"ARS","estimated_duration":"Estudios en el día; informe final en 48 hs hábiles","validity_days":30,"payment_terms":"Transferencia bancaria o efectivo con 10% dto aplicado. También tarjeta de crédito en 1 pago.","notes":"Incluye equipo Holter digital liviano. Por favor traer vestimenta cómoda de dos piezas el día de colocación.","created_at":"2026-09-03T16:00:00Z"}'::jsonb, '2026-09-02T11:15:00Z', '2026-09-03T16:00:00Z'),
  ('quote_req_103', 'p_luciana', 'p_santiago', 'Dr. Santiago Albarracín', 'santiago.albarracin@recommend.ar', '+54 376 468-2910', 'Presupuesto tratamiento ortodoncia estética / alineadores', 'Hola Luciana, te consulto para cotizar un plan de alineadores transparentes para arcada superior e inferior, incluyendo estudios diagnósticos iniciales.', 'normal', NULL, NULL, 'pending', NULL, '2026-09-05T09:00:00Z', '2026-09-05T09:00:00Z');

-- Data for table: profile_disputes (2 rows)
INSERT INTO profile_disputes (id, target_person_id, claimant_first_name, claimant_last_name, claimant_email, claimant_phone, claimant_dni, claimant_auth_user_id, status, documents, explanation, extraction_warnings, admin_notes, resolved_by, resolved_at, created_at) VALUES
  ('disp_001', 'p_florencia', 'Florencia Sofía', 'Morales Benítez', 'florencia.morales.psico@gmail.com', '+54 9 376 466-9900', '35890123', 'user_carlos', 'pending', '{"dni_front_url":"https://images.unsplash.com/photo-1633265486064-086b219458ec?w=600&auto=format&fit=crop&q=80","dni_back_url":"https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80","utility_bill_url":"https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80","license_or_title_url":"https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80"}'::jsonb, 'El perfil actual fue creado con un correo anterior de prueba al que ya no tengo acceso. Adjunto mi DNI vigente y la factura de servicios de mi consultorio en Félix de Azara 1740 para transferir la titularidad de este perfil a mi cuenta actual.', NULL, NULL, NULL, NULL, '2026-09-02T14:20:00Z'),
  ('disp_002', 'p_joaquin', 'Joaquín Andrés', 'Rossi', 'j.rossi.arqui@estudiorossi.com.ar', '+54 9 376 411-2233', '33456789', 'user_joaquin', 'approved', '{"dni_front_url":"https://images.unsplash.com/photo-1633265486064-086b219458ec?w=600&auto=format&fit=crop&q=80","dni_back_url":"https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80","utility_bill_url":"https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80"}'::jsonb, 'Soy el titular del estudio. El perfil fue registrado inicialmente por un colaborador que ya no forma parte del equipo.', NULL, 'Documentación DNI y factura de servicios cotejada correctamente con domicilio profesional en 3 de Febrero 2190.', 'admin_master', '2026-08-30T16:45:00Z', '2026-08-28T10:00:00Z');

-- Data for table: dispute_audit_logs (1 rows)
INSERT INTO dispute_audit_logs (id, dispute_id, target_person_id, previous_auth_user_id, new_auth_user_id, action, admin_id, admin_notes, created_at) VALUES
  ('audit_001', 'disp_002', 'p_joaquin', 'user_old_collab', 'user_joaquin', 'approved_transfer', 'admin_master', 'Transferencia autorizada tras verificación de identidad civil DNI y factura de servicio.', '2026-08-30T16:45:00Z');

-- ==============================================================================
-- PUBLIC REDACTION VIEWS (acceso anónimo SOLO a datos de catálogo/perfil)
-- ==============================================================================
CREATE OR REPLACE VIEW public.public_persons AS
    SELECT
        id, first_name, last_name, avatar_url, bio, slug, profile_type, is_public,
        plan, plan_expires_at, profile_status, verification_level, claimed_at,
        social_links, declared_professions, declared_specialties, cta_preference,
        allow_appointments, allow_quote_requests, widget_layout,
        created_at, updated_at
    FROM public.persons
    WHERE is_public = true;

CREATE OR REPLACE VIEW public.public_places AS
    SELECT
        id, name, slug, type, status, street, city_id, province_id, country_id,
        website, verification_score, needs_review, health_coverages,
        created_at, updated_at, claim_status, google_place
    FROM public.places
    WHERE status = 'active';

GRANT SELECT ON public.public_persons TO anon, authenticated;
GRANT SELECT ON public.public_places TO anon, authenticated;

-- ==============================================================================
-- 7. INTEGRIDAD DE REPUTACIÓN (ENDORSEMENTS / ROLE_METRICS) Y STORAGE
-- ==============================================================================
CREATE OR REPLACE FUNCTION public._clamp_score_val(v JSONB)
RETURNS INT AS $$
DECLARE
  txt TEXT;
  n NUMERIC;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) NOT IN ('number', 'string') THEN
    RETURN 75;
  END IF;
  txt := trim(both '"' from v::text);
  IF txt ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    n := txt::NUMERIC;
    IF n < 0 THEN RETURN 0; END IF;
    IF n > 100 THEN RETURN 100; END IF;
    RETURN ROUND(n)::INT;
  END IF;
  RETURN 75;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.enforce_endorsement_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_apt_id TEXT;
  v_eval_req_id TEXT;
BEGIN
  IF NEW.voter_person_id IS NOT NULL AND NEW.voter_person_id = NEW.person_id THEN
    RAISE EXCEPTION 'Auto-endorsement forbidden';
  END IF;

  IF NEW.scores IS NULL OR jsonb_typeof(NEW.scores) <> 'object' THEN
    NEW.scores := '{}'::jsonb;
  END IF;

  NEW.scores := jsonb_build_object(
    'punctuality', public._clamp_score_val(NEW.scores -> 'punctuality'),
    'communication', public._clamp_score_val(NEW.scores -> 'communication'),
    'price_quality', public._clamp_score_val(NEW.scores -> 'price_quality'),
    'effectiveness', public._clamp_score_val(NEW.scores -> 'effectiveness'),
    'treatment', public._clamp_score_val(NEW.scores -> 'treatment'),
    'transparency', public._clamp_score_val(NEW.scores -> 'transparency'),
    'expertise', public._clamp_score_val(NEW.scores -> 'expertise'),
    'availability', public._clamp_score_val(NEW.scores -> 'availability'),
    'organization', public._clamp_score_val(NEW.scores -> 'organization'),
    'retention', public._clamp_score_val(NEW.scores -> 'retention')
  );

  IF auth.uid() IS NOT NULL THEN
    IF NEW.voter_person_id IS NULL OR NOT public.is_person_owner(NEW.voter_person_id) THEN
      RAISE EXCEPTION 'Voter ownership required';
    END IF;

    SELECT a.id INTO v_apt_id
    FROM public.appointment_requests a
    WHERE a.professional_person_id = NEW.person_id
      AND a.requester_person_id = NEW.voter_person_id
      AND a.status IN ('approved', 'completed')
    ORDER BY a.created_at DESC
    LIMIT 1;

    IF v_apt_id IS NOT NULL THEN
      NEW.verification_source := 'appointment';
      NEW.appointment_id := v_apt_id;
      NEW.evaluation_request_id := NULL;
      NEW.counts_toward_trust_score := true;
    ELSE
      SELECT er.id INTO v_eval_req_id
      FROM public.evaluation_requests er
      WHERE er.status = 'confirmed'
        AND (
          (er.requester_id = NEW.person_id AND (
            er.invited_evaluator_id = NEW.voter_person_id
            OR EXISTS (
              SELECT 1 FROM public.person_emails pe
              WHERE pe.person_id = NEW.voter_person_id
                AND lower(pe.email) = lower(COALESCE(er.invited_email, ''))
            )
          ))
          OR (er.requester_id = NEW.voter_person_id AND (
            er.invited_evaluator_id = NEW.person_id
            OR EXISTS (
              SELECT 1 FROM public.person_emails pe
              WHERE pe.person_id = NEW.person_id
                AND lower(pe.email) = lower(COALESCE(er.invited_email, ''))
            )
          ))
        )
      ORDER BY er.created_at DESC
      LIMIT 1;

      IF v_eval_req_id IS NOT NULL THEN
        NEW.verification_source := 'confirmed_relationship';
        NEW.evaluation_request_id := v_eval_req_id;
        NEW.appointment_id := NULL;
        NEW.counts_toward_trust_score := true;
      ELSE
        NEW.verification_source := 'none';
        NEW.counts_toward_trust_score := false;
        NEW.appointment_id := NULL;
        NEW.evaluation_request_id := NULL;
      END IF;
    END IF;
  ELSE
    NEW.counts_toward_trust_score := COALESCE(NEW.verification_source, 'none') IN ('appointment', 'confirmed_relationship');
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalculate_role_metrics_for(
  p_person_id TEXT,
  p_profession_id TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_metric_id TEXT;
  v_verif_level INT;
  v_verif_score INT;
  v_total INT := 0;
  v_verified INT := 0;
  v_unique INT := 0;
  v_would_pct NUMERIC(5, 2) := NULL;
  v_public_endorsers JSONB := '[]'::jsonb;

  v_avg_punct NUMERIC(4, 2) := 0;
  v_avg_comm NUMERIC(4, 2) := 0;
  v_avg_price NUMERIC(4, 2) := 0;
  v_avg_eff NUMERIC(4, 2) := 0;
  v_avg_treat NUMERIC(4, 2) := 0;
  v_avg_trans NUMERIC(4, 2) := 0;
  v_avg_exp NUMERIC(4, 2) := 0;
  v_avg_avail NUMERIC(4, 2) := 0;
  v_avg_org NUMERIC(4, 2) := 0;
  v_avg_ret NUMERIC(4, 2) := 0;

  v_dim_score NUMERIC := 0;
  v_vol_score INT := 0;
  v_rec_avg NUMERIC := 1.0;
  v_trust NUMERIC(5, 2) := 0;
  v_has_verified BOOLEAN := false;
  v_breakdown JSONB;
  v_top JSONB := '[]'::jsonb;
  v_bottom JSONB := '[]'::jsonb;
  v_c CONSTANT NUMERIC := 3.0;
  v_mu0 CONSTANT NUMERIC := 75.0;
BEGIN
  IF p_person_id IS NULL OR p_profession_id IS NULL THEN
    RETURN;
  END IF;

  SELECT rm.id INTO v_metric_id
  FROM public.role_metrics rm
  WHERE rm.person_id = p_person_id AND rm.profession_id = p_profession_id
  LIMIT 1;

  IF v_metric_id IS NULL THEN
    v_metric_id := 'rm_' || p_person_id || '_' || p_profession_id;
  END IF;

  SELECT COALESCE(p.verification_level, 1) INTO v_verif_level
  FROM public.persons p
  WHERE p.id = p_person_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_verif_score := CASE WHEN v_verif_level >= 2 THEN 100 WHEN v_verif_level = 1 THEN 70 ELSE 30 END;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (
      WHERE e.counts_toward_trust_score IS TRUE
         OR e.verification_source IN ('appointment', 'confirmed_relationship')
    ),
    COUNT(DISTINCT COALESCE(e.voter_person_id, 'anon:' || e.id)),
    CASE
      WHEN COUNT(*) FILTER (WHERE e.would_work_again IS NOT NULL) > 0
      THEN ROUND(
        (COUNT(*) FILTER (WHERE e.would_work_again IS TRUE))::NUMERIC * 100.0
        / (COUNT(*) FILTER (WHERE e.would_work_again IS NOT NULL))::NUMERIC
      )::NUMERIC(5, 2)
      ELSE NULL
    END
  INTO v_total, v_verified, v_unique, v_would_pct
  FROM public.endorsements e
  WHERE e.person_id = p_person_id AND e.profession_id = p_profession_id;

  IF v_total = 0 THEN
    v_breakdown := jsonb_build_object(
      'dimensions_score', 0,
      'volume_score', 0,
      'verification_score', v_verif_score,
      'verified_count', 0,
      'social_count', 0,
      'has_verified', false
    );

    INSERT INTO public.role_metrics (
      id, person_id, profession_id,
      avg_punctuality, avg_communication, avg_price_quality, avg_effectiveness,
      avg_treatment, avg_transparency, avg_expertise, avg_availability,
      avg_organization, avg_retention, trust_score, has_verified, breakdown,
      total_endorsements, verified_endorsements, unique_endorsers,
      would_work_again_pct, top_strengths, bottom_areas, public_endorsers, updated_at
    ) VALUES (
      v_metric_id, p_person_id, p_profession_id,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, v_breakdown,
      0, 0, 0, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, now()
    )
    ON CONFLICT (person_id, profession_id) DO UPDATE SET
      avg_punctuality = EXCLUDED.avg_punctuality,
      avg_communication = EXCLUDED.avg_communication,
      avg_price_quality = EXCLUDED.avg_price_quality,
      avg_effectiveness = EXCLUDED.avg_effectiveness,
      avg_treatment = EXCLUDED.avg_treatment,
      avg_transparency = EXCLUDED.avg_transparency,
      avg_expertise = EXCLUDED.avg_expertise,
      avg_availability = EXCLUDED.avg_availability,
      avg_organization = EXCLUDED.avg_organization,
      avg_retention = EXCLUDED.avg_retention,
      trust_score = EXCLUDED.trust_score,
      has_verified = EXCLUDED.has_verified,
      breakdown = EXCLUDED.breakdown,
      total_endorsements = EXCLUDED.total_endorsements,
      verified_endorsements = EXCLUDED.verified_endorsements,
      unique_endorsers = EXCLUDED.unique_endorsers,
      would_work_again_pct = EXCLUDED.would_work_again_pct,
      top_strengths = EXCLUDED.top_strengths,
      bottom_areas = EXCLUDED.bottom_areas,
      public_endorsers = EXCLUDED.public_endorsers,
      updated_at = now();
    RETURN;
  END IF;

  SELECT COALESCE(jsonb_agg(sub.obj ORDER BY sub.first_seen DESC), '[]'::jsonb)
  INTO v_public_endorsers
  FROM (
    SELECT
      p.id,
      MAX(e.created_at) AS first_seen,
      jsonb_build_object(
        'person_id', p.id,
        'first_name', p.first_name,
        'last_name', p.last_name,
        'avatar_url', p.avatar_url,
        'profile_url', '/es/p/' || p.slug
      ) AS obj
    FROM public.endorsements e
    JOIN public.persons p ON p.id = e.voter_person_id
    WHERE e.person_id = p_person_id
      AND e.profession_id = p_profession_id
      AND e.is_public IS TRUE
      AND e.voter_person_id IS NOT NULL
    GROUP BY p.id, p.first_name, p.last_name, p.avatar_url, p.slug
  ) sub;

  IF v_verified = 0 THEN
    SELECT
      ROUND(AVG(public._clamp_score_val(e.scores -> 'punctuality'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'communication'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'price_quality'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'effectiveness'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'treatment'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'transparency'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'expertise'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'availability'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'organization'))::NUMERIC, 1),
      ROUND(AVG(public._clamp_score_val(e.scores -> 'retention'))::NUMERIC, 1)
    INTO
      v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff, v_avg_treat,
      v_avg_trans, v_avg_exp, v_avg_avail, v_avg_org, v_avg_ret
    FROM public.endorsements e
    WHERE e.person_id = p_person_id AND e.profession_id = p_profession_id;

    v_has_verified := false;
    v_trust := 0;
    v_breakdown := jsonb_build_object(
      'dimensions_score', 0,
      'volume_score', 0,
      'verification_score', v_verif_score,
      'verified_count', 0,
      'social_count', v_total,
      'has_verified', false
    );
  ELSE
    WITH weighted AS (
      SELECT
        GREATEST(
          0.70::NUMERIC,
          LEAST(
            1.0::NUMERIC,
            1.0::NUMERIC - (
              GREATEST(0.0::NUMERIC, EXTRACT(EPOCH FROM (now() - COALESCE(e.ended_at, e.created_at))) / 86400.0::NUMERIC)
              / 365.0::NUMERIC
            ) * 0.15::NUMERIC
          )
        ) AS w,
        public._clamp_score_val(e.scores -> 'punctuality')::NUMERIC AS punctuality,
        public._clamp_score_val(e.scores -> 'communication')::NUMERIC AS communication,
        public._clamp_score_val(e.scores -> 'price_quality')::NUMERIC AS price_quality,
        public._clamp_score_val(e.scores -> 'effectiveness')::NUMERIC AS effectiveness,
        public._clamp_score_val(e.scores -> 'treatment')::NUMERIC AS treatment,
        public._clamp_score_val(e.scores -> 'transparency')::NUMERIC AS transparency,
        public._clamp_score_val(e.scores -> 'expertise')::NUMERIC AS expertise,
        public._clamp_score_val(e.scores -> 'availability')::NUMERIC AS availability,
        public._clamp_score_val(e.scores -> 'organization')::NUMERIC AS organization,
        public._clamp_score_val(e.scores -> 'retention')::NUMERIC AS retention
      FROM public.endorsements e
      WHERE e.person_id = p_person_id
        AND e.profession_id = p_profession_id
        AND (e.counts_toward_trust_score IS TRUE OR e.verification_source IN ('appointment', 'confirmed_relationship'))
    ),
    agg AS (
      SELECT
        SUM(w) AS sw,
        AVG(w) AS avg_w,
        SUM(w * punctuality) AS spunct,
        SUM(w * communication) AS scomm,
        SUM(w * price_quality) AS sprice,
        SUM(w * effectiveness) AS seff,
        SUM(w * treatment) AS streat,
        SUM(w * transparency) AS strans,
        SUM(w * expertise) AS sexp,
        SUM(w * availability) AS savail,
        SUM(w * organization) AS sorg,
        SUM(w * retention) AS sret
      FROM weighted
    )
    SELECT
      ROUND(((v_c * v_mu0 + spunct) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + scomm) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sprice) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + seff) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + streat) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + strans) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sexp) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + savail) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sorg) / (v_c + sw))::NUMERIC, 1),
      ROUND(((v_c * v_mu0 + sret) / (v_c + sw))::NUMERIC, 1),
      avg_w
    INTO
      v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff, v_avg_treat,
      v_avg_trans, v_avg_exp, v_avg_avail, v_avg_org, v_avg_ret, v_rec_avg
    FROM agg;

    v_dim_score := (
      v_avg_punct + v_avg_comm + v_avg_price + v_avg_eff + v_avg_treat +
      v_avg_trans + v_avg_exp + v_avg_avail + v_avg_org + v_avg_ret
    ) / 10.0;
    v_vol_score := LEAST(100, ROUND(25.0 + 75.0 * LEAST(1.0::NUMERIC, v_verified::NUMERIC / 10.0::NUMERIC)))::INT;
    v_has_verified := true;
    v_trust := ROUND((0.70 * v_dim_score + 0.15 * v_vol_score + 0.15 * v_verif_score)::NUMERIC, 1);
    v_breakdown := jsonb_build_object(
      'dimensions_score', ROUND(v_dim_score, 1),
      'volume_score', v_vol_score,
      'verification_score', v_verif_score,
      'verified_count', v_verified,
      'social_count', GREATEST(0, v_total - v_verified),
      'has_verified', true,
      'recency_weight_avg', ROUND(v_rec_avg, 2)
    );
  END IF;

  WITH ranked(metric, label, avg_val) AS (
    VALUES
      ('punctuality', 'Puntualidad y Cumplimiento', v_avg_punct),
      ('communication', 'Claridad en la Comunicación', v_avg_comm),
      ('price_quality', 'Relación Precio / Calidad', v_avg_price),
      ('effectiveness', 'Efectividad y Resultados', v_avg_eff),
      ('treatment', 'Trato Humano y Empatía', v_avg_treat),
      ('transparency', 'Transparencia y Honestidad', v_avg_trans),
      ('expertise', 'Idoneidad y Conocimiento Técnico', v_avg_exp),
      ('availability', 'Disponibilidad y Accesibilidad', v_avg_avail),
      ('organization', 'Organización e Instalaciones', v_avg_org),
      ('retention', 'Fidelización y Recomendación', v_avg_ret)
  )
  SELECT
    COALESCE((SELECT jsonb_agg(jsonb_build_object('metric', t.metric, 'label', t.label, 'avg', t.avg_val) ORDER BY t.avg_val DESC, t.metric ASC) FROM (SELECT * FROM ranked ORDER BY avg_val DESC, metric ASC LIMIT 3) t), '[]'::jsonb),
    COALESCE((SELECT jsonb_agg(jsonb_build_object('metric', b.metric, 'label', b.label, 'avg', b.avg_val) ORDER BY b.avg_val ASC, b.metric DESC) FROM (SELECT * FROM ranked ORDER BY avg_val ASC, metric DESC LIMIT 2) b), '[]'::jsonb)
  INTO v_top, v_bottom;

  INSERT INTO public.role_metrics (
    id, person_id, profession_id,
    avg_punctuality, avg_communication, avg_price_quality, avg_effectiveness,
    avg_treatment, avg_transparency, avg_expertise, avg_availability,
    avg_organization, avg_retention, trust_score, has_verified, breakdown,
    total_endorsements, verified_endorsements, unique_endorsers,
    would_work_again_pct, top_strengths, bottom_areas, public_endorsers, updated_at
  ) VALUES (
    v_metric_id, p_person_id, p_profession_id,
    v_avg_punct, v_avg_comm, v_avg_price, v_avg_eff,
    v_avg_treat, v_avg_trans, v_avg_exp, v_avg_avail,
    v_avg_org, v_avg_ret, v_trust, v_has_verified, v_breakdown,
    v_total, v_verified, v_unique,
    v_would_pct, v_top, v_bottom, v_public_endorsers, now()
  )
  ON CONFLICT (person_id, profession_id) DO UPDATE SET
    avg_punctuality = EXCLUDED.avg_punctuality,
    avg_communication = EXCLUDED.avg_communication,
    avg_price_quality = EXCLUDED.avg_price_quality,
    avg_effectiveness = EXCLUDED.avg_effectiveness,
    avg_treatment = EXCLUDED.avg_treatment,
    avg_transparency = EXCLUDED.avg_transparency,
    avg_expertise = EXCLUDED.avg_expertise,
    avg_availability = EXCLUDED.avg_availability,
    avg_organization = EXCLUDED.avg_organization,
    avg_retention = EXCLUDED.avg_retention,
    trust_score = EXCLUDED.trust_score,
    has_verified = EXCLUDED.has_verified,
    breakdown = EXCLUDED.breakdown,
    total_endorsements = EXCLUDED.total_endorsements,
    verified_endorsements = EXCLUDED.verified_endorsements,
    unique_endorsers = EXCLUDED.unique_endorsers,
    would_work_again_pct = EXCLUDED.would_work_again_pct,
    top_strengths = EXCLUDED.top_strengths,
    bottom_areas = EXCLUDED.bottom_areas,
    public_endorsers = EXCLUDED.public_endorsers,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_endorsements_recalc_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_role_metrics_for(OLD.person_id, OLD.profession_id);
    RETURN OLD;
  END IF;

  PERFORM public.recalculate_role_metrics_for(NEW.person_id, NEW.profession_id);

  IF TG_OP = 'UPDATE' AND (OLD.person_id IS DISTINCT FROM NEW.person_id OR OLD.profession_id IS DISTINCT FROM NEW.profession_id) THEN
    PERFORM public.recalculate_role_metrics_for(OLD.person_id, OLD.profession_id);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_persons_verif_recalc_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT DISTINCT profession_id FROM public.role_metrics WHERE person_id = NEW.id
    UNION
    SELECT DISTINCT profession_id FROM public.endorsements WHERE person_id = NEW.id
  LOOP
    PERFORM public.recalculate_role_metrics_for(NEW.id, r.profession_id);
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_endorsements_enforce_integrity ON public.endorsements;
CREATE TRIGGER trg_endorsements_enforce_integrity
  BEFORE INSERT OR UPDATE ON public.endorsements
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_endorsement_integrity();

DROP TRIGGER IF EXISTS trg_endorsements_recalc_metrics ON public.endorsements;
CREATE TRIGGER trg_endorsements_recalc_metrics
  AFTER INSERT OR UPDATE OR DELETE ON public.endorsements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_endorsements_recalc_metrics();

DROP TRIGGER IF EXISTS trg_persons_verif_recalc_metrics ON public.persons;
CREATE TRIGGER trg_persons_verif_recalc_metrics
  AFTER UPDATE OF verification_level ON public.persons
  FOR EACH ROW
  WHEN (OLD.verification_level IS DISTINCT FROM NEW.verification_level)
  EXECUTE FUNCTION public.trg_fn_persons_verif_recalc_metrics();

-- Supabase Storage: buckets avatars (público) y verification-docs (privado)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('avatars', 'avatars', true)
    ON CONFLICT (id) DO UPDATE SET public = true;

    INSERT INTO storage.buckets (id, name, public)
    VALUES ('verification-docs', 'verification-docs', false)
    ON CONFLICT (id) DO UPDATE SET public = false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects';

    EXECUTE 'CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT USING (bucket_id = ''avatars'')';
    EXECUTE 'CREATE POLICY "avatars_owner_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "avatars_owner_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "avatars_owner_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = ''avatars'' AND public.is_person_owner((storage.foldername(name))[1]))';

    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_select" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_insert" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_update" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "verification_docs_owner_delete" ON storage.objects';

    EXECUTE 'CREATE POLICY "verification_docs_owner_select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
    EXECUTE 'CREATE POLICY "verification_docs_owner_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = ''verification-docs'' AND public.is_person_owner((storage.foldername(name))[1]))';
  END IF;
END $$;
