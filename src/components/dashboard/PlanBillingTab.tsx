import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types';
import { CheckCircle2, Sparkles, Lock, AlertTriangle, ShieldAlert, Trash2 } from 'lucide-react';

export interface PlanBillingTabProps {
  currentPerson: Person;
  isIdentityVerified: boolean;
  isPublic: boolean;
  onOpenDeleteModal: () => void;
}

export const PlanBillingTab: React.FC<PlanBillingTabProps> = ({
  currentPerson,
  isIdentityVerified,
  isPublic,
  onOpenDeleteModal,
}) => {
  const { state, currentUser, premiumRequests, requestPremium } = useApp();
  const [premiumReqMsg, setPremiumReqMsg] = useState<string | null>(null);

  const pendingReq = (premiumRequests || []).find(
    (r) => r.person_id === currentPerson.id && r.status === 'pending'
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Account Details Card */}
      <div className="p-6 rounded-3xl bg-[#131726]/70 border border-white/10 backdrop-blur-md space-y-5 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#7C3AED] font-mono">
              Configuración de Cuenta
            </span>
            <h3 className="text-xl font-extrabold text-white">Mi Cuenta y Membresía</h3>
          </div>
          <span className="px-3.5 py-1 rounded-full text-xs font-bold font-mono uppercase bg-[#7C3AED]/20 text-[#7C3AED] border border-[#7C3AED]/40">
            Plan {currentPerson.plan}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="text-white/40 block text-[11px]">Correo Electrónico de Acceso</span>
            <span className="font-semibold text-white break-all">
              {state.personEmails.find((pe) => pe.person_id === currentPerson.id && pe.is_primary)?.email ||
                state.personEmails.find((pe) => pe.person_id === currentPerson.id)?.email ||
                currentUser.email ||
                'profesional@recommend.ar'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="text-white/40 block text-[11px]">Nivel de Verificación</span>
            <span className="font-semibold text-emerald-400">
              {isIdentityVerified ? 'Nivel 2 (Identidad Verificada)' : 'Nivel 1 (Básico)'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="text-white/40 block text-[11px]">Visibilidad en el Directorio</span>
            <span className={`font-semibold ${isPublic ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isPublic ? 'Público y Activo' : 'Oculto / Privado'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="text-white/40 block text-[11px]">Enlace Oficial</span>
            <span className="font-mono text-[#7C3AED] text-[11px] truncate block">
              /es/p/{currentPerson.slug}
            </span>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-white/80 pt-2 border-t border-white/10">
          <h4 className="font-bold text-white text-xs">Beneficios Incluidos en tu Plan:</h4>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Perfil profesional público e indexable en <strong>recommend.ar/es/p/{currentPerson.slug}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Motor de reputación verificada de 10 dimensiones con cálculo de Trust Score</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Generación de Códigos QR físicos para consultorios y clínicas</span>
          </div>
          {currentPerson.plan !== 'free' && (
            <div className="flex items-center gap-2 font-semibold text-[#7C3AED]">
              <Sparkles className="w-4 h-4 text-[#7C3AED] shrink-0" />
              <span>Boosting de Posicionamiento en Búsqueda (× 1.2 Multiplicativo)</span>
            </div>
          )}
          {currentPerson.plan === 'premium' && (
            <>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Turnero online: pacientes pueden solicitar citas en tus sedes</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Solicitudes de presupuesto y proformas formales</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Reclamo de titularidad de lugares y establecimientos</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Personalización de la página pública (orden y diseño de bloques)</span>
              </div>
            </>
          )}
        </div>

        {currentPerson.plan !== 'premium' && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#7C3AED]/15 to-[#06B6D4]/10 border border-[#7C3AED]/30 text-xs text-white/80 space-y-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#A78BFA] shrink-0" />
              <span className="font-bold text-white">
                ¿Querés activar el turnero, presupuestos, reclamo de lugares y personalización?
              </span>
            </div>
            <p>
              Envía una solicitud de plan Premium. El equipo de administración la recibe y la aprueba manualmente.
            </p>
            {pendingReq ? (
              <div className="p-3 rounded-xl flex items-center gap-2 font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Solicitud enviada el {new Date(pendingReq.created_at).toLocaleDateString('es-AR')}. Está pendiente de revisión por administración.
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const res = requestPremium();
                  setPremiumReqMsg(
                    res.success
                      ? '¡Solicitud enviada! El equipo la revisará a la brevedad.'
                      : res.error || 'No se pudo enviar la solicitud.'
                  );
                }}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Solicitar Plan Premium
              </button>
            )}
            {premiumReqMsg && (
              <div className="p-3 rounded-xl flex items-center gap-2 text-xs font-medium bg-emerald-950/40 border border-emerald-500/30 text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {premiumReqMsg}
              </div>
            )}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 text-xs text-white/50 space-y-1">
          <span className="font-bold text-white/80">Nota de asignación:</span>
          <p>
            El plan Pro otorga la validación de identidad y credenciales con boosting de posicionamiento y
            distinción en el directorio. El plan Premium agrega turnero, presupuestos, reclamo de lugares y
            personalización del perfil público. Las suscripciones se gestionan a través de la administración de
            recommend.ar.
          </p>
        </div>
      </div>

      {/* Danger Zone: Derecho al Olvido & Delete Account */}
      <div className="p-6 rounded-3xl bg-red-950/20 border border-red-500/20 backdrop-blur-md space-y-4 shadow-xl">
        <div className="flex items-center gap-3 text-red-400">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <div>
            <h3 className="text-base font-bold text-red-200">Derecho al Olvido y Baja de Cuenta</h3>
            <span className="text-[10px] uppercase tracking-wider font-mono text-red-400/80">
              Protección de Datos Personales • Ley 25.326
            </span>
          </div>
        </div>

        <p className="text-xs text-white/70 leading-relaxed">
          En cumplimiento con la normativa de privacidad y el <strong>Derecho al Olvido</strong>, tienes la potestad de eliminar de manera permanente tu perfil profesional, tus lugares de atención asociados, tus datos fiscales y solicitar la baja irreversible de tu cuenta de recommend.ar.
        </p>

        <div className="p-4 rounded-2xl bg-red-950/40 border border-red-500/20 text-xs text-red-200/80 space-y-2">
          <p className="font-semibold text-red-300">Consecuencias de la eliminación:</p>
          <ul className="list-disc list-inside space-y-1 text-[11px] text-white/60">
            <li>Tu perfil público (/es/p/{currentPerson.slug}) dejará de existir inmediatamente.</li>
            <li>Tus horarios, lugares de atención y canales de contacto serán suprimidos.</li>
            <li>Se cerrará tu sesión actual y tu correo no podrá ser usado para gestionar este perfil anterior.</li>
          </ul>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onOpenDeleteModal}
            className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-lg shadow-red-900/30 flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Solicitar Baja y Eliminar Perfil</span>
          </button>
        </div>
      </div>
    </div>
  );
};
