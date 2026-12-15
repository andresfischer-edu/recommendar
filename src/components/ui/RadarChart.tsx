/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoleMetrics, EndorsementScores } from '../../types';
import { METRIC_DEFINITIONS } from '../../lib/constants';
import { Sparkles, HelpCircle } from 'lucide-react';

interface RadarChartProps {
  metrics?: RoleMetrics;
  scores?: EndorsementScores;
  size?: number;
}

export const RadarChart: React.FC<RadarChartProps> = ({ metrics, scores, size = 380 }) => {
  const [hoveredMetric, setHoveredMetric] = useState<{
    key: keyof EndorsementScores;
    label: string;
    value: number;
    description: string;
  } | null>(null);

  const uniqueEndorsers = metrics?.unique_endorsers ?? (scores ? 5 : 0);

  if (!scores && (!metrics || metrics.unique_endorsers < 5)) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-3xl bg-[#131726]/60 backdrop-blur-md border border-white/10 text-center shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#6366F1]/20 to-[#7C3AED]/20 border border-white/10 flex items-center justify-center text-[#7C3AED] mb-3">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/5 text-white border border-white/10 mb-2">
          Perfil en Construcción
        </div>
        <h4 className="text-sm font-semibold text-white">Radar de Desempeño</h4>
        <p className="text-xs text-white/50 max-w-xs mt-1">
          Se desbloquea al alcanzar 5 recomendaciones verificadas independientes (actual:{' '}
          <span className="text-[#7C3AED] font-semibold">{metrics?.unique_endorsers || 0}/5</span>).
        </p>
      </div>
    );
  }

  const center = size / 2;
  const radius = center - 54;
  const totalAxes = METRIC_DEFINITIONS.length;
  const angleStep = (Math.PI * 2) / totalAxes;

  // Concentric levels (20%, 40%, 60%, 80%, 100%)
  const levels = [0.2, 0.4, 0.6, 0.8, 1.0];

  // Calculate polygon points
  const points = METRIC_DEFINITIONS.map((def, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const avgScoreKey = `avg_${def.key}` as keyof RoleMetrics;
    const metricVal = metrics ? (metrics[avgScoreKey] as number) : undefined;
    const scoreVal = scores ? scores[def.key] : undefined;
    const rawVal = metricVal ?? scoreVal ?? 50;
    const val = typeof rawVal === 'number' && !isNaN(rawVal) && isFinite(rawVal) ? rawVal : 50;
    const r = (val / 100) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, val, def, angle };
  });

  const polygonPath = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="relative flex flex-col items-center select-none">
      <div className="relative w-full max-w-[400px] flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible drop-shadow-xl"
          aria-label="Radar de 10 dimensiones de reputación profesional"
        >
          <defs>
            <radialGradient id="geminiGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.3" />
              <stop offset="60%" stopColor="#6366F1" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#080A12" stopOpacity="0.0" />
            </radialGradient>
            <linearGradient id="polygonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.8" />
            </linearGradient>
          </defs>

          {/* Ambient center aura */}
          <circle cx={center} cy={center} r={radius * 1.05} fill="url(#geminiGlow)" />

          {/* Concentric grid rings */}
          {levels.map((lvl, idx) => (
            <circle
              key={idx}
              cx={center}
              cy={center}
              r={radius * lvl}
              fill="none"
              stroke={lvl === 1.0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.07)'}
              strokeWidth={lvl === 1.0 ? 1.5 : 1}
              strokeDasharray={lvl === 1.0 ? 'none' : '3 3'}
            />
          ))}

          {/* Axis lines */}
          {METRIC_DEFINITIONS.map((_, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const x2 = center + radius * Math.cos(angle);
            const y2 = center + radius * Math.sin(angle);
            return (
              <line
                key={i}
                x1={center}
                y1={center}
                x2={x2}
                y2={y2}
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth={1}
              />
            );
          })}

          {/* Filled radar polygon */}
          <polygon
            points={polygonPath}
            fill="url(#polygonGrad)"
            fillOpacity="0.25"
            stroke="url(#polygonGrad)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="transition-all duration-500 ease-out"
          />

          {/* Data Points with interactive nodes */}
          {points.map((p, idx) => (
            <g key={idx} className="cursor-pointer">
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredMetric?.key === p.def.key ? 7 : 4.5}
                className={`transition-all duration-200 ${
                  hoveredMetric?.key === p.def.key
                    ? 'fill-white stroke-[#7C3AED] stroke-[3px] filter drop-shadow-[0_0_10px_rgba(124,58,237,0.9)]'
                    : 'fill-[#7C3AED] stroke-[#080A12] stroke-2'
                }`}
                onMouseEnter={() =>
                  setHoveredMetric({
                    key: p.def.key,
                    label: p.def.label,
                    value: p.val,
                    description: p.def.description,
                  })
                }
                onMouseLeave={() => setHoveredMetric(null)}
              />
            </g>
          ))}

          {/* Axis Labels */}
          {points.map((p, idx) => {
            const labelRadius = radius + 22;
            const lx = center + labelRadius * Math.cos(p.angle);
            const ly = center + labelRadius * Math.sin(p.angle);
            const isHovered = hoveredMetric?.key === p.def.key;

            return (
              <text
                key={idx}
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                className={`text-[10px] sm:text-[11px] font-medium tracking-tight transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? 'fill-white font-bold scale-110 drop-shadow-[0_0_8px_rgba(124,58,237,0.6)]'
                    : 'fill-white/50 hover:fill-white'
                }`}
                onMouseEnter={() =>
                  setHoveredMetric({
                    key: p.def.key,
                    label: p.def.label,
                    value: p.val,
                    description: p.def.description,
                  })
                }
                onMouseLeave={() => setHoveredMetric(null)}
              >
                {p.def.shortLabel}
              </text>
            );
          })}
        </svg>

        {/* Center Hover Inspector Overlay */}
        {hoveredMetric && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 w-44 px-3.5 py-2.5 rounded-2xl bg-[#131726]/95 border border-white/15 shadow-2xl backdrop-blur-2xl text-center transition-all animate-in fade-in zoom-in-95">
            <div className="text-[11px] font-semibold text-white/80 truncate">
              {hoveredMetric.label}
            </div>
            <div className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] my-0.5">
              {(typeof hoveredMetric.value === 'number' && !isNaN(hoveredMetric.value) ? hoveredMetric.value : 50).toFixed(1)}
              <span className="text-xs text-white/50 font-normal"> / 100</span>
            </div>
            <div className="text-[9.5px] text-white/50 leading-tight">
              {hoveredMetric.description}
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="mt-2 flex items-center justify-between w-full text-xs text-white/50 px-3">
        <span className="flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5 text-[#7C3AED]" />
          Pasa el cursor sobre los vértices para ver el desglose
        </span>
        <span className="text-white/40 text-[11px]">
          Basado en {uniqueEndorsers} evaluadores
        </span>
      </div>
    </div>
  );
};
