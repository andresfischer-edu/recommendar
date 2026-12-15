/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { EndorsementScores, RelationshipType, VerificationSource, EndorsementVisibility } from '../../types';
import { SliderMetric } from '../ui/SliderMetric';
import { METRIC_DEFINITIONS } from '../../lib/constants';
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HeartHandshake,
  ArrowLeft,
  UserCheck,
  UserPlus,
  LogIn,
  Mail,
  User,
  CreditCard,
  Lock,
  CalendarCheck,
  Building2,
  ThumbsUp,
  ThumbsDown,
  Info,
  Briefcase,
  Calendar,
  Eye,
  EyeOff,
  MessageSquare,
  Loader2,
} from 'lucide-react';

interface EndorseFlowViewProps {
  param: string; // e.g. "santiago-albarracin" or "santiago-albarracin?role=role_sant_sanlucas"
  onNavigate: (view: string, param?: string) => void;
}

export const EndorseFlowView: React.FC<EndorseFlowViewProps> = ({ param, onNavigate }) => {
  const {
    state,
    currentUser,
    currentPerson,
    getPersonBySlug,
    getRolesByPerson,
    submitEndorsement,
    hasAlreadyEndorsed,
    registerUser,
    loginUser,
    setCurrentUser,
    getEvaluationEligibility,
    isHydrating,
    ensurePersonHydrated,
  } = useApp();

  const [slug, queryString] = param.split('?');
  const roleParam = queryString ? new URLSearchParams(queryString).get('role') : null;
  const [isSlugHydrating, setIsSlugHydrating] = useState(false);

  useEffect(() => {
    let active = true;
    const cleanSlug = slug.trim();
    if (!cleanSlug) return;
    setIsSlugHydrating(true);
    ensurePersonHydrated(cleanSlug)
      .catch(() => false)
      .finally(() => {
        if (active) setIsSlugHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [slug, ensurePersonHydrated]);

  const person = getPersonBySlug(slug);
  const roles = person ? getRolesByPerson(person.id).filter((r) => r.is_active) : [];

  // Selected role
  const initialRole = roles.find((r) => r.id === roleParam) || roles[0];
  const [selectedRoleId, setSelectedRoleId] = useState<string | undefined>(initialRole?.id);

  const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0];
  const professionId = activeRole?.profession_id || person?.declared_professions[0] || 'prof_cardio';
  const professionObj = state.professions.find((p) => p.id === professionId);

  // Registration form state for visitors/guests
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDni, setRegDni] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Quick switch/login form state
  const [isLoginTab, setIsLoginTab] = useState(false);
  const [loginQuery, setLoginQuery] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // 10 Sliders initial values (default: 85 for realistic evaluation)
  const [scores, setScores] = useState<EndorsementScores>({
    punctuality: 85,
    communication: 90,
    price_quality: 85,
    effectiveness: 95,
    treatment: 95,
    transparency: 90,
    expertise: 95,
    availability: 80,
    organization: 90,
    retention: 95,
  });

  // Phase 1 Verification & Relational Inputs
  const voterId = currentUser.person_id || '';
  const isGuest = currentUser.role === 'guest' || !voterId;

  const eligibility = useMemo(() => {
    if (!voterId || !person) return null;
    return getEvaluationEligibility(voterId, person.id);
  }, [voterId, person, getEvaluationEligibility]);

  const [verificationSource, setVerificationSource] = useState<VerificationSource>('none');
  const [relationshipType, setRelationshipType] = useState<RelationshipType>('colleague');
  const [organizationOrPlace, setOrganizationOrPlace] = useState('');
  const [roleAtTime, setRoleAtTime] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [endedAt, setEndedAt] = useState('');
  const [wouldWorkAgain, setWouldWorkAgain] = useState<boolean>(true);
  const [comments, setComments] = useState('');
  const [visibility, setVisibility] = useState<EndorsementVisibility>('public');

  // Sync initial verification pathway when eligibility resolves
  useEffect(() => {
    if (!eligibility) return;
    if (eligibility.hasApprovedAppointment) {
      setVerificationSource('appointment');
      setRelationshipType('patient');
      if (activeRole?.place?.name) {
        setOrganizationOrPlace(activeRole.place.name);
      }
    } else if (eligibility.hasConfirmedRequest) {
      setVerificationSource('confirmed_relationship');
      if (eligibility.evaluationRequest?.relationship_type) {
        setRelationshipType(eligibility.evaluationRequest.relationship_type as RelationshipType);
      }
      if (eligibility.evaluationRequest?.organization_or_place) {
        setOrganizationOrPlace(eligibility.evaluationRequest.organization_or_place);
      }
      if (eligibility.evaluationRequest?.role_at_time) {
        setRoleAtTime(eligibility.evaluationRequest.role_at_time);
      }
    } else {
      // Default: if voter is professional, suggest colleague; if regular user, suggest patient
      if (currentPerson?.profile_type === 'professional') {
        setVerificationSource('confirmed_relationship');
        setRelationshipType('colleague');
      } else {
        setVerificationSource('none');
        setRelationshipType('patient');
      }
    }
  }, [eligibility, activeRole, currentPerson]);

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live average score calculation
  const averageScore = useMemo(() => {
    const values = Object.values(scores) as number[];
    const sum = values.reduce((acc: number, v: number) => acc + v, 0);
    return Number((sum / values.length).toFixed(1));
  }, [scores]);

  // Color theme for average
  let averageColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.2)]';
  if (averageScore < 40) {
    averageColor = 'text-rose-400 border-rose-500/30 bg-rose-500/10 shadow-[0_0_20px_rgba(244,63,94,0.2)]';
  } else if (averageScore <= 70) {
    averageColor = 'text-amber-400 border-amber-500/30 bg-amber-500/10 shadow-[0_0_20px_rgba(245,158,11,0.2)]';
  }

  if (!person) {
    if (isHydrating || isSlugHydrating) {
      return (
        <div className="max-w-xl mx-auto py-20 px-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto mb-4">
            <Loader2 className="w-8 h-8 text-[#06B6D4] animate-spin" />
          </div>
          <h2 className="text-lg font-bold text-white">Cargando perfil...</h2>
        </div>
      );
    }
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <h2 className="text-lg font-bold text-white">Perfil no encontrado</h2>
        <button
          onClick={() => onNavigate('search')}
          className="mt-4 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
        >
          Volver a búsqueda
        </button>
      </div>
    );
  }

  const isSelf = Boolean(voterId && voterId === person.id);
  const alreadyVoted = Boolean(voterId && hasAlreadyEndorsed(voterId, person.id, professionId));

  const handleScoreChange = (key: keyof EndorsementScores, value: number) => {
    setScores((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleRegisterUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regPassword.trim() || regPassword.trim().length < 6) {
      setRegError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const res = await registerUser({
      first_name: regFirstName,
      last_name: regLastName,
      email: regEmail,
      national_id: regDni,
      password: regPassword.trim(),
    });

    if (!res.success) {
      setRegError(res.error || 'Error al darse de alta.');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const q = loginQuery.trim().toLowerCase();
    if (!q) {
      setRegError('Ingresa tu correo o nombre.');
      return;
    }
    if (!loginPassword.trim()) {
      setRegError('Ingresa tu contraseña.');
      return;
    }

    const res = await loginUser(q, loginPassword);
    if (res.success) {
      setRegError(null);
    } else {
      setRegError(res.error || 'No se encontró una cuenta con esos datos. Por favor regístrate como nuevo usuario.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await submitEndorsement({
        person_id: person.id,
        profession_id: professionId,
        place_id: activeRole?.place_id,
        role_id: activeRole?.id,
        scores,
        is_public: visibility === 'public',
        verification_source: verificationSource,
        appointment_id: eligibility?.appointment?.id,
        evaluation_request_id: eligibility?.evaluationRequest?.id,
        relationship_type: relationshipType,
        organization_or_place: organizationOrPlace.trim() || undefined,
        role_at_time: roleAtTime.trim() || undefined,
        started_at: startedAt.trim() || undefined,
        ended_at: endedAt.trim() || undefined,
        would_work_again: wouldWorkAgain,
        visibility,
        comments: comments.trim() || undefined,
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Ocurrió un error al registrar la recomendación.');
        return;
      }

      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success Confirmation State
  if (isSubmitted) {
    const isVerifiedSource = verificationSource === 'appointment' || verificationSource === 'confirmed_relationship';
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <div className="p-8 rounded-[32px] bg-[#131726]/70 border border-white/10 shadow-2xl backdrop-blur-md text-center space-y-5 animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.25)]">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              ¡Recomendación Registrada con Éxito!
            </h2>
            <p className="text-xs text-white/60 mt-1 max-w-md mx-auto leading-relaxed">
              {isVerifiedSource ? (
                <span>
                  Tu evaluación <strong>verificada</strong> ha sido incorporada al cálculo del <strong>Trust Score oficial</strong> de{' '}
                  <strong>{person.first_name} {person.last_name}</strong> bajo ponderación bayesiana.
                </span>
              ) : (
                <span>
                  Tu evaluación comunitaria ha sido publicada en el perfil de <strong>{person.first_name} {person.last_name}</strong> como testimonio nominal de confianza social.
                </span>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 text-left space-y-2.5 text-xs">
            <div className="flex justify-between items-center text-white/80">
              <span>Evaluador:</span>
              <span className="font-semibold text-white flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                {currentUser.name}
              </span>
            </div>
            <div className="flex justify-between items-center text-white/80">
              <span>Promedio de Dimensiones:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {averageScore} / 100
              </span>
            </div>
            <div className="flex justify-between items-center text-white/80">
              <span>Vía de Verificación:</span>
              <span className="font-semibold flex items-center gap-1">
                {verificationSource === 'appointment' && (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CalendarCheck className="w-3.5 h-3.5" /> Turno Atendido en Recommend.ar
                  </span>
                )}
                {verificationSource === 'confirmed_relationship' && (
                  <span className="text-[#7C3AED] flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" /> Vínculo Profesional Confirmado
                  </span>
                )}
                {verificationSource === 'none' && (
                  <span className="text-white/60 flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> Aval Social Comunitario
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center text-white/80">
              <span>Impacto en Trust Score:</span>
              <span className="font-semibold">
                {isVerifiedSource ? (
                  <span className="text-emerald-400 font-bold">✓ Computa al Trust Score (70% Desempeño)</span>
                ) : (
                  <span className="text-amber-300">Testimonio público (sin cómputo algorítmico)</span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center text-white/80">
              <span>¿Volvería a elegirlo?:</span>
              <span className="font-semibold text-white">
                {wouldWorkAgain ? 'Sí, definitivamente' : 'No volvería a atenderse/trabajar'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-3">
            <button
              onClick={() => onNavigate('profile', person.slug)}
              className="flex-1 py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold transition-all shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
            >
              Ver Perfil Actualizado
            </button>
            <button
              onClick={() => onNavigate('search')}
              className="flex-1 py-3 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors border border-white/10 cursor-pointer"
            >
              Explorar Otros Profesionales
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {/* Back button */}
      <button
        onClick={() => onNavigate('profile', person.slug)}
        className="flex items-center gap-1.5 text-xs text-white/60 hover:text-white mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al perfil de {person.first_name} {person.last_name}
      </button>

      {/* Header Context Card */}
      <div className="p-6 sm:p-8 rounded-[32px] bg-[#131726]/60 border border-white/10 shadow-2xl backdrop-blur-md mb-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-0.5 shadow-lg shrink-0">
              {person.avatar_url ? (
                <img
                  src={person.avatar_url}
                  alt={person.first_name}
                  className="w-full h-full rounded-[14px] object-cover bg-[#131726]"
                />
              ) : (
                <div className="w-full h-full rounded-[14px] bg-[#131726] flex items-center justify-center font-bold text-[#7C3AED]">
                  {person.first_name[0]}
                </div>
              )}
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#7C3AED]">
                Formulario Oficial de Recomendación
              </span>
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Calificar a {person.first_name} {person.last_name}
              </h1>
              <p className="text-xs text-white/70 mt-0.5">
                Estás evaluando el desempeño en{' '}
                <strong className="text-[#7C3AED]">{professionObj?.name_es}</strong>
                {activeRole && (
                  <span>
                    {' '}en <strong className="text-white">{activeRole.place.name}</strong>
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Live Average Floating Pill */}
          {!isGuest && (
            <div className={`p-3.5 rounded-2xl border backdrop-blur-md text-center shrink-0 ${averageColor}`}>
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                Promedio General
              </div>
              <div className="text-2xl font-mono font-extrabold tracking-tight">
                {averageScore}
                <span className="text-xs font-normal opacity-70">/100</span>
              </div>
            </div>
          )}
        </div>

        {/* Role Selector if multiple */}
        {roles.length > 1 && !isGuest && (
          <div className="pt-3 border-t border-white/10">
            <label className="text-xs font-semibold text-white/60 block mb-2">
              Lugar donde recibiste la atención o compartiste actividad:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {roles.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setSelectedRoleId(r.id)}
                  className={`p-3 rounded-2xl text-left text-xs border transition-all cursor-pointer ${
                    selectedRoleId === r.id
                      ? 'bg-[#7C3AED]/20 text-white border-[#7C3AED]/50 font-semibold'
                      : 'bg-white/[0.03] text-white/50 border-white/5 hover:text-white'
                  }`}
                >
                  <div className="truncate font-medium text-white/90">{r.place.name}</div>
                  <div className="text-[11px] text-white/40 truncate">{r.place.street}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* GUEST BLOCKER & REGISTRATION/LOGIN CARD */}
      {isGuest ? (
        <div className="p-8 sm:p-10 rounded-[32px] bg-[#131726]/80 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
          <div className="text-center space-y-2 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 text-[#A78BFA] flex items-center justify-center mx-auto shadow-md">
              <UserPlus className="w-7 h-7" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Regístrate para Recomendar
            </h2>
            <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
              En <strong>Recommend.ar</strong> no permitimos recomendaciones anónimas ni visitantes sin verificar. La recomendación de un paciente o cliente vale lo mismo que la de un colega profesional y requiere estar dado de alta.
            </p>
          </div>

          {/* Toggle Register vs Login */}
          <div className="flex justify-center">
            <div className="p-1 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(false);
                  setRegError(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  !isLoginTab
                    ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Darse de Alta (Nuevo Usuario)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setRegError(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isLoginTab
                    ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Ya tengo Cuenta
              </button>
            </div>
          </div>

          {regError && (
            <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{regError}</span>
            </div>
          )}

          {!isLoginTab ? (
            <form onSubmit={handleRegisterUserSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">Nombre *</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="Ej. María"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                    />
                    <User className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">Apellido *</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="Ej. Fernández"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                    />
                    <User className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Correo electrónico *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="maria.fernandez@ejemplo.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <Mail className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">DNI (Opcional - para cotejo)</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. 34123456"
                    value={regDni}
                    onChange={(e) => setRegDni(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <CreditCard className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Contraseña (mín 6 caracteres) *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <Lock className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-[11px] text-white/60 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Al registrarte, tu nombre aparecerá como recomendador verificado en el perfil de {person.first_name}. Tu valoración tendrá validez en el ecosistema auditado.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Darme de Alta y Continuar Evaluación
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">
                  Correo electrónico o Nombre registrado *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Ej. carlos.gomez@ejemplo.com o 'Carlos Gómez'"
                    value={loginQuery}
                    onChange={(e) => setLoginQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <Mail className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Contraseña *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <Lock className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3.5" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sesión y Calificar
              </button>
            </form>
          )}
        </div>
      ) : (
        <>
          {/* Active Voter Banner */}
          <div className="p-4 rounded-2xl bg-[#131726]/60 border border-white/10 mb-6 backdrop-blur-md flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6366F1]/30 to-[#7C3AED]/30 border border-white/10 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                {currentPerson?.avatar_url ? (
                  <img src={currentPerson.avatar_url} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : (
                  currentUser.name[0]
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Recomendando como <strong>{currentUser.name}</strong>
                </div>
                <div className="text-[10.5px] text-white/50">
                  {currentPerson?.profile_type === 'professional' ? 'Colega Profesional' : 'Paciente / Cliente Registrado'} • Evaluación Auditada
                </div>
              </div>
            </div>

            <button
              onClick={() => setCurrentUser('guest')}
              className="text-[11px] text-white/40 hover:text-white/80 transition-colors"
            >
              Cambiar usuario
            </button>
          </div>

          {/* Integrity Blockers */}
          {isSelf && (
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex items-center gap-3 text-rose-300 text-xs mb-6 backdrop-blur-md">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>
                <strong>Auto-evaluación bloqueada:</strong> Según las reglas de integridad de Recommend.ar, no está permitido calificar tu propio perfil profesional.
              </span>
            </div>
          )}

          {alreadyVoted && !isSelf && (
            <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-center gap-3 text-amber-300 text-xs mb-6 backdrop-blur-md">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>
                <strong>Recomendación ya registrada:</strong> Ya has emitido tu recomendación nominal para este profesional en esta disciplina.
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs mb-6 backdrop-blur-md">
              {errorMessage}
            </div>
          )}

          {/* Main Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* SECCIÓN 1: VÍA DE VERIFICACIÓN (Fase 1: Camino A / B / C) */}
            <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Vía de Verificación del Aval (Fase 1)</span>
                </div>
                <span className="text-[11px] text-white/50">Criterio de confianza oficial</span>
              </div>

              {/* Status Alert if eligible for appointment or confirmed relationship */}
              {eligibility?.hasApprovedAppointment && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
                  <CalendarCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">¡Turno verificado detectado en Recommend.ar!</strong>
                    <span>
                      Encontramos el turno completado el {new Date(eligibility.appointment!.preferred_date).toLocaleDateString('es-AR')}.
                      Tu recomendación contará con <strong>Camino A (Turno Verificado)</strong> y computará al Trust Score oficial.
                    </span>
                  </div>
                </div>
              )}

              {eligibility?.hasConfirmedRequest && (
                <div className="p-3.5 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/30 text-[#A78BFA] text-xs flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">¡Vínculo profesional previamente confirmado!</strong>
                    <span>
                      Existe una solicitud de evaluación confirmada mutuamente. Tu aval contará con <strong>Camino B (Relación Confirmada)</strong>.
                    </span>
                  </div>
                </div>
              )}

              {/* Pathway Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Camino A */}
                <button
                  type="button"
                  onClick={() => setVerificationSource('appointment')}
                  className={`p-3.5 rounded-2xl border text-left text-xs transition-all cursor-pointer relative ${
                    verificationSource === 'appointment'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white ring-1 ring-emerald-500/30'
                      : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-emerald-400 mb-1">
                    <CalendarCheck className="w-4 h-4" />
                    <span>Camino A</span>
                  </div>
                  <div className="font-semibold text-white text-[11.5px] mb-1">Turno Atendido</div>
                  <div className="text-[10px] text-white/50 leading-relaxed">
                    Atención médica o servicio completado a través de Recommend.ar. Computa al Trust Score.
                  </div>
                </button>

                {/* Camino B */}
                <button
                  type="button"
                  onClick={() => setVerificationSource('confirmed_relationship')}
                  className={`p-3.5 rounded-2xl border text-left text-xs transition-all cursor-pointer relative ${
                    verificationSource === 'confirmed_relationship'
                      ? 'bg-[#7C3AED]/15 border-[#7C3AED]/50 text-white ring-1 ring-[#7C3AED]/30'
                      : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-[#7C3AED] mb-1">
                    <Building2 className="w-4 h-4" />
                    <span>Camino B</span>
                  </div>
                  <div className="font-semibold text-white text-[11.5px] mb-1">Vínculo Profesional</div>
                  <div className="text-[10px] text-white/50 leading-relaxed">
                    Colega, relación laboral o paciente de consultorio externo con vínculo acreditable.
                  </div>
                </button>

                {/* Camino C */}
                <button
                  type="button"
                  onClick={() => setVerificationSource('none')}
                  className={`p-3.5 rounded-2xl border text-left text-xs transition-all cursor-pointer relative ${
                    verificationSource === 'none'
                      ? 'bg-white/10 border-white/30 text-white ring-1 ring-white/20'
                      : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-white/60 mb-1">
                    <MessageSquare className="w-4 h-4" />
                    <span>Camino C</span>
                  </div>
                  <div className="font-semibold text-white text-[11.5px] mb-1">Aval Comunitario</div>
                  <div className="text-[10px] text-white/50 leading-relaxed">
                    Recomendación social nominal. Se publica en el perfil pero no modifica el Trust Score.
                  </div>
                </button>
              </div>

              {/* Camino B Details Form */}
              {verificationSource === 'confirmed_relationship' && (
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 animate-in fade-in">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Briefcase className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>Datos del Vínculo Profesional o Laboral</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] font-medium text-white/70 block mb-1">
                        Tipo de Vínculo *
                      </label>
                      <select
                        value={relationshipType}
                        onChange={(e) => setRelationshipType(e.target.value as RelationshipType)}
                        className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED]/50 cursor-pointer"
                      >
                        <option value="colleague" className="bg-[#131726] text-white">Colega Profesional / Médico</option>
                        <option value="patient" className="bg-[#131726] text-white">Paciente o Cliente Atendido</option>
                        <option value="employer" className="bg-[#131726] text-white">Director de Institución / Empleador</option>
                        <option value="subordinate" className="bg-[#131726] text-white">Equipo a Cargo / Residente / Supervisado</option>
                        <option value="business_partner" className="bg-[#131726] text-white">Socio / Co-fundador de Consultorio</option>
                        <option value="other" className="bg-[#131726] text-white">Otro Vínculo Institucional</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-white/70 block mb-1">
                        Institución, Hospital o Consultorio *
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Hospital Madariaga / Sanatorio San Lucas"
                        value={organizationOrPlace}
                        onChange={(e) => setOrganizationOrPlace(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-white/70 block mb-1">
                        Tu Cargo o Rol en ese momento (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Médica de Guardia / Jefe de Servicio"
                        value={roleAtTime}
                        onChange={(e) => setRoleAtTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-medium text-white/70 block mb-1">
                          Año o Fecha Inicio
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. 2022"
                          value={startedAt}
                          onChange={(e) => setStartedAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-white/70 block mb-1">
                          Fecha Fin (o 'Actual')
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. 2025"
                          value={endedAt}
                          onChange={(e) => setEndedAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Informative footer regarding Trust Score impact */}
              <div className="text-[11px] text-white/50 flex items-center gap-2 pt-1">
                <Info className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                <span>
                  {verificationSource === 'none'
                    ? 'Los avales sociales aparecen con nombre y testimonio en el perfil, pero no alteran el Trust Score oficial.'
                    : 'Los avales verificados ponderan en el Trust Score con modelo bayesiano (C=3, μ₀=75) y decaimiento por recencia.'}
                </span>
              </div>
            </div>

            {/* SECCIÓN 2: 10 DIMENSIONES DE EVALUACIÓN */}
            <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-6 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="w-4 h-4 text-[#7C3AED]" />
                  <span>10 Dimensiones de Evaluación Profesional</span>
                </div>
                <span className="text-xs text-white/50">Escala de 1 a 100</span>
              </div>

              <div className="space-y-4">
                {METRIC_DEFINITIONS.map((def) => (
                  <SliderMetric
                    key={def.key}
                    definition={def}
                    value={scores[def.key]}
                    onChange={(val) => handleScoreChange(def.key, val)}
                  />
                ))}
              </div>
            </div>

            {/* SECCIÓN 3: PREGUNTA DE REELECCIÓN & TESTIMONIO */}
            <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-5 shadow-xl">
              <div className="space-y-2">
                <label className="text-xs font-bold text-white flex items-center gap-2">
                  <ThumbsUp className="w-4 h-4 text-amber-400" />
                  <span>¿Volverías a atenderte o trabajar con {person.first_name}? *</span>
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setWouldWorkAgain(true)}
                    className={`flex-1 py-3 px-4 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      wouldWorkAgain
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md'
                        : 'bg-white/[0.03] text-white/50 border-white/5 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Sí, sin dudarlo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWouldWorkAgain(false)}
                    className={`flex-1 py-3 px-4 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      !wouldWorkAgain
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-md'
                        : 'bg-white/[0.03] text-white/50 border-white/5 hover:text-white'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>No volvería</span>
                  </button>
                </div>
              </div>

              {/* Comments Textarea */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-white/80">
                    Comentario u opinión fundamentada (Opcional)
                  </label>
                  <span className="text-[10px] text-white/40">
                    {comments.length} / 500 caracteres
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Describe tu experiencia profesional, calidez humana, puntualidad y solvencia técnica..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50 resize-none leading-relaxed"
                />
              </div>

              {/* Visibility Choice */}
              <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-white block">Visibilidad de la Recomendación</span>
                  <span className="text-[11px] text-white/50">
                    {visibility === 'public'
                      ? 'Se mostrará tu nombre en el perfil del profesional'
                      : 'Tus puntuaciones computan al índice, pero tu nombre no figurará en la lista pública'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                      visibility === 'public'
                        ? 'bg-white/15 text-white border-white/30'
                        : 'bg-white/[0.03] text-white/50 border-white/5'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Pública</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('anonymous')}
                    className={`px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                      visibility === 'anonymous'
                        ? 'bg-white/15 text-white border-white/30'
                        : 'bg-white/[0.03] text-white/50 border-white/5'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5 text-white/50" />
                    <span>Estadística</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Non-anonymous Transparency Note */}
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1 text-xs text-white/70">
              <div className="flex items-center gap-2 font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Auditoría e Integridad de Reputación</span>
              </div>
              <p className="text-[11px] text-white/50 leading-relaxed">
                Recommend.ar implementa trazabilidad criptográfica de votos y prevención de astroturfing. Todos los avales verificados quedan vinculados con registros de identidad y trazabilidad de turnos o vínculos laborales mutuos.
              </p>
            </div>

            {/* Submit Action */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSelf || alreadyVoted || isSubmitting}
                className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-sm tracking-wide shadow-xl shadow-[#7C3AED]/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                <HeartHandshake className="w-5 h-5" />
                {isSubmitting ? 'Registrando recomendación...' : 'Confirmar y Enviar Recomendación Auditada'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};
