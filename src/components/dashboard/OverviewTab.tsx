/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Calendar, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import { RadarChart } from '../ui/RadarChart';
import type { GlobalTrustResult } from '../../lib/reputationCalc';
import type { RoleMetrics } from '../../types';

interface OverviewTabProps {
  isLight: boolean;
  pendingAppointmentsCount: number;
  pendingQuotesCount: number;
  completenessSteps: Array<{ title: string; completed: boolean; tab: string }>;
  completenessPercent: number;
  globalTrust: GlobalTrustResult;
  activeRolesCount: number;
  metrics: RoleMetrics | undefined;
  onSelectTab: (tab: any) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  isLight,
  pendingAppointmentsCount,
  pendingQuotesCount,
  completenessSteps,
  completenessPercent,
  globalTrust,
  activeRolesCount,
  metrics,
  onSelectTab,
}) => {
  return (
    <div className="space-y-8">
      {/* Pending Appointments Alert Banner */}
      {pendingAppointmentsCount > 0 && (
        <div className="p-4 rounded-3xl bg-amber-950/30 border border-amber-500/40 text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                ¡Tienes {pendingAppointmentsCount} solicitud{pendingAppointmentsCount > 1 ? 'es' : ''} de turno pendiente{pendingAppointmentsCount > 1 ? 's' : ''} de revisión!
              </h4>
              <p className="text-xs text-white/60">
                Pacientes registrados han solicitado citas en tus sedes de atención.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('appointments')}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-bold text-xs shadow-md transition-all shrink-0 cursor-pointer"
          >
            Revisar Solicitudes
          </button>
        </div>
      )}

      {/* Pending Quotes Alert Banner */}
      {pendingQuotesCount > 0 && (
        <div className="p-4 rounded-3xl bg-purple-950/30 border border-purple-500/40 text-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                ¡Tienes {pendingQuotesCount} solicitud{pendingQuotesCount > 1 ? 'es' : ''} de presupuesto pendiente{pendingQuotesCount > 1 ? 's' : ''}!
              </h4>
              <p className="text-xs text-white/60">
                Usuarios registrados han solicitado presupuestos formales. Responde con una proforma detallada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('quotes')}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:opacity-95 text-white font-bold text-xs shadow-md transition-all shrink-0 cursor-pointer"
          >
            Gestionar Presupuestos
          </button>
        </div>
      )}

      {/* Completeness Bar */}
      <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Completitud del Perfil Profesional</h3>
            <p className="text-xs text-white/50">
              Un perfil al 100% genera 3.4x mayor tasa de recomendación verificada.
            </p>
          </div>
          <span className="font-mono text-lg font-extrabold text-[#7C3AED]">
            {completenessPercent}%
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] rounded-full transition-all duration-500"
            style={{ width: `${completenessPercent}%` }}
          />
        </div>

        {/* Steps list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
          {completenessSteps.map((step) => (
            <button
              key={step.title}
              onClick={() => onSelectTab(step.tab as any)}
              className={`p-3 rounded-2xl text-left text-xs border flex items-center justify-between transition-all cursor-pointer ${
                step.completed
                  ? 'bg-emerald-950/20 border-emerald-500/20 text-white/80'
                  : 'bg-white/[0.02] border-white/5 text-white/50 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span className="truncate">{step.title}</span>
              {step.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <span className="text-[10px] text-[#7C3AED] font-semibold shrink-0">Completar</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div
          className={`p-6 rounded-3xl backdrop-blur-md space-y-2 transition-colors ${
            isLight
              ? 'bg-sky-100/90 border border-sky-300/80 text-sky-950 shadow-sm'
              : 'bg-[#131726]/60 border border-white/10 text-white'
          }`}
        >
          <span className={`text-xs ${isLight ? 'text-sky-900 font-semibold' : 'text-white/50 font-medium'}`}>
            Trust Score Global
          </span>
          <div className="flex items-center gap-3 pt-1">
            <TrustScoreBadge score={globalTrust.score} size="lg" />
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-2">
          <span className="text-xs text-white/50 font-medium">Recomendadores Únicos</span>
          <div className="text-3xl font-mono font-extrabold text-white">
            {globalTrust.totalUnique}
            <span className="text-xs text-white/40 font-normal font-sans ml-2">personas</span>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-2">
          <span className="text-xs text-white/50 font-medium">Lugares de Atención</span>
          <div className="text-3xl font-mono font-extrabold text-white">
            {activeRolesCount}
            <span className="text-xs text-white/40 font-normal font-sans ml-2">posiciones activas</span>
          </div>
        </div>
      </div>

      {/* Radar Preview */}
      <div className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Tu Radar de Reputación Activo</h3>
          <button
            onClick={() => onSelectTab('endorsements')}
            className="text-xs text-[#7C3AED] hover:underline cursor-pointer"
          >
            Ver desglose detallado
          </button>
        </div>
        <RadarChart metrics={metrics} size={340} />
      </div>
    </div>
  );
};
