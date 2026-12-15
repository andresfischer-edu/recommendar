/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types';
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Mail,
  Lock,
  Phone,
  Clock,
  Search,
  Building2,
  ChevronRight,
  UserCheck,
  Sparkles,
} from 'lucide-react';

interface ClaimProfileViewProps {
  slug?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const ClaimProfileView: React.FC<ClaimProfileViewProps> = ({ slug: initialSlug, onNavigate }) => {
  const {
    state,
    getPersonBySlug,
    verifyClaimIdentity,
    verifyClaimOtp,
    resendClaimOtp,
    completeClaimWithEmail,
    ensurePersonHydrated,
    isHydrating,
  } = useApp();

  // Search in padrón state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug && initialSlug !== 'search' ? initialSlug : null);
  const [isSlugHydrating, setIsSlugHydrating] = useState(false);

  useEffect(() => {
    setSelectedSlug(initialSlug && initialSlug !== 'search' ? initialSlug : null);
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    if (!selectedSlug) return;
    setIsSlugHydrating(true);
    ensurePersonHydrated(selectedSlug)
      .catch(() => false)
      .finally(() => {
        if (active) setIsSlugHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug, ensurePersonHydrated]);

  // If a slug is already provided and exists, initialize at Step 1, otherwise Step 0 (Search in padrón)
  const initialPerson = selectedSlug ? getPersonBySlug(selectedSlug) : null;
  const [currentPersonTarget, setCurrentPersonTarget] = useState<Person | null>(initialPerson || null);

  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(initialPerson ? 1 : 0);

  // Step 1 Form
  const [nationalId, setNationalId] = useState(
    initialPerson?.slug === 'martin-benitez' || initialSlug === 'martin-benitez' ? '28990123' : ''
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (selectedSlug) {
      const p = getPersonBySlug(selectedSlug);
      if (p) {
        setCurrentPersonTarget(p);
        if (p.slug === 'martin-benitez') {
          setNationalId((prev) => prev || '28990123');
        }
        setStep((prev) => (prev === 0 ? 1 : prev));
      }
    }
  }, [selectedSlug, getPersonBySlug]);

  // Direct claim eligibility check
  const isDirectClaimEligible = useMemo(() => {
    if (!currentPersonTarget) return true;
    return (
      (currentPersonTarget.origin === 'seeded' || currentPersonTarget.profile_status === 'seeded') &&
      !currentPersonTarget.identity_locked
    );
  }, [currentPersonTarget]);

  // Step 2 Form (Real Dynamic OTP Challenge)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes countdown
  const [activeSecurityCode, setActiveSecurityCode] = useState<string | null>(null);
  const [maskedPhone, setMaskedPhone] = useState<string>('+54 9 376 •••• 4455');
  const [copiedCode, setCopiedCode] = useState(false);
  const [deliveryEmail, setDeliveryEmail] = useState<string | null>(null);

  // Step 3 Form (Email)
  const [email, setEmail] = useState('');

  // Countdown timer for OTP
  useEffect(() => {
    if (step !== 2) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  // Candidates to claim from state
  const candidateProfiles = useMemo(() => {
    return state.persons.filter((p) => {
      if (p.profile_type !== 'professional') return false;
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
      const profNames = p.declared_professions
        .map((profId) => state.professions.find((pr) => pr.id === profId)?.name_es.toLowerCase() || '')
        .join(' ');
      const city = state.cities.find((c) => c.id === p.work_address?.city_id)?.name.toLowerCase() || '';

      return fullName.includes(q) || profNames.includes(q) || city.includes(q) || p.slug.includes(q);
    });
  }, [state.persons, searchQuery, state.professions, state.cities]);

  const handleSelectPerson = (person: Person) => {
    setCurrentPersonTarget(person);
    setSelectedSlug(person.slug);
    setErrorMessage(null);
    setStep(1);

    // If Dr. Martín Benítez, pre-fill DNI helper
    if (person.slug === 'martin-benitez') {
      setNationalId('28990123');
    } else {
      setNationalId('');
    }
  };

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPersonTarget) return;
    setErrorMessage(null);

    // Check direct claim eligibility
    if (!isDirectClaimEligible) {
      onNavigate('dispute', currentPersonTarget.slug);
      return;
    }

    const res = await verifyClaimIdentity(currentPersonTarget.slug, nationalId);
    if (!res.success) {
      if (res.requiresDispute) {
        setErrorMessage(res.error || 'Este perfil requiere Disputa de Identidad.');
      } else {
        setErrorMessage(res.error || 'Identidad no verificada. Verifica tu número de DNI.');
      }
      return;
    }

    if (res.verificationCode || res.simulatedOtp) {
      setActiveSecurityCode(res.verificationCode || res.simulatedOtp || null);
    } else {
      setActiveSecurityCode(null);
    }
    if (res.deliveredByEmail) {
      setDeliveryEmail(res.email || null);
    }
    if (res.maskedPhone) {
      setMaskedPhone(res.maskedPhone);
    }
    setTimeLeft(600);
    setStep(2);
  };

  const handleResendOtp = async () => {
    if (!currentPersonTarget) return;
    const res = await resendClaimOtp(currentPersonTarget.slug);
    if (res.success && res.verificationCode) {
      setActiveSecurityCode(res.verificationCode);
      if (res.maskedPhone) setMaskedPhone(res.maskedPhone);
      setTimeLeft(600);
      setErrorMessage(null);
    } else if (res.success && res.deliveredByEmail) {
      setActiveSecurityCode(null);
      setDeliveryEmail(res.email || null);
      setTimeLeft(600);
      setErrorMessage(null);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = clean;
    setOtpDigits(newDigits);

    // Auto-focus next input
    if (clean && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length === 6) {
      setOtpDigits(text.split(''));
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPersonTarget) return;
    setErrorMessage(null);

    const fullOtp = otpDigits.join('');
    const res = await verifyClaimOtp(currentPersonTarget.slug, fullOtp);
    if (!res.success) {
      setErrorMessage(res.error || 'Código de seguridad inválido o expirado.');
      return;
    }

    setStep(3);
  };

  const handleStep3Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPersonTarget) return;
    setErrorMessage(null);

    if (!email || !email.includes('@')) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }

    const res = completeClaimWithEmail(currentPersonTarget.slug, email);
    if (!res.success) {
      setErrorMessage(res.error || 'Error al completar el reclamo.');
      return;
    }

    setStep(4);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/75 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
        {/* Header Indicator */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-0.5 shadow-md">
              <div className="w-full h-full bg-[#080A12] rounded-[14px] flex items-center justify-center text-white font-bold">
                <KeyRound className="w-4 h-4 text-[#7C3AED]" />
              </div>
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">
                Reclamo de Perfil en Padrón Oficial
              </h2>
              <p className="text-[11px] text-white/50">
                Verificación de identidad profesional y toma de control
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/40 font-mono">
            <span className={step === 0 ? 'text-[#7C3AED] font-bold' : ''}>0. Buscar</span>
            <span>→</span>
            <span className={step === 1 ? 'text-[#7C3AED] font-bold' : ''}>1. Datos</span>
            <span>→</span>
            <span className={step === 2 ? 'text-[#7C3AED] font-bold' : ''}>2. OTP</span>
            <span>→</span>
            <span className={step >= 3 ? 'text-[#7C3AED] font-bold' : ''}>3. Email</span>
          </div>
        </div>

        {/* STEP 0: Search profile in padrón first */}
        {step === 0 && selectedSlug && (isHydrating || isSlugHydrating) ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-7 h-7 rounded-full border-2 border-[#7C3AED]/30 border-t-[#06B6D4] animate-spin mx-auto" />
            <p className="text-xs text-white/60">Cargando ficha profesional...</p>
          </div>
        ) : step === 0 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">
                Paso 1: Busca tu nombre o matrícula en el padrón precargado
              </h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Ingresa tu nombre, apellido o especialidad para localizar tu ficha profesional precargada de los registros colegiados provinciales y nacionales.
              </p>
            </div>

            {/* Search input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Ej: Martín Benítez, Odontología, Posadas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white placeholder:text-white/40 text-xs sm:text-sm focus:border-white/25 focus:outline-none"
              />
              <Search className="w-4 h-4 text-white/40 absolute left-4 top-3.5" />
            </div>

            {/* Candidate list */}
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {candidateProfiles.map((person) => {
                const mainProf = state.professions.find((p) => p.id === person.declared_professions[0]);
                const city = state.cities.find((c) => c.id === person.work_address?.city_id);
                const isMartin = person.slug === 'martin-benitez';
                const canDirectClaim = (person.origin === 'seeded' || person.profile_status === 'seeded') && !person.identity_locked;

                return (
                  <div
                    key={person.id}
                    className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={person.avatar_url || ''}
                        alt={person.first_name}
                        className="w-11 h-11 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
                      />
                      <div className="truncate">
                        <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 truncate">
                          <span>{person.first_name} {person.last_name}</span>
                          {canDirectClaim ? (
                            <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30">
                              Reclamo Directo
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-500/30">
                              Requiere Disputa
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#7C3AED] font-medium truncate">
                          {mainProf?.name_es || 'Profesional'} {city ? `• ${city.name}` : ''}
                        </p>
                        <p className="text-[10.5px] text-white/40 font-mono truncate">
                          {person.origin === 'seeded' ? 'Padrón Oficial' : 'Registro Directo'} • ID: {person.slug}
                        </p>
                      </div>
                    </div>

                    {canDirectClaim ? (
                      <button
                        type="button"
                        onClick={() => handleSelectPerson(person)}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-semibold text-xs tracking-wide shadow-md transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>Reclamar</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate('dispute', person.slug)}
                        className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-semibold text-xs tracking-wide transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>Disputar</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Alternative path CTA */}
            <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-white/50">¿No apareces en el padrón precargado?</span>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="text-[#7C3AED] hover:text-[#A78BFA] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Registrarte desde cero (Camino B)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Selected target preview banner when in steps 1, 2, 3 */}
        {step >= 1 && currentPersonTarget && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
            <div className="flex items-center gap-3">
              <img
                src={currentPersonTarget.avatar_url || ''}
                alt={currentPersonTarget.first_name}
                className="w-10 h-10 rounded-xl object-cover"
              />
              <div>
                <div className="font-bold text-white">
                  {currentPersonTarget.first_name} {currentPersonTarget.last_name}
                </div>
                <div className="text-white/50 text-[11px]">
                  {currentPersonTarget.slug} • Padrón Oficial
                </div>
              </div>
            </div>

            {step < 4 && (
              <button
                type="button"
                onClick={() => setStep(0)}
                className="text-xs text-[#7C3AED] hover:underline font-medium cursor-pointer"
              >
                Cambiar perfil
              </button>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1: Identity match or Dispute redirect */}
        {step === 1 && currentPersonTarget && (
          <>
            {!isDirectClaimEligible ? (
              <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">Este perfil requiere Disputa de Identidad</h3>
                    <p className="text-[11px] text-amber-300 font-mono">
                      {currentPersonTarget.identity_locked
                        ? 'Titularidad bloqueada (reclamado previamente)'
                        : 'Perfil de registro directo (sin padrón oficial previo)'}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-white/70 leading-relaxed">
                  Por razones de seguridad civil y prevención de usurpación, los perfiles con titularidad asignada o registrados independientemente no admiten Reclamo Directo vía SMS. Debés presentar una <strong>Disputa de Identidad</strong> adjuntando tu DNI y constancia de servicio para resolución administrativa.
                </p>

                <button
                  type="button"
                  onClick={() => onNavigate('dispute', currentPersonTarget.slug)}
                  className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-amber-500 to-purple-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Iniciar Disputa de Identidad con Documentación</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleStep1Submit} className="space-y-4">
                <div className="text-xs text-white/70 leading-relaxed">
                  Para validar la titularidad de este perfil precargado del padrón oficial, ingresá tu Documento Nacional de Identidad (DNI). En Argentina, el DNI es el único identificador civil; la matrícula profesional se acredita posteriormente en el Nivel 2.
                </div>

                {currentPersonTarget.slug === 'martin-benitez' && (
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-white/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white/90">Registro oficial público (Padrón Salud):</span>
                      <span className="text-[10.5px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono">
                        Padrón Disponible (Reclamo Directo)
                      </span>
                    </div>
                    <div className="flex gap-4 font-mono text-[11px] text-white/90">
                      <span>DNI cotejado: <strong>28990123</strong></span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNationalId('28990123')}
                      className="text-[11px] text-[#7C3AED] hover:text-[#A78BFA] font-medium cursor-pointer flex items-center gap-1 transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Cargar DNI del registro público</span>
                    </button>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">
                    Documento Nacional de Identidad (DNI) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 28990123"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono focus:border-white/25 focus:outline-none placeholder:text-white/30"
                  />
                  <span className="text-[10.5px] text-white/40 mt-1 block">
                    Solo números, sin puntos ni espacios
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Validar DNI y Emitir OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </>
        )}

        {/* STEP 2: OTP Verification */}
        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="space-y-5">
            <div className="text-xs text-white/70 leading-relaxed">
              {deliveryEmail ? (
                <>Hemos enviado un código de seguridad de 6 dígitos por correo electrónico a{' '}
                  <strong className="text-white font-mono">{deliveryEmail}</strong>. Revisá tu bandeja de entrada (y la carpeta de spam).</>
              ) : (
                <>Hemos emitido un código de seguridad de 6 dígitos al teléfono oficial registrado en el padrón:{' '}
                  <strong className="text-white font-mono">{maskedPhone}</strong>.</>
              )}
            </div>

            {activeSecurityCode && (
              <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/30 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
                    <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
                    <span>Código de Seguridad Emitido</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpDigits(activeSecurityCode.split(''));
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 text-[#A78BFA] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>{copiedCode ? 'Código insertado' : 'Ingresar código'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-white/70">
                  Código de verificación oficial: <strong className="text-white font-mono text-sm tracking-widest">{activeSecurityCode}</strong> (Uso único, expira en 10 min)
                </p>
              </div>
            )}

            {/* 6 Digits inputs */}
            <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  id={`otp-${idx}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  className="w-11 h-13 text-center text-xl font-mono font-extrabold rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/25 focus:outline-none"
                />
              ))}
            </div>

            {/* Timer countdown and resend */}
            <div className="flex items-center justify-between text-xs text-white/50">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                Expira en: <strong className="font-mono text-white/80">{formatTime(timeLeft)}</strong>
              </span>

              <button
                type="button"
                onClick={handleResendOtp}
                className="text-[#7C3AED] hover:underline text-[11px] font-medium cursor-pointer"
              >
                Reenviar nuevo código
              </button>
            </div>

            <button
              type="submit"
              disabled={otpDigits.join('').length < 6}
              className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Validar Código y Continuar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 3: Email linkage */}
        {step === 3 && (
          <form onSubmit={handleStep3Submit} className="space-y-4">
            <div className="text-xs text-white/70 leading-relaxed">
              Identidad validada con éxito. Ahora ingresa tu correo electrónico para vincular tu acceso permanente y recibir tus notificaciones de reputación.
            </div>

            <div>
              <label className="text-xs font-semibold text-white/80 block mb-1">
                Correo Electrónico de Autenticación *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="tu.nombre@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none pl-9 placeholder:text-white/30"
                />
                <Mail className="w-4 h-4 text-white/40 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs shadow-xl transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Finalizar Reclamo y Activar Perfil</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 4: Confirmed Success */}
        {step === 4 && currentPersonTarget && (
          <div className="text-center space-y-4 py-4 animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-white">¡Perfil Reclamado Exitosamente!</h3>
              <p className="text-xs text-white/50 mt-1 max-w-sm mx-auto">
                El perfil de <strong>{currentPersonTarget.first_name} {currentPersonTarget.last_name}</strong> ahora está activo y bajo tu control directo.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => onNavigate('dashboard')}
                className="flex-1 py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white text-xs font-bold transition-all shadow-lg hover:opacity-95 cursor-pointer"
              >
                Ir a Mi Dashboard
              </button>
              <button
                onClick={() => onNavigate('profile', currentPersonTarget.slug)}
                className="flex-1 py-3 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors border border-white/10 cursor-pointer"
              >
                Ver Mi Perfil Público
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
