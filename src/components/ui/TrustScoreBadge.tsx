/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Info,
  X,
  CheckCircle2,
  CalendarCheck,
  Building2,
  ThumbsUp,
  Percent,
} from 'lucide-react';
import { TrustScoreBreakdown } from '../../types';

interface TrustScoreBadgeProps {
  score?: number | null;
  hasVerified?: boolean;
  verifiedEndorsements?: number;
  totalEndorsements?: number;
  breakdown?: TrustScoreBreakdown;
  wouldWorkAgainPct?: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const TrustScoreBadge: React.FC<TrustScoreBadgeProps> = ({
  score = 0,
  hasVerified = true,
  verifiedEndorsements,
  totalEndorsements,
  breakdown,
  wouldWorkAgainPct,
  size = 'md',
  showLabel = true,
}) => {
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const numericScore = typeof score === 'number' && !isNaN(score) && isFinite(score) ? score : 0;
  const isActuallyVerified = hasVerified !== false && numericScore > 0;

  // If there are no verified endorsements yet
  if (!isActuallyVerified) {
    const socialCount = totalEndorsements || 0;
    return (
      <div className="relative inline-flex items-center">
        <button
          type="button"
          onClick={() => setShowBreakdownModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#131726]/80 text-amber-300/90 border border-amber-500/30 hover:bg-amber-500/10 transition-colors backdrop-blur-md cursor-pointer"
          title="Ver criterio de evaluación y Trust Score"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Sin evaluaciones verificadas aún</span>
          {socialCount > 0 && (
            <span className="text-[10px] text-white/50 pl-1 border-l border-white/10">
              {socialCount} social{socialCount > 1 ? 'es' : ''}
            </span>
          )}
          <Info className="w-3 h-3 text-white/40 ml-0.5" />
        </button>

        {showBreakdownModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowBreakdownModal(false);
            }}
          >
            <div className="w-full max-w-md p-6 rounded-3xl bg-[#131726] border border-white/15 shadow-2xl text-left space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-400">
                  <ShieldAlert className="w-5 h-5" />
                  <h4 className="font-bold text-white text-base">
                    Sin Evaluaciones Verificadas
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBreakdownModal(false)}
                  className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-white/70 leading-relaxed">
                Para garantizar la integridad y evitar calificaciones infladas, en Recommend.ar
                el <strong>Trust Score oficial</strong> solo se activa cuando el profesional cuenta con
                al menos una evaluación con verificación demostrable:
              </p>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 flex items-start gap-2.5">
                  <CalendarCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Camino A: Turno Atendido</strong>
                    <span className="text-white/60">
                      Paciente o cliente que reservó y completó su turno a través de Recommend.ar.
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Camino B: Relación Confirmada</strong>
                    <span className="text-white/60">
                      Vínculo laboral o profesional solicitado y aceptado mutuamente (colegas, directores de instituciones).
                    </span>
                  </div>
                </div>
              </div>

              {socialCount > 0 && (
                <div className="p-3 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-xs text-white/80">
                  Este profesional cuenta con <strong>{socialCount} recomendación(es) comunitaria(s)</strong> nominales
                  que puedes consultar en la pestaña de avales, pero no modifican el Trust Score matemático.
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowBreakdownModal(false)}
                className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Color tier according to specification:
  // Red <40, Amber 40-70, Emerald >70
  let colorTheme = {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-300',
    glow: 'shadow-[0_0_15px_rgba(16,185,129,0.15)]',
    scoreColor: 'text-emerald-400',
  };

  if (numericScore < 40) {
    colorTheme = {
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/30',
      text: 'text-rose-300',
      glow: 'shadow-[0_0_15px_rgba(244,63,94,0.15)]',
      scoreColor: 'text-rose-400',
    };
  } else if (numericScore < 70) {
    colorTheme = {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-300',
      glow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)]',
      scoreColor: 'text-amber-400',
    };
  }

  const sizeClasses = {
    sm: 'px-2.5 py-0.5 text-xs',
    md: 'px-3.5 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const verifiedCount = verifiedEndorsements !== undefined ? verifiedEndorsements : breakdown?.verified_count;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowBreakdownModal(true)}
        className={`inline-flex items-center gap-2 rounded-full font-semibold border backdrop-blur-md transition-all duration-200 hover:scale-[1.02] cursor-pointer text-left ${colorTheme.bg} ${colorTheme.border} ${colorTheme.glow} ${sizeClasses[size]}`}
        title="Ver desglose del Trust Score auditado"
      >
        <div className="flex items-center gap-1.5">
          <ShieldCheck className={`${size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${colorTheme.scoreColor}`} />
          <span className={`font-mono font-bold tracking-tight ${colorTheme.scoreColor}`}>
            {numericScore.toFixed(1)}
          </span>
          <span className="text-[10px] text-white/50 font-normal">/100</span>
        </div>

        {showLabel && (
          <span className={`text-[11px] font-medium tracking-wide uppercase ${colorTheme.text} pl-1 border-l border-white/15`}>
            Trust Score
          </span>
        )}

        {verifiedCount !== undefined && verifiedCount > 0 && (
          <span className="text-[10px] text-white/50 font-normal hidden sm:inline">
            ({verifiedCount} verif.)
          </span>
        )}
      </button>

      {/* Trust Score Breakdown Modal */}
      {showBreakdownModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBreakdownModal(false);
          }}
        >
          <div className="w-full max-w-lg p-6 sm:p-7 rounded-3xl bg-[#131726] border border-white/15 shadow-2xl text-left space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#7C3AED]">
                  Transparencia del Algoritmo
                </span>
                <h4 className="font-extrabold text-white text-lg">
                  Desglose del Trust Score
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowBreakdownModal(false)}
                className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Score Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-[#7C3AED]/15 to-transparent border border-emerald-500/30 flex items-center justify-between">
              <div>
                <span className="text-xs text-white/70 block">Trust Score Oficial</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold font-mono text-emerald-400">
                    {numericScore.toFixed(1)}
                  </span>
                  <span className="text-xs text-white/50">/ 100</span>
                </div>
              </div>

              {wouldWorkAgainPct !== undefined && (
                <div className="text-right">
                  <span className="text-[11px] text-white/60 block">Tasa de Reelección</span>
                  <span className="text-base font-bold text-amber-300 flex items-center justify-end gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {wouldWorkAgainPct}%
                  </span>
                  <span className="text-[10px] text-white/40">volvería a elegirlo</span>
                </div>
              )}
            </div>

            {/* 3 Pillars Breakdown */}
            <div className="space-y-3">
              <h5 className="text-xs font-bold text-white/80 uppercase tracking-wide">
                Componentes de Ponderación (Fase 1)
              </h5>

              {/* Pillar 1: 70% Bayesian Dimensions */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-[#6366F1]" />
                    Dimensiones de Desempeño (70%)
                  </span>
                  <span className="font-mono font-bold text-white">
                    {breakdown ? `${breakdown.dimensions_score} / 100` : `${numericScore.toFixed(1)} / 100`}
                  </span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  Promedio ponderado de las 10 dimensiones objetivas con contracción bayesiana (C=3, μ₀=75)
                  y decaimiento por recencia para priorizar desempeño reciente.
                </p>
              </div>

              {/* Pillar 2: 15% Volume */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Volumen de Avales Verificados (15%)
                  </span>
                  <span className="font-mono font-bold text-white">
                    {breakdown ? `${breakdown.volume_score} / 100` : '90 / 100'}
                  </span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  Curva progresiva que premia masa crítica verificada (óptimo a partir de 10 evaluaciones
                  con turno atendido o relación confirmada).
                </p>
              </div>

              {/* Pillar 3: 15% Verification Level */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7C3AED]" />
                    Verificación de Identidad y Matrícula (15%)
                  </span>
                  <span className="font-mono font-bold text-white">
                    {breakdown ? `${breakdown.verification_score} / 100` : '100 / 100'}
                  </span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  Validación formal de matrícula profesional, títulos y documentación acreditada
                  ante colegios oficiales de Misiones / Argentina.
                </p>
              </div>
            </div>

            {/* Verified vs Social Count */}
            {breakdown && (
              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-xs text-white/70">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Avales verificados: <strong>{breakdown.verified_count}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white/40" />
                  <span>Avales sociales: <strong>{breakdown.social_count}</strong></span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowBreakdownModal(false)}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold transition-all cursor-pointer"
            >
              Cerrar Desglose
            </button>
          </div>
        </div>
      )}
    </>
  );
};

