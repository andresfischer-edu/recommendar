/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Person, ProfileWidgetConfig, RoleMetrics, EndorsementScores } from '../../../types';
import { RadarChart } from '../../ui/RadarChart';
import { METRIC_DEFINITIONS } from '../../../lib/constants';
import {
  Sparkles,
  TrendingUp,
  Award,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';

interface RadarWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  metrics?: RoleMetrics;
  totalEndorsements: number;
}

export const RadarWidget: React.FC<RadarWidgetProps> = ({
  person,
  widget,
  metrics,
  totalEndorsements,
}) => {
  const density = widget.density;
  const showStrengths = widget.customSettings?.showStrengths !== false;

  // Radar scores
  const scores: EndorsementScores = metrics
    ? {
        punctuality: metrics.avg_punctuality ?? 85,
        communication: metrics.avg_communication ?? 90,
        price_quality: metrics.avg_price_quality ?? 85,
        effectiveness: metrics.avg_effectiveness ?? 90,
        treatment: metrics.avg_treatment ?? 92,
        transparency: metrics.avg_transparency ?? 88,
        expertise: metrics.avg_expertise ?? 90,
        availability: metrics.avg_availability ?? 85,
        organization: metrics.avg_organization ?? 88,
        retention: metrics.avg_retention ?? 90,
      }
    : {
        punctuality: 85,
        communication: 90,
        price_quality: 85,
        effectiveness: 90,
        treatment: 92,
        transparency: 88,
        expertise: 90,
        availability: 85,
        organization: 88,
        retention: 90,
      };

  // Identify top strengths and growth areas
  const metricEntries = Object.entries(scores) as [keyof EndorsementScores, number][];
  const sortedMetrics = [...metricEntries].sort((a, b) => b[1] - a[1]);
  const topStrengths = sortedMetrics.slice(0, 3);
  const growthAreas = sortedMetrics.slice(-2);

  // Determine chart dimension by density
  const chartSize = density === 'compact' ? 240 : density === 'normal' ? 300 : 340;

  const rawTrust = metrics?.trust_score;
  const trustScore = typeof rawTrust === 'number' && !isNaN(rawTrust) && isFinite(rawTrust)
    ? Math.round(rawTrust)
    : 85;

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden flex flex-col justify-between">
      {/* Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#6366F1]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#6366F1]" />
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                {widget.title || 'Matriz de Confianza y Desempeño'}
              </h3>
              <p className="text-xs text-white/50">
                Basado en {totalEndorsements} avales certificados
              </p>
            </div>
          </div>

          <div className="px-3 py-1 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/30 text-[#22D3EE] text-xs font-bold font-mono">
            {trustScore}/100 Score
          </div>
        </div>

        {/* Radar Chart Center */}
        <div className="flex justify-center items-center py-2">
          <RadarChart metrics={metrics} scores={scores} size={chartSize} />
        </div>

        {/* Highlighted Strengths & Growth Areas (only if not compact and showStrengths is on) */}
        {density !== 'compact' && showStrengths && (
          <div className="pt-3 border-t border-white/5 space-y-3">
            {/* Strengths */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Fortalezas Más Reconocidas
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {topStrengths.map(([key, val]) => {
                  const def = METRIC_DEFINITIONS.find((m) => m.key === key);
                  return (
                    <div
                      key={key}
                      className="p-2.5 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white/90">
                          {def?.label || key}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-emerald-400">
                          {Math.round(val)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Growth areas if detailed */}
            {density === 'detailed' && (
              <div className="pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1 mb-2">
                  <HelpCircle className="w-3.5 h-3.5" />
                  Aspectos con Oportunidad de Optimización
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {growthAreas.map(([key, val]) => {
                    const def = METRIC_DEFINITIONS.find((m) => m.key === key);
                    return (
                      <div
                        key={key}
                        className="p-2 rounded-2xl bg-amber-500/[0.05] border border-amber-500/15 flex items-center justify-between"
                      >
                        <span className="text-xs text-white/80">{def?.label || key}</span>
                        <span className="text-[11px] font-mono font-bold text-amber-300">
                          {Math.round(val)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
