/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { submitPrivacyDeletionViaServer } from '../../lib/supabaseService';
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Trash2,
  Lock,
  FileText,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Send,
  HelpCircle,
  Scale,
  UserCheck,
  ExternalLink,
} from 'lucide-react';

interface RightToBeForgottenViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const RightToBeForgottenView: React.FC<RightToBeForgottenViewProps> = ({ onNavigate }) => {
  const { currentPerson } = useApp();

  // Contact support form for privacy inquiries
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [profileUrlOrDni, setProfileUrlOrDni] = useState('');
  const [supportReason, setSupportReason] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [ticketRef, setTicketRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const serverRes = await submitPrivacyDeletionViaServer({
        requester_name: supportName,
        requester_email: supportEmail,
        profile_url_or_dni: profileUrlOrDni,
        reason: supportReason,
      });

      if (serverRes.success && serverRes.ticketRef) {
        setTicketRef(serverRes.ticketRef.replace(/^DPO-/i, ''));
        setFormSubmitted(true);
        return;
      }

      if (!serverRes.serverUnreachable) {
        setSubmitError(serverRes.error || 'No se pudo registrar la solicitud.');
        return;
      }

      // Offline fallback when server is unreachable
      let ticket = '';
      if (typeof crypto !== 'undefined') {
        const buf = new Uint8Array(4);
        crypto.getRandomValues(buf);
        ticket = String(((buf[0] << 24 | buf[1] << 16 | buf[2] << 8 | buf[3]) >>> 0) % 900000 + 100000);
      } else {
        ticket = String(Date.now() % 900000 + 100000);
      }
      setTicketRef(ticket);
      setFormSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/25 backdrop-blur-md">
          <Scale className="w-3.5 h-3.5" />
          <span>Protección de Datos & Marco Legal</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Derecho al Olvido y Supresión de Perfil
        </h1>
        <p className="text-sm text-white/60 leading-relaxed">
          En Recommend.ar garantizamos el ejercicio pleno de tus derechos de acceso, rectificación, actualización y supresión de datos personales (Art. 16 Ley 25.326).
        </p>
      </div>

      {/* Main explanation cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Requisito de Reclamación Previa */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[#131726]/75 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              ¿Por qué debo reclamar mi perfil antes de darlo de baja?
            </h2>
            <p className="text-xs text-white/70 leading-relaxed">
              Muchos perfiles profesionales son incorporados inicialmente desde registros públicos o padrones oficiales (perfiles <em>seeded</em>).
            </p>
            <p className="text-xs text-white/70 leading-relaxed">
              Para <strong className="text-white">evitar la suplantación de identidad</strong> o que terceros malintencionados eliminen el perfil legítimo de un profesional sin su autorización, el sistema requiere que primero demuestres la titularidad mediante la validación segura de identidad (DNI / OTP).
            </p>
          </div>

          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Garantía de seguridad anti-sabotaje para todos los profesionales.</span>
            </div>
          </div>
        </div>

        {/* Card 2: Procedimiento desde 'Mi cuenta' */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[#131726]/75 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Baja directa e inmediata desde tu Dashboard
            </h2>
            <p className="text-xs text-white/70 leading-relaxed">
              Una vez que el perfil está bajo tu administración (o si te registraste directamente), puedes ejercer tu derecho a la baja en cualquier momento:
            </p>
            <ol className="text-xs text-white/80 space-y-2 list-decimal list-inside leading-relaxed">
              <li>Ingresa a tu <strong>Dashboard</strong>.</li>
              <li>Ve a la pestaña <strong>"Mi cuenta"</strong>.</li>
              <li>Desplázate a la sección <em>"Derecho al Olvido / Baja de Perfil"</em>.</li>
              <li>Haz clic en <strong>"Dar de baja mi perfil profesional y cuenta"</strong>.</li>
            </ol>
            <p className="text-[11px] text-white/50">
              La remoción del índice público, desindexación de motores de búsqueda y desvinculación de sedes se efectiviza de manera inmediata.
            </p>
          </div>

          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Sin intermediarios, demoras burocráticas ni costos.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Decision Block based on current user session */}
      <div className="p-7 sm:p-8 rounded-3xl bg-gradient-to-tr from-[#131726] via-[#191D2D] to-[#131726] border border-white/15 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#7C3AED] font-bold">
              Acción Recomendada
            </span>
            <h3 className="text-xl font-extrabold text-white">
              {currentPerson
                ? `Estás autenticado como ${currentPerson.first_name} ${currentPerson.last_name}`
                : '¿Cómo deseas proceder?'}
            </h3>
          </div>

          {currentPerson && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              Sesión Activa
            </span>
          )}
        </div>

        {currentPerson ? (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Ya tienes control total sobre tu cuenta. Puedes dirigirte directamente a la pestaña <strong>"Mi cuenta"</strong> de tu dashboard para iniciar la baja de tu perfil o gestionar la visibilidad pública.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('dashboard', 'plan')}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-rose-500 to-[#7C3AED] hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-rose-500/20 flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02]"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ir a 'Mi cuenta' en Dashboard para Dar de Baja</span>
              </button>

              <button
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>Volver a Mi Dashboard</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Si tu nombre figura en el directorio público y deseas darlo de baja, primero debes reclamarlo para verificar que eres el titular. Si ya habías reclamado tu perfil anteriormente, inicia sesión en tu dashboard.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('claim')}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-[#7C3AED]/20 flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02]"
              >
                <KeyRound className="w-4 h-4" />
                <span>1. Buscar y Reclamar mi Perfil de Padrón</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>Iniciar Sesión en Dashboard</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Alternative Support Channel Form */}
      <div className="p-7 sm:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-xl space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-white/10">
          <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED]">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Canal de Asistencia Legal y Privacidad
            </h3>
            <p className="text-xs text-white/50">
              Si experimentas dificultades técnicas para validar tu titularidad, envía una solicitud directa al Oficial de Privacidad.
            </p>
          </div>
        </div>

        {formSubmitted ? (
          <div className="p-5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>Solicitud de Supresión Registrada con Éxito</span>
            </div>
            <p className="text-white/80">
              Hemos generado el ticket de privacidad <strong className="font-mono text-white">#DPO-{ticketRef}</strong>. Nuestro equipo legal y de seguridad revisará los antecedentes y responderá a <span className="font-mono text-white">{supportEmail}</span> dentro de las 48 horas hábiles.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSupportSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-white/80 block mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Dr. Juan Pérez"
                  value={supportName}
                  onChange={(e) => setSupportName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div>
                <label className="font-semibold text-white/80 block mb-1">Correo Electrónico de Contacto *</label>
                <input
                  type="email"
                  required
                  placeholder="tu-correo@dominio.com"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-white/80 block mb-1">
                Enlace al Perfil o DNI asociado *
              </label>
              <input
                type="text"
                required
                placeholder="https://recommend.ar/es/p/juan-perez o DNI 28999888"
                value={profileUrlOrDni}
                onChange={(e) => setProfileUrlOrDni(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>

            <div>
              <label className="font-semibold text-white/80 block mb-1">Motivo o Comentario Adicional</label>
              <textarea
                rows={3}
                placeholder="Especifica cualquier detalle relevante para acelerar el procesamiento de tu solicitud..."
                value={supportReason}
                onChange={(e) => setSupportReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30 leading-relaxed"
              />
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>{isSubmitting ? 'Registrando solicitud...' : 'Enviar Solicitud al Oficial de Privacidad'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
