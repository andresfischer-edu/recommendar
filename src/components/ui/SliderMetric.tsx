/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MetricDefinition } from '../../lib/constants';

interface SliderMetricProps {
  definition: MetricDefinition;
  value: number;
  onChange: (val: number) => void;
}

export const SliderMetric: React.FC<SliderMetricProps> = ({
  definition,
  value,
  onChange,
}) => {
  // Score color transition based on specs:
  // Red <40, Amber 40-70, Green >70
  let colorClass = 'text-emerald-400';
  let barGradient = 'from-emerald-500 to-teal-400';
  let glowStyle = 'shadow-[0_0_12px_rgba(16,185,129,0.3)]';

  if (value < 40) {
    colorClass = 'text-rose-400';
    barGradient = 'from-rose-500 to-pink-500';
    glowStyle = 'shadow-[0_0_12px_rgba(244,63,94,0.3)]';
  } else if (value <= 70) {
    colorClass = 'text-amber-400';
    barGradient = 'from-amber-500 to-yellow-400';
    glowStyle = 'shadow-[0_0_12px_rgba(245,158,11,0.3)]';
  }

  const getScoreDescriptor = (val: number) => {
    if (val < 30) return 'Deficiente';
    if (val < 50) return 'Regular / Mejorable';
    if (val < 70) return 'Aceptable / Bueno';
    if (val < 88) return 'Muy Bueno / Recomendable';
    return 'Excelente / Excepcional';
  };

  return (
    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 backdrop-blur-md transition-all">
      <div className="flex items-start justify-between gap-3 mb-1.5">
        <div>
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            {definition.label}
          </h4>
          <p className="text-xs text-white/50 leading-relaxed mt-0.5">
            {definition.description}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className={`text-lg font-mono font-bold ${colorClass}`}>
            {value}
            <span className="text-xs text-white/40 font-normal">/100</span>
          </div>
          <div className="text-[10.5px] font-medium text-white/60">
            {getScoreDescriptor(value)}
          </div>
        </div>
      </div>

      {/* Slider input */}
      <div className="mt-3 space-y-1.5">
        <div className="relative flex items-center">
          <input
            type="range"
            min="1"
            max="100"
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40"
          />
        </div>

        {/* Visual benchmark ticks */}
        <div className="flex justify-between text-[10px] text-white/40 px-0.5 font-mono">
          <span>1 (Mínimo)</span>
          <span>50 (Neutro)</span>
          <span>100 (Sobresaliente)</span>
        </div>
      </div>
    </div>
  );
};
