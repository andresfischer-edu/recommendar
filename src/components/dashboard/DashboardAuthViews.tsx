import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { clearPendingEmailConfirmation } from '../../lib/storage';
import {
  Sparkles,
  Chrome,
  Linkedin,
  User,
  KeyRound,
  AlertTriangle,
  Mail,
  Loader2,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Lock,
} from 'lucide-react';

export interface DashboardLoginViewProps {
  onLoggedIn: () => void;
  onNavigate: (view: string, param?: string) => void;
}

export const DashboardLoginView: React.FC<DashboardLoginViewProps> = ({ onLoggedIn, onNavigate }) => {
  const { loginUser, loginWithGoogle, loginWithLinkedIn, resendEmailConfirmation } = useApp();
  const [loginEmailOrDni, setLoginEmailOrDni] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSocialLoading, setIsSocialLoading] = useState<'google' | 'linkedin' | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleGoogleSocial = async () => {
    setLoginError(null);
    setIsSocialLoading('google');
    try {
      const res = await loginWithGoogle();
      if (!res.success) {
        setIsSocialLoading(null);
        setLoginError('Servicio no disponible');
      }
    } catch {
      setIsSocialLoading(null);
      setLoginError('Servicio no disponible');
    }
  };

  const handleLinkedInSocial = async () => {
    setLoginError(null);
    setIsSocialLoading('linkedin');
    try {
      const res = await loginWithLinkedIn();
      if (!res.success) {
        setIsSocialLoading(null);
        setLoginError('Servicio no disponible');
      }
    } catch {
      setIsSocialLoading(null);
      setLoginError('Servicio no disponible');
    }
  };

  const handleDirectLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const identifier = loginEmailOrDni.trim();
    if (!identifier) {
      setLoginError('Por favor ingresa tu correo electrónico, DNI o usuario.');
      return;
    }

    const res = await loginUser(identifier, password);
    if (res.success) {
      onLoggedIn();
    } else if (res.needsEmailConfirmation) {
      setNeedsConfirmation(true);
      setConfirmationEmail(identifier);
      setConfirmationSent(false);
      setLoginError(res.error || 'Tu correo aún no fue confirmado.');
    } else {
      setLoginError(res.error || 'Credenciales inválidas. Verifica los datos ingresados.');
    }
  };

  const handleResendConfirmation = async () => {
    if (!confirmationEmail) return;
    setIsResending(true);
    try {
      const res = await resendEmailConfirmation(confirmationEmail);
      if (res.success) {
        setConfirmationSent(true);
        setLoginError(null);
      } else {
        setLoginError(res.error || 'No se pudo reenviar el enlace. Intentá de nuevo.');
      }
    } catch {
      setLoginError('No se pudo reenviar el enlace. Intentá de nuevo.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-in fade-in">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#131726]/80 text-white/90 border border-white/10 backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" />
          Portal de Acceso para Profesionales
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Iniciar Sesión en tu Dashboard
        </h2>
        <p className="text-xs sm:text-sm text-white/60">
          Gestiona tus recomendaciones, sedes de atención, códigos QR y radar de confianza 10D.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/80 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isSocialLoading !== null}
              onClick={handleGoogleSocial}
              className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 border border-slate-200 cursor-pointer disabled:opacity-60"
            >
              {isSocialLoading === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <Chrome className="w-4 h-4 text-[#6366F1]" />
              )}
              <span>Ingresar con Google</span>
            </button>

            <button
              type="button"
              disabled={isSocialLoading !== null}
              onClick={handleLinkedInSocial}
              className="w-full py-3 px-4 rounded-2xl bg-[#0a66c2] hover:bg-[#004182] text-white font-semibold text-xs sm:text-sm transition-all shadow-md shadow-[#0a66c2]/25 flex items-center justify-center gap-2 border border-[#0a66c2]/40 cursor-pointer disabled:opacity-60"
            >
              {isSocialLoading === 'linkedin' ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Linkedin className="w-4 h-4 text-white" />
              )}
              <span>Ingresar con LinkedIn</span>
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-white/10"></div>
            <span className="flex-shrink mx-3 text-[10px] font-semibold text-white/40 uppercase tracking-widest">
              o credenciales directas
            </span>
            <div className="flex-grow border-t border-white/10"></div>
          </div>
        </div>

        <form onSubmit={handleDirectLoginSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">
              Correo electrónico registrado o Usuario Administrador *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="ej: tu.email@ejemplo.com o admin"
                value={loginEmailOrDni}
                onChange={(e) => setLoginEmailOrDni(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs sm:text-sm placeholder:text-white/40 focus:outline-none focus:border-white/30"
              />
              <User className="w-4 h-4 text-white/40 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">
              Contraseña de Acceso
            </label>
            <div className="relative">
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs sm:text-sm placeholder:text-white/40 focus:outline-none focus:border-white/30"
              />
              <KeyRound className="w-4 h-4 text-white/40 absolute left-3.5 top-3.5" />
            </div>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {needsConfirmation && (
            <div className="p-3 rounded-2xl bg-violet-950/40 border border-[#7C3AED]/40 text-xs space-y-2.5">
              <div className="text-white/85 flex items-start gap-2">
                <Mail className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
                <span>
                  Tu correo{confirmationEmail ? ` (${confirmationEmail})` : ''} aún no fue confirmado. Hacé clic en el enlace que
                  te enviamos y luego intentá iniciar sesión de nuevo — así podrás acceder a tu panel desde cualquier dispositivo.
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
                  setLoginError(null);
                }}
                className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/80 font-semibold transition-all cursor-pointer"
              >
                Ya confirmé mi correo — volver a intentar
              </button>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-xl shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Ingresar a Mi Panel</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('claim')}
            className="text-[#7C3AED] hover:text-[#A78BFA] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>¿Estás en el padrón? Reclamar Perfil</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="text-white/70 hover:text-white font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Registrarme como Nuevo Profesional</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export interface PendingEmailConfirmationViewProps {
  email: string;
  onNavigate: (view: string, param?: string) => void;
}

export const PendingEmailConfirmationView: React.FC<PendingEmailConfirmationViewProps> = ({ email, onNavigate }) => {
  const { currentUser, resendEmailConfirmation, logoutUser, loginUser } = useApp();
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rechecking, setRechecking] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!password) {
      setLoginError('Ingresá tu contraseña para acceder desde este dispositivo.');
      return;
    }
    setIsLoggingIn(true);
    try {
      const res = await loginUser(email, password);
      if (res.success) {
        clearPendingEmailConfirmation();
        window.location.reload();
        return;
      }
      if (res.needsEmailConfirmation) {
        setLoginError('Tu correo todavía no figura como confirmado. Revisá el enlace o reenvialo.');
      } else {
        setLoginError(res.error || 'No se pudo iniciar sesión. Verificá tu contraseña.');
      }
    } catch {
      setLoginError('No se pudo iniciar sesión. Intentá de nuevo.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleResendConfirmation = async () => {
    setIsResending(true);
    setErrorMessage(null);
    try {
      const res = await resendEmailConfirmation(email);
      if (res.success) {
        setConfirmationSent(true);
      } else {
        setErrorMessage(res.error || 'No se pudo reenviar el enlace. Intentá de nuevo.');
      }
    } catch {
      setErrorMessage('No se pudo reenviar el enlace. Intentá de nuevo.');
    } finally {
      setIsResending(false);
    }
  };

  const handleRecheck = async () => {
    setRechecking(true);
    setErrorMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) {
        clearPendingEmailConfirmation();
        window.location.reload();
        return;
      }
      setShowLogin(true);
      setLoginError(null);
      setErrorMessage('No detectamos una sesión activa en este dispositivo. Iniciá sesión con tu contraseña para continuar.');
    } catch {
      setShowLogin(true);
      setErrorMessage('No pudimos verificar la sesión. Iniciá sesión con tu contraseña para continuar.');
    } finally {
      setRechecking(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-in fade-in">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#7C3AED]/15 text-[#A78BFA] border border-[#7C3AED]/30 backdrop-blur-md">
          <Mail className="w-3.5 h-3.5" />
          Confirmación de Correo Pendiente
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Casi estás listo para ingresar a tu panel
        </h2>
        <p className="text-xs sm:text-sm text-white/60">
          Tu cuenta fue creada correctamente. Solo falta confirmar tu correo electrónico.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/80 border border-[#7C3AED]/30 shadow-2xl backdrop-blur-2xl space-y-6">
        <div className="p-5 rounded-2xl bg-gradient-to-r from-[#7C3AED]/15 to-[#06B6D4]/10 border border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] flex items-center justify-center text-white font-bold text-sm">
              {(currentUser.name || 'U').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-white font-bold text-sm truncate">{currentUser.name || 'Tu usuario'}</div>
              <div className="text-white/50 text-xs truncate">{email}</div>
            </div>
            <Sparkles className="w-4 h-4 text-[#A78BFA] shrink-0" />
          </div>
        </div>

        <div className="text-xs text-white/70 leading-relaxed">
          Para terminar de activar tu perfil y acceder a <strong>Mis Lugares</strong>, el turnero y tus
          recomendaciones, necesitás <strong className="text-[#A78BFA]">confirmar tu correo</strong>:
          <div className="mt-3 p-3 rounded-2xl bg-violet-950/40 border border-[#7C3AED]/40 flex items-start gap-2">
            <Mail className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
            <span>
              Te enviamos un enlace de confirmación a <strong className="text-white">{email}</strong>. Hacé clic en ese
              enlace y luego tocá el botón de abajo para refrescar tu sesión.
            </span>
          </div>
        </div>

        {confirmationSent ? (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Reenviamos el enlace de confirmación. Revisá tu bandeja de entrada (y el spam).
          </div>
        ) : (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={isResending}
            className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isResending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Reenviar enlace de confirmación
          </button>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleRecheck}
          disabled={rechecking}
          className="w-full py-2.5 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white/90 font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {rechecking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Ya confirmé mi correo — Refrescar sesión
        </button>

        {showLogin && (
          <>
            <div className="flex items-center gap-3">
              <span className="flex-1 h-px bg-white/10" />
              <span className="text-[10px] uppercase tracking-wider text-white/40">o</span>
              <span className="flex-1 h-px bg-white/10" />
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              <p className="text-[11px] text-white/60 text-center leading-relaxed">
                Este dispositivo no tiene una sesión activa de tu cuenta. Ingresá tu contraseña para iniciar sesión acá.
              </p>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                  autoFocus
                  className="w-full pl-10 pr-3 py-3 rounded-full bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/60 transition-colors"
                />
              </div>
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-[11px] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Iniciar sesión
              </button>
            </form>
          </>
        )}

        <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-white/60 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            ← Volver al inicio
          </button>
          <span className="text-white/20">|</span>
          <button
            type="button"
            onClick={() => logoutUser()}
            className="text-white/60 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Usar otra cuenta
          </button>
        </div>
      </div>
    </div>
  );
};
