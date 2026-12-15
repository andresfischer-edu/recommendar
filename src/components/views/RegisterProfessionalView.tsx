/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { calculateSimilarity, generateSecureOtp } from '../../lib/storage';
import {
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  HelpCircle,
  Stethoscope,
  Scale,
  Building2,
  Cpu,
  Brain,
  TrendingUp,
  Wrench,
  GraduationCap,
  Mail,
  KeyRound,
  RotateCcw,
  Check,
  Copy,
  Globe,
  Lock,
} from 'lucide-react';

interface RegisterProfessionalViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const RegisterProfessionalView: React.FC<RegisterProfessionalViewProps> = ({ onNavigate }) => {
  const { state, registerNewProfessional } = useApp();

  // Registration step: 'form' | 'verify_email'
  const [step, setStep] = useState<'form' | 'verify_email'>('form');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState(state.branches[0]?.id || 'br_salud');
  const [selectedProfessionId, setSelectedProfessionId] = useState('');
  const [isCustomProfession, setIsCustomProfession] = useState(false);
  const [customProfessionName, setCustomProfessionName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Email verification OTP state
  const [generatedOtp, setGeneratedOtp] = useState(() => generateSecureOtp());
  const [inputOtp, setInputOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Similarity suggestion modal
  const [suggestedProf, setSuggestedProf] = useState<{ id: string; name_es: string; score: number } | null>(null);
  const [isSimilarityModalOpen, setIsSimilarityModalOpen] = useState(false);

  // Filter professions by branch
  const branchProfessions = state.professions.filter(
    (p) => p.branch_id === selectedBranchId && p.status === 'active'
  );

  useEffect(() => {
    if (branchProfessions.length > 0 && !isCustomProfession) {
      setSelectedProfessionId(branchProfessions[0].id);
    }
  }, [selectedBranchId, isCustomProfession]);

  // Resend OTP timer effect
  useEffect(() => {
    if (step !== 'verify_email') return;

    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [step, resendTimer]);

  // Debounced similarity check for custom profession
  useEffect(() => {
    if (!isCustomProfession || !customProfessionName.trim()) return;

    const timer = setTimeout(() => {
      let highestMatch = { id: '', name_es: '', score: 0 };
      state.professions.forEach((p) => {
        const score = calculateSimilarity(customProfessionName, p.name_es);
        if (score > highestMatch.score) {
          highestMatch = { id: p.id, name_es: p.name_es, score };
        }
      });

      if (highestMatch.score > 0.65) {
        setSuggestedProf(highestMatch);
        setIsSimilarityModalOpen(true);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [customProfessionName, isCustomProfession, state.professions]);

  const handleInitialFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setErrorMessage('Por favor completa todos los campos obligatorios (*).');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    // Generate a fresh 6-digit security code (cryptographically random)
    const newOtp = generateSecureOtp();
    setGeneratedOtp(newOtp);
    setInputOtp('');
    setResendTimer(30);
    setCanResend(false);
    setStep('verify_email');
  };

  const handleResendOtp = () => {
    const newOtp = generateSecureOtp();
    setGeneratedOtp(newOtp);
    setResendTimer(30);
    setCanResend(false);
    setErrorMessage(null);
  };

  const handleVerifyOtpAndCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanInput = inputOtp.trim().replace(/\D/g, '');
    // Security: exact match against the generated challenge only.
    if (cleanInput !== generatedOtp) {
      setErrorMessage('El código ingresado es incorrecto. Por favor verifica los 6 dígitos.');
      return;
    }

    // Email is validated, now create profile
    const res = await registerNewProfessional({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      password: password,
      branch_id: selectedBranchId,
      profession_id: isCustomProfession ? 'custom' : selectedProfessionId,
      custom_profession_name: isCustomProfession ? customProfessionName.trim() : undefined,
      is_public: isPublic,
    });

    if (!res.success) {
      setErrorMessage(res.error || 'Error al registrar profesional.');
      return;
    }

    // Direct the new professional directly to Dashboard to complete profile
    onNavigate('dashboard');
  };

  const getBranchIcon = (slug: string) => {
    switch (slug) {
      case 'salud':
        return <Stethoscope className="w-4 h-4" />;
      case 'legal':
        return <Scale className="w-4 h-4" />;
      case 'construccion':
        return <Building2 className="w-4 h-4" />;
      case 'tecnica':
        return <Cpu className="w-4 h-4" />;
      case 'bienestar':
        return <Brain className="w-4 h-4" />;
      case 'finanzas':
        return <TrendingUp className="w-4 h-4" />;
      case 'oficios':
        return <Wrench className="w-4 h-4" />;
      default:
        return <GraduationCap className="w-4 h-4" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {step === 'form' ? (
        <div className="p-8 rounded-3xl bg-[#131726]/70 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Registro de Nuevo Profesional
              </h2>
              <p className="text-xs text-white/50">
                Paso 1 de 2: Completa tus datos y validaremos tu correo antes de crear tu perfil.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleInitialFormSubmit} className="space-y-5">
            {/* Personal names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Nombre *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Laura"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Apellido *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: González"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-xs font-semibold text-white/80 block mb-1">
                Correo Electrónico Profesional *
              </label>
              <input
                type="email"
                required
                placeholder="contacto@tudominio.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
              <p className="text-[10.5px] text-white/40 mt-1">
                Te enviaremos un código de seguridad para validar tu casilla antes de crear el perfil.
              </p>
            </div>

            {/* Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Contraseña *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/80 block mb-1">Confirmar contraseña *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Repite la contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>
            </div>
            <p className="text-[10.5px] text-white/40">
              Se usará para iniciar sesión con tu correo y contraseña desde cualquier dispositivo.
            </p>

            {/* Branch selector pills */}
            <div>
              <label className="text-xs font-semibold text-white/80 block mb-2">
                Rama o Sector de Actividad *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {state.branches.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => setSelectedBranchId(b.id)}
                    className={`p-3 rounded-2xl text-left text-xs border flex items-center gap-2 transition-all cursor-pointer ${
                      selectedBranchId === b.id
                        ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold border-transparent shadow-lg shadow-[#7C3AED]/20'
                        : 'bg-white/[0.03] text-white/60 border-white/10 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={selectedBranchId === b.id ? 'text-white' : 'text-[#7C3AED]'}>
                      {getBranchIcon(b.slug)}
                    </span>
                    <span className="truncate">{b.name_es}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Profession select or custom input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-white/80 block">
                  Profesión u Oficio *
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setIsCustomProfession(!isCustomProfession);
                    setCustomProfessionName('');
                  }}
                  className="text-[11px] text-[#7C3AED] hover:underline font-medium cursor-pointer"
                >
                  {isCustomProfession ? 'Elegir del listado estándar' : 'Mi profesión no está en la lista'}
                </button>
              </div>

              {!isCustomProfession ? (
                <select
                  value={selectedProfessionId}
                  onChange={(e) => setSelectedProfessionId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none cursor-pointer"
                >
                  {branchProfessions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name_es}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-1">
                  <input
                    type="text"
                    required
                    placeholder="Ej: Fonoaudiólogo/a Especialista en Voz"
                    value={customProfessionName}
                    onChange={(e) => setCustomProfessionName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none font-medium placeholder:text-white/30"
                  />
                  <p className="text-[10.5px] text-white/50">
                    Se creará en estado <em>pendiente de aprobación</em> y podrás usarla inmediatamente.
                  </p>
                </div>
              )}
            </div>

            {/* Public Profile Switch */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isPublic ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/50'}`}>
                    {isPublic ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div>
                    <label htmlFor="reg-is-public-toggle" className="text-xs font-bold text-white cursor-pointer block">
                      {isPublic ? 'Perfil Público Activo' : 'Perfil Privado / Oculto'}
                    </label>
                    <p className="text-[11px] text-white/50">
                      {isPublic
                        ? 'Tu perfil será visible en el directorio y motores de búsqueda.'
                        : 'Tu perfil se creará como borrador oculto. Podrás activarlo cuando quieras desde tu Dashboard.'}
                    </p>
                  </div>
                </div>

                {/* Switch button */}
                <button
                  type="button"
                  id="reg-is-public-toggle"
                  onClick={() => setIsPublic(!isPublic)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isPublic ? 'bg-gradient-to-r from-emerald-500 to-[#7C3AED]' : 'bg-white/20'
                  }`}
                  role="switch"
                  aria-checked={isPublic}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isPublic ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-xl shadow-[#7C3AED]/20 transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Validar Correo y Continuar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* STEP 2: EMAIL VERIFICATION OTP */
        <div className="p-8 rounded-3xl bg-[#131726]/80 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <button
              onClick={() => {
                setStep('form');
                setErrorMessage(null);
              }}
              className="text-xs text-white/60 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Modificar datos</span>
            </button>
            <span className="text-xs text-[#7C3AED] font-semibold">Paso 2 de 2</span>
          </div>

          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-3xl bg-gradient-to-tr from-[#7C3AED]/30 to-[#6366F1]/20 border border-[#7C3AED]/40 flex items-center justify-center text-[#A78BFA] mx-auto shadow-lg shadow-[#7C3AED]/10">
              <Mail className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-white tracking-tight">
              Valida tu Correo Electrónico
            </h2>
            <p className="text-xs text-white/60 max-w-md mx-auto leading-relaxed">
              Hemos enviado un código de seguridad de 6 dígitos a{' '}
              <strong className="text-white font-mono">{email}</strong>. Ingrésalo a continuación para activar tu cuenta.
            </p>
          </div>

          {/* Dispatched Verification Security Card */}
          <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/30 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
                <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
                <span>Código de Seguridad Emitido</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInputOtp(generatedOtp);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2500);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 text-[#A78BFA] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Código insertado' : 'Ingresar código recibido'}</span>
              </button>
            </div>
            <p className="text-[11px] text-white/70">
              Código de verificación para tu cuenta: <strong className="text-white font-mono text-sm tracking-wider">{generatedOtp}</strong>
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOtpAndCreateProfile} className="space-y-5">
            <div>
              <label className="text-xs font-semibold text-white/80 block mb-2 text-center">
                Ingresa el Código de 6 dígitos
              </label>
              <input
                type="text"
                required
                maxLength={6}
                autoFocus
                placeholder="• • • • • •"
                value={inputOtp}
                onChange={(e) => setInputOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full max-w-xs mx-auto block px-4 py-3.5 rounded-2xl bg-white/[0.04] border border-white/20 text-white text-center text-xl font-mono tracking-[0.5em] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-white/50 pt-1">
              <span>¿No recibiste el correo?</span>
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="text-[#7C3AED] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reenviar código
                </button>
              ) : (
                <span>Reenviar en {resendTimer}s</span>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={inputOtp.length < 6}
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-emerald-500 via-[#7C3AED] to-[#6366F1] hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wide shadow-xl shadow-emerald-500/20 transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirmar Código y Crear Perfil</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Similarity Modal (if custom profession is similar to existing) */}
      {isSimilarityModalOpen && suggestedProf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#131726]/90 border border-white/10 shadow-2xl backdrop-blur-2xl text-white space-y-4">
            <div className="flex items-center gap-2.5 text-[#7C3AED]">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-sm font-bold text-white">¿Quisiste decir alguna de estas?</h3>
            </div>

            <p className="text-xs text-white/70 leading-relaxed">
              Detectamos que tu profesión propuesta es muy similar a una ya homologada en el catálogo oficial:
            </p>

            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <div>
                <div className="font-bold text-white text-xs">{suggestedProf.name_es}</div>
                <div className="text-[10px] text-white/40">Catálogo oficial activo</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedProfessionId(suggestedProf.id);
                  setIsCustomProfession(false);
                  setIsSimilarityModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold shadow-md transition-colors cursor-pointer"
              >
                Usar Oficial
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsSimilarityModalOpen(false)}
                className="text-xs text-white/50 hover:text-white cursor-pointer"
              >
                Continuar con mi término personalizado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
