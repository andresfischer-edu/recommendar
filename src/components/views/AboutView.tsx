/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { METRIC_DEFINITIONS } from '../../lib/constants';
import {
  ShieldCheck,
  Sparkles,
  Building2,
  Lock,
  QrCode,
  HeartHandshake,
  CheckCircle2,
  Award,
  ArrowRight,
  TrendingUp,
  Fingerprint,
  Scale,
  Users,
  Search,
  KeyRound,
  UserPlus,
} from 'lucide-react';

interface AboutViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#131726]/80 border border-white/10 text-white/90 shadow-lg backdrop-blur-2xl">
          <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" />
          <span>Infraestructura de Confianza y Prestigio Profesional</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          Acerca de{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4]">
            Recommend.ar
          </span>
        </h1>

        <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-2xl mx-auto">
          Diseñamos la primera red de reputación profesional inmutable, portable y blindada criptográficamente para profesionales matriculados en Argentina.
        </p>
      </div>

      {/* The 3 Core Pillars in Depth */}
      <div className="space-y-12">
        {/* Pillar 1: Identidad y Matrícula Blindada */}
        <section className="p-8 sm:p-10 rounded-3xl bg-[#131726]/60 backdrop-blur-md border border-white/10 shadow-2xl space-y-6">
          <div className="flex items-center gap-4 pb-4 border-b border-white/10">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Identidad y Matrícula Blindada
              </h2>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
            A diferencia de directorios convencionales o reseñas anónimas, Recommend.ar valida el padrón colegiado oficial y la identidad de cada titular mediante verificación por DNI y doble factor (OTP vía WhatsApp).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <Fingerprint className="w-4 h-4 text-emerald-400" />
                <span>Cero Exposición Sensible</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                El número de DNI se anonimiza mediante hash criptográfico unidireccional y nunca se expone en la web.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Padrón Oficial y Habilitación</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                Cotejo con colegios profesionales y ministerios de salud para certificar matrículas vigentes.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Niveles de Verificación</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                Nivel 1 (Padrón precargado) y Nivel 2 (Documentación verificada y auditada por el equipo).
              </p>
            </div>
          </div>
        </section>

        {/* Pillar 2: Matriz de Reputación 10D */}
        <section className="p-8 sm:p-10 rounded-3xl bg-[#131726]/60 backdrop-blur-md border border-white/10 shadow-2xl space-y-6">
          <div className="flex items-center gap-4 pb-4 border-b border-white/10">
            <div className="w-14 h-14 rounded-2xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 flex items-center justify-center text-[#A78BFA]">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Matriz de Reputación 10D
              </h2>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
            Eliminamos las opiniones binarias o estrellas subjetivas sin contexto. Evaluamos la práctica profesional a través de 10 dimensiones estructuradas y objetivas que construyen un Radar de Confianza visible y comparable.
          </p>

          {/* 10 dimensions grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
            {METRIC_DEFINITIONS.map((m, idx) => (
              <div
                key={m.key}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md space-y-1.5 hover:bg-white/[0.06] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[#7C3AED] font-bold">0{idx + 1}</span>
                  <Award className="w-3.5 h-3.5 text-white/40" />
                </div>
                <div className="font-bold text-white text-xs">{m.label}</div>
                <p className="text-[10.5px] text-white/50 leading-snug">{m.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pillar 3: Portabilidad Multi-Establecimiento */}
        <section className="p-8 sm:p-10 rounded-3xl bg-[#131726]/60 backdrop-blur-md border border-white/10 shadow-2xl space-y-6">
          <div className="flex items-center gap-4 pb-4 border-b border-white/10">
            <div className="w-14 h-14 rounded-2xl bg-[#6366F1]/15 border border-[#6366F1]/30 flex items-center justify-center text-[#22D3EE]">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Portabilidad Multi-Establecimiento
              </h2>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
            Tu reputación te pertenece a ti, no a una clínica o sanatorio. Si cambias de lugar de atención o sumas nuevos consultorios, tu historial de recomendaciones y métricas viaja contigo intacto.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <QrCode className="w-4 h-4 text-[#22D3EE]" />
                <span>Códigos QR Dinámicos</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                Genera carteles con QR personalizados para cada consultorio o sala de espera para captura presencial inmediata.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <Building2 className="w-4 h-4 text-[#22D3EE]" />
                <span>Múltiples Sedes y Roles</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                Distingue si eres titular, empleado, prestador o consultor en cada establecimiento con horarios independientes.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <HeartHandshake className="w-4 h-4 text-[#22D3EE]" />
                <span>Atribución Cruzada</span>
              </div>
              <p className="text-[11px] text-white/50 leading-normal">
                Las instituciones también se benefician del prestigio acumulado por los profesionales que prestan servicio en sus salas.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* CTA Footer on About page */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-[#6366F1]/15 via-[#7C3AED]/20 to-[#06B6D4]/15 border border-white/15 backdrop-blur-xl text-center space-y-4">
        <h3 className="text-xl font-extrabold text-white">
          Comienza a certificar tu prestigio profesional hoy
        </h3>
        <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto">
          Reclama tu perfil precargado del padrón colegiado o regístrate en menos de 3 minutos.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('claim')}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-bold text-xs shadow-lg shadow-[#7C3AED]/25 hover:opacity-95 transition-all flex items-center justify-center gap-2"
          >
            <KeyRound className="w-4 h-4" />
            <span>Reclamar Perfil de Padrón</span>
          </button>

          <button
            onClick={() => onNavigate('search')}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#131726]/80 hover:bg-[#191D2D] border border-white/10 text-white font-semibold text-xs backdrop-blur-md transition-colors flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>Explorar Especialistas</span>
          </button>
        </div>
      </div>
    </div>
  );
};
