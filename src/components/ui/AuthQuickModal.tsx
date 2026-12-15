/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DEMO_PASSWORD } from '../../data/seedData';
import { IS_DEMO_MODE } from '../../lib/storage';
import { ShieldCheck, UserPlus, LogIn, Mail, User, CreditCard, X, AlertCircle, Phone, Lock, Linkedin, Chrome, Loader2 } from 'lucide-react';

interface AuthQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
}

export const AuthQuickModal: React.FC<AuthQuickModalProps> = ({
  isOpen,
  onClose,
  title = 'Identifícate para Continuar',
  subtitle = 'Para acceder a números de contacto o solicitar turnos con profesionales certificados, debes darte de alta o iniciar sesión.',
  onSuccess,
}) => {
  const { registerUser, loginUser, loginWithGoogle, loginWithLinkedIn, resendEmailConfirmation } = useApp();

  const [isLoginTab, setIsLoginTab] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [dni, setDni] = useState('');
  const [loginQuery, setLoginQuery] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSocialLoading, setIsSocialLoading] = useState<'google' | 'linkedin' | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isResending, setIsResending] = useState(false);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setIsSocialLoading('google');
    try {
      const res = await loginWithGoogle();
      if (!res.success) {
        setIsSocialLoading(null);
        setErrorMessage(res.error || 'No se pudo iniciar sesión con Google.');
      } else {
        setIsSocialLoading(null);
        onClose();
        if (onSuccess) {
          setTimeout(() => onSuccess(), 40);
        }
      }
    } catch (err: any) {
      setIsSocialLoading(null);
      setErrorMessage(err?.message || 'Error al conectar con Google.');
    }
  };

  const handleLinkedInLogin = async () => {
    setErrorMessage(null);
    setIsSocialLoading('linkedin');
    try {
      const res = await loginWithLinkedIn();
      if (!res.success) {
        setIsSocialLoading(null);
        setErrorMessage(res.error || 'No se pudo iniciar sesión con LinkedIn.');
      } else {
        setIsSocialLoading(null);
        onClose();
        if (onSuccess) {
          setTimeout(() => onSuccess(), 40);
        }
      }
    } catch (err: any) {
      setIsSocialLoading(null);
      setErrorMessage(err?.message || 'Error al conectar con LinkedIn.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!registerPassword.trim() || registerPassword.trim().length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const res = await registerUser({
      first_name: firstName,
      last_name: lastName,
      email,
      national_id: dni,
      password: registerPassword.trim(),
    });

    if (res.success) {
      if (res.pendingEmailConfirmation) {
        // Stay open: guide the user to confirm before logging in from another
        // device. The confirmation panel offers a resend link.
        setIsLoginTab(true);
        setLoginPassword(registerPassword.trim());
        setLoginQuery(email.trim());
        setNeedsConfirmation(true);
        setConfirmationEmail(email.trim());
        setConfirmationSent(false);
        setErrorMessage(
          res.confirmationEmailSent === false
            ? 'Tu cuenta se creó, pero no pudimos enviar el correo de confirmación. Usá "Reenviar enlace" para intentarlo de nuevo.'
            : 'Tu cuenta se creó correctamente. Te enviamos un correo: confirmalo para poder iniciar sesión desde cualquier dispositivo.'
        );
      } else {
        onClose();
        if (onSuccess) {
          setTimeout(() => onSuccess(), 40);
        }
      }
    } else {
      setErrorMessage(res.error || 'Error al registrarte.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const q = loginQuery.trim();
    if (!q) {
      setErrorMessage('Ingresa tu correo, DNI o nombre registrado.');
      return;
    }

    // Non-empty password is mandatory for BOTH admin and person logins.
    if (!loginPassword.trim()) {
      setErrorMessage('Ingresa tu contraseña.');
      return;
    }

    const res = await loginUser(q, loginPassword);
    if (res.success) {
      onClose();
      if (onSuccess) {
        setTimeout(() => onSuccess(), 40);
      }
    } else {
      setErrorMessage(res.error || 'No se encontró una cuenta con esos datos. Por favor regístrate como nuevo usuario.');
      if (res.needsEmailConfirmation) {
        setNeedsConfirmation(true);
        setConfirmationEmail(q);
        setConfirmationSent(false);
      }
    }
  };

  const handleResendConfirmation = async () => {
    if (!confirmationEmail) return;
    setIsResending(true);
    const res = await resendEmailConfirmation(confirmationEmail);
    setIsResending(false);
    if (res.success) {
      setErrorMessage(null);
      setConfirmationSent(true);
    } else {
      setErrorMessage(res.error || 'No se pudo reenviar el enlace de confirmación.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-[28px] bg-[#131726] border border-white/10 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 pr-6 pl-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#6366F1]/20 to-[#7C3AED]/20 border border-[#7C3AED]/30 text-[#A78BFA] flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>
          <p className="text-xs text-white/60 leading-relaxed">{subtitle}</p>
        </div>

        {/* Social OAuth Login (Google & LinkedIn OIDC) */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isSocialLoading !== null}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-2 border border-slate-200 cursor-pointer disabled:opacity-60"
            >
              {isSocialLoading === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <Chrome className="w-4 h-4 text-[#6366F1]" />
              )}
              <span>Continuar con Google</span>
            </button>

            <button
              type="button"
              disabled={isSocialLoading !== null}
              onClick={handleLinkedInLogin}
              className="w-full py-2.5 px-3 rounded-2xl bg-[#0a66c2] hover:bg-[#004182] text-white font-semibold text-xs transition-all shadow-md shadow-[#0a66c2]/25 flex items-center justify-center gap-2 border border-[#0a66c2]/40 cursor-pointer disabled:opacity-60"
            >
              {isSocialLoading === 'linkedin' ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Linkedin className="w-4 h-4 text-white" />
              )}
              <span>Continuar con LinkedIn</span>
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-white/10"></div>
            <span className="flex-shrink mx-3 text-[10px] font-semibold text-white/40 uppercase tracking-widest">
              o mediante cuenta manual
            </span>
            <div className="flex-grow border-t border-white/10"></div>
          </div>
        </div>

        {/* Toggle Register vs Login */}
        <div className="flex justify-center">
          <div className="p-1 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(false);
                setErrorMessage(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                !isLoginTab
                  ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-md'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Nuevo Usuario (Alta Rápida)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(true);
                setErrorMessage(null);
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

        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {needsConfirmation && (
          <div className="p-3 rounded-2xl bg-violet-950/40 border border-[#7C3AED]/40 text-xs space-y-2.5">
            <div className="text-white/85 flex items-start gap-2">
              <Mail className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
              <span>
                Tu correo{confirmationEmail ? ` (${confirmationEmail})` : ''} aún no fue confirmado. Hacé clic en el enlace que
                te enviamos y luego intentá iniciar sesión de nuevo — así podrás acceder desde cualquier dispositivo.
              </span>
            </div>
            {confirmationSent ? (
              <div className="text-emerald-300">
                Reenviamos el enlace de confirmación. Revisá tu bandeja de entrada (y el spam).
              </div>
            ) : (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={isResending}
                className="w-full py-2 px-3 rounded-xl bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 border border-[#7C3AED]/40 text-[#A78BFA] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                Reenviar enlace de confirmación
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNeedsConfirmation(false);
                setConfirmationSent(false);
              }}
              className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/80 font-semibold transition-all cursor-pointer"
            >
              Ya confirmé mi correo — volver a intentar
            </button>
          </div>
        )}

        {!isLoginTab ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-white/80 block mb-1">Nombre *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Ej. Lucas"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <User className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-white/80 block mb-1">Apellido *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Ej. Benítez"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                  />
                  <User className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-white/80 block mb-1">Correo Electrónico *</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="lucas.benitez@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
                <Mail className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-white/80 block mb-1">DNI (Opcional)</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ej. 34123456"
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
                <CreditCard className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-white/80 block mb-1">Contraseña (mín 6 caracteres) *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
                <Lock className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-[11px] text-white/60 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Tus datos están protegidos. Podrás ver números directos de profesionales y gestionar solicitudes de turnos.
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Registrarme y Continuar
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-semibold text-white/80 block mb-1">
                Correo Electrónico o Nombre *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="ejemplo@recommend.ar o 'Lucas Benítez'"
                  value={loginQuery}
                  onChange={(e) => setLoginQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
                <Mail className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-white/80 block mb-1">
                {['admin', 'admin@recommend.ar'].includes(loginQuery.trim().toLowerCase()) ? 'Contraseña de Administrador *' : 'Contraseña *'}
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
                <Lock className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Iniciar Sesión
            </button>

            {IS_DEMO_MODE && (
            <>
            {/* Quick Demo Accounts */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-white/50 font-medium">
                <span>Cuentas de prueba rápida (1 clic):</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await loginUser('santiago', DEMO_PASSWORD);
                    if (res.success) {
                      onClose();
                      if (onSuccess) setTimeout(() => onSuccess(), 40);
                    } else {
                      setErrorMessage(res.error || 'No se pudo iniciar sesión.');
                    }
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white group-hover:text-[#7C3AED] truncate">
                    Dr. Santiago Albarracín
                  </div>
                  <div className="text-[10px] text-white/50">Cardiólogo • Nivel 2</div>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await loginUser('luciana', DEMO_PASSWORD);
                    if (res.success) {
                      onClose();
                      if (onSuccess) setTimeout(() => onSuccess(), 40);
                    } else {
                      setErrorMessage(res.error || 'No se pudo iniciar sesión.');
                    }
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white group-hover:text-[#7C3AED] truncate">
                    Dra. Luciana Varela
                  </div>
                  <div className="text-[10px] text-white/50">Odontóloga • Nivel 2</div>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await loginUser('florencia', DEMO_PASSWORD);
                    if (res.success) {
                      onClose();
                      if (onSuccess) setTimeout(() => onSuccess(), 40);
                    } else {
                      setErrorMessage(res.error || 'No se pudo iniciar sesión.');
                    }
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white group-hover:text-[#7C3AED] truncate">
                    Lic. Florencia Morales
                  </div>
                  <div className="text-[10px] text-white/50">Psicóloga • Nivel 1</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    // Admin access requires a password verified by the server.
                    setLoginQuery('admin');
                    setLoginPassword('');
                    setIsLoginTab(true);
                    setErrorMessage(null);
                  }}
                  className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-amber-300 truncate">
                    Super Administrador
                  </div>
                  <div className="text-[10px] text-amber-400/60">Backoffice Admin (ingresa tu contraseña)</div>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await loginUser('carlos', DEMO_PASSWORD);
                    if (res.success) {
                      onClose();
                      if (onSuccess) setTimeout(() => onSuccess(), 40);
                    } else {
                      setErrorMessage(res.error || 'No se pudo iniciar sesión.');
                    }
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer group col-span-2"
                >
                  <div className="font-semibold text-white group-hover:text-[#7C3AED] truncate">
                    Carlos Gómez (Cliente / Paciente)
                  </div>
                  <div className="text-[10px] text-white/50">Para avalar profesionales y solicitar turnos</div>
                </button>
              </div>
            </div>
            </>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
