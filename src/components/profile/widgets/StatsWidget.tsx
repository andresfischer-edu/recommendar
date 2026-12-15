/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Person, ProfileWidgetConfig, RoleMetrics } from '../../../types';
import { Award, HeartHandshake, ShieldCheck, CheckCircle2, Star, ThumbsUp, Activity } from 'lucide-react';

interface StatsWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  metrics?: RoleMetrics;
  totalEndorsements: number;
}

export const StatsWidget: React.FC<StatsWidgetProps> = ({
  person,
  widget,
  metrics,
  totalEndorsements,
}) => {
  const density = widget.density;
  const hasVerified = metrics?.has_verified !== false && (metrics?.verified_endorsements || 0) > 0;
  const rawTrust = metrics?.trust_score;
  const trustScore = typeof rawTrust === 'number' && !isNaN(rawTrust) && isFinite(rawTrust)
    ? Math.round(rawTrust)
    : null;
  const wouldWorkAgain = metrics?.would_work_again_pct ?? 100;
  const verifiedCount = metrics?.verified_endorsements ?? 0;
  const breakdown = metrics?.breakdown;

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden flex flex-col justify-between">
      {/* Glow */}
      <div className="absolute top-0 right-0 w-60 h-60 bg-[#7C3AED]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Métricas de Reputación y Resumen'}
          </h3>
        </div>

        {/* Metric Cards Grid */}
        <div className={`grid gap-3 ${density === 'compact' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {/* Trust Score */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#6366F1]/15 via-transparent to-transparent border border-[#6366F1]/30 space-y-1">
            <span className="text-white/50 text-[11px] font-medium block">
              Índice Trust Score
            </span>
            {hasVerified && trustScore !== null && trustScore > 0 ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold font-mono text-white">
                  {trustScore}
                </span>
                <span className="text-xs text-[#22D3EE] font-mono font-bold">/100</span>
              </div>
            ) : (
              <div className="py-1">
                <span className="text-xs font-semibold text-amber-300 block">
                  Sin verificar aún
                </span>
                <span className="text-[10px] text-white/50">Requiere 1 aval verificado</span>
              </div>
            )}
            {density !== 'compact' && (
              <span className="text-[10px] text-white/50 block">
                Ponderación bayesiana con decaimiento por recencia
              </span>
            )}
          </div>

          {/* Total Endorsements */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#7C3AED]/15 via-transparent to-transparent border border-[#7C3AED]/30 space-y-1">
            <span className="text-white/50 text-[11px] font-medium block">
              Avales Certificados
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold font-mono text-white">
                {verifiedCount}
              </span>
              <span className="text-xs text-[#A78BFA] font-medium">verificados</span>
              {totalEndorsements > verifiedCount && (
                <span className="text-[10px] text-white/50 font-normal">
                  (+{totalEndorsements - verifiedCount} soc.)
                </span>
              )}
            </div>
            {density !== 'compact' && (
              <span className="text-[10px] text-white/50 block">
                Turnos completados y vínculos profesionales confirmados
              </span>
            )}
          </div>

          {/* Verification Level */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-transparent to-transparent border border-emerald-500/30 space-y-1">
            <span className="text-white/50 text-[11px] font-medium block">
              Nivel de Verificación
            </span>
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-base">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span>{person.verification_level >= 2 ? 'Nivel 2 (Oficial)' : 'Nivel 1 (Habilitado)'}</span>
            </div>
            {density !== 'compact' && (
              <span className="text-[10px] text-white/50 block">
                {person.verification_level >= 2
                  ? 'Matrícula y DNI validados con documentación'
                  : 'Identidad y perfil verificados'}
              </span>
            )}
          </div>

          {/* Recommendation Rate */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 via-transparent to-transparent border border-amber-500/30 space-y-1">
            <span className="text-white/50 text-[11px] font-medium block">
              Tasa de Reelección
            </span>
            <div className="flex items-center gap-1.5 text-amber-300 font-bold text-base">
              <ThumbsUp className="w-4 h-4 shrink-0" />
              <span className="font-mono text-2xl text-white">{wouldWorkAgain}%</span>
            </div>
            {density !== 'compact' && (
              <span className="text-[10px] text-white/50 block">
                Volvería a elegir o atenderse con el profesional
              </span>
            )}
          </div>
        </div>

        {/* Detailed mode additional analysis */}
        {density === 'detailed' && breakdown && (
          <div className="pt-3 border-t border-white/5 text-xs text-white/70 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-2xl bg-white/[0.03] border border-white/5">
                <span className="text-white/50 text-[10px] block">Dimensiones (70%)</span>
                <span className="font-mono text-white font-bold">{breakdown.dimensions_score} / 100</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/[0.03] border border-white/5">
                <span className="text-white/50 text-[10px] block">Volumen (15%)</span>
                <span className="font-mono text-white font-bold">{breakdown.volume_score} / 100</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/[0.03] border border-white/5">
                <span className="text-white/50 text-[10px] block">Habilitación (15%)</span>
                <span className="font-mono text-white font-bold">{breakdown.verification_score} / 100</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
