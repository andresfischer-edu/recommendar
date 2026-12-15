/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ProfileWidgetConfig, WidgetColSpan, WidgetDensity } from '../../../types';
import { WIDGET_DEFINITIONS } from '../../../lib/profileWidgets';
import {
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
  EyeOff,
  Settings,
  Sliders,
  Sparkles,
  GripVertical,
  Check,
  ChevronDown,
} from 'lucide-react';

interface WidgetWrapperProps {
  widget: ProfileWidgetConfig;
  isEditMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onUpdateSpan: (newSpan: WidgetColSpan) => void;
  onUpdateDensity: (newDensity: WidgetDensity) => void;
  onRemove: () => void;
  onUpdateSettings?: (settings: Record<string, any>) => void;
  children: React.ReactNode;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  widget,
  isEditMode,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onUpdateSpan,
  onUpdateDensity,
  onRemove,
  onUpdateSettings,
  children,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const def = WIDGET_DEFINITIONS[widget.type];

  // Grid column span classes based on colSpan
  const getColSpanClass = (span: WidgetColSpan) => {
    switch (span) {
      case 'full':
        return 'col-span-1 md:col-span-2 lg:col-span-12';
      case 'half':
        return 'col-span-1 md:col-span-1 lg:col-span-6';
      case 'third':
        return 'col-span-1 md:col-span-1 lg:col-span-4';
      default:
        return 'col-span-1 md:col-span-1 lg:col-span-6';
    }
  };

  const nextSpan: Record<WidgetColSpan, WidgetColSpan> = {
    third: 'half',
    half: 'full',
    full: 'third',
  };

  const nextDensity: Record<WidgetDensity, WidgetDensity> = {
    compact: 'normal',
    normal: 'detailed',
    detailed: 'compact',
  };

  const spanLabels: Record<WidgetColSpan, string> = {
    third: '1/3 (Tercio)',
    half: '1/2 (Mitad)',
    full: '100% (Completo)',
  };

  const densityLabels: Record<WidgetDensity, string> = {
    compact: 'Compacto (Menos info)',
    normal: 'Normal',
    detailed: 'Detallado (Más info)',
  };

  return (
    <div
      className={`relative transition-all duration-300 flex flex-col ${getColSpanClass(
        widget.colSpan
      )} ${
        isEditMode
          ? 'ring-2 ring-[#7C3AED]/50 hover:ring-[#7C3AED] rounded-3xl p-1 bg-[#131726]/30 shadow-xl'
          : ''
      }`}
    >
      {/* Top Toolbar visible ONLY in Edit Mode */}
      {isEditMode && (
        <div className="mb-2 p-2.5 rounded-2xl bg-[#131726] border border-[#7C3AED]/30 shadow-lg flex flex-wrap items-center justify-between gap-2 text-xs backdrop-blur-md animate-fadeIn">
          {/* Left: Drag / Title indicator */}
          <div className="flex items-center gap-1.5 text-white/90 font-bold min-w-0">
            <GripVertical className="w-4 h-4 text-white/40 shrink-0" />
            <span className="truncate text-white text-xs">{widget.title}</span>
          </div>

          {/* Right: Actions (Move, Resize, Density, Settings, Remove) */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* Move Up */}
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              title="Mover Arriba"
              className={`p-1.5 rounded-xl border transition-colors ${
                isFirst
                  ? 'border-white/5 text-white/20 cursor-not-allowed'
                  : 'border-white/10 hover:bg-white/10 text-white cursor-pointer'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>

            {/* Move Down */}
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              title="Mover Abajo"
              className={`p-1.5 rounded-xl border transition-colors ${
                isLast
                  ? 'border-white/5 text-white/20 cursor-not-allowed'
                  : 'border-white/10 hover:bg-white/10 text-white cursor-pointer'
              }`}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>

            {/* Resize / Agrandar o Achicar */}
            <button
              type="button"
              onClick={() => onUpdateSpan(nextSpan[widget.colSpan])}
              className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-medium flex items-center gap-1 text-[11px] cursor-pointer"
              title={`Tamaño actual: ${spanLabels[widget.colSpan]}. Click para alternar.`}
            >
              <Maximize2 className="w-3 h-3 text-[#7C3AED]" />
              <span>{widget.colSpan === 'full' ? 'Completo' : widget.colSpan === 'half' ? 'Mitad' : 'Tercio'}</span>
            </button>

            {/* Density / Más o Menos Info */}
            {def?.supportsMoreLessInfo && (
              <button
                type="button"
                onClick={() => onUpdateDensity(nextDensity[widget.density])}
                className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-medium flex items-center gap-1 text-[11px] cursor-pointer"
                title={`Nivel de detalle: ${densityLabels[widget.density]}. Click para alternar.`}
              >
                <Sliders className="w-3 h-3 text-emerald-400" />
                <span className="capitalize">{widget.density === 'compact' ? 'Menos info' : widget.density === 'detailed' ? 'Más info' : 'Normal'}</span>
              </button>
            )}

            {/* Granular Settings Dropdown toggle if widget supports custom settings */}
            {def?.defaultSettings && (
              <button
                type="button"
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`p-1.5 rounded-xl border transition-colors ${
                  isSettingsOpen
                    ? 'bg-[#7C3AED]/20 border-[#7C3AED]/50 text-[#7C3AED]'
                    : 'border-white/10 hover:bg-white/10 text-white/70'
                } cursor-pointer`}
                title="Configuración de este widget"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Remove / Ocultar Widget */}
            <button
              type="button"
              onClick={onRemove}
              className="p-1.5 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/15 hover:border-red-500/40 transition-colors cursor-pointer"
              title="Sacar / Ocultar este widget del perfil"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Expanded Granular Settings Drawer / Popover */}
          {isSettingsOpen && def?.defaultSettings && (
            <div className="w-full mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs animate-fadeIn">
              <span className="text-[11px] font-semibold text-[#7C3AED] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Opciones de visualización:
              </span>

              {widget.type === 'radar' && (
                <label className="flex items-center gap-1.5 text-white/80 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={widget.customSettings?.showStrengths !== false}
                    onChange={(e) =>
                      onUpdateSettings?.({
                        ...widget.customSettings,
                        showStrengths: e.target.checked,
                      })
                    }
                    className="rounded accent-[#7C3AED]"
                  />
                  <span>Mostrar Fortalezas & Oportunidades</span>
                </label>
              )}

              {widget.type === 'places' && (
                <>
                  <label className="flex items-center gap-1.5 text-white/80 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={widget.customSettings?.showSchedules !== false}
                      onChange={(e) =>
                        onUpdateSettings?.({
                          ...widget.customSettings,
                          showSchedules: e.target.checked,
                        })
                      }
                      className="rounded accent-[#7C3AED]"
                    />
                    <span>Mostrar Horarios Detallados</span>
                  </label>

                  <label className="flex items-center gap-1.5 text-white/80 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={widget.customSettings?.showCoverages !== false}
                      onChange={(e) =>
                        onUpdateSettings?.({
                          ...widget.customSettings,
                          showCoverages: e.target.checked,
                        })
                      }
                      className="rounded accent-[#7C3AED]"
                    />
                    <span>Mostrar Coberturas</span>
                  </label>

                  <label className="flex items-center gap-1.5 text-white/80 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={widget.customSettings?.showPaymentMethods !== false}
                      onChange={(e) =>
                        onUpdateSettings?.({
                          ...widget.customSettings,
                          showPaymentMethods: e.target.checked,
                        })
                      }
                      className="rounded accent-[#7C3AED]"
                    />
                    <span>Mostrar Formas de Pago</span>
                  </label>
                </>
              )}

              {widget.type === 'credentials' && (
                <div className="flex items-center gap-2">
                  <span className="text-white/60 text-[11px]">Máximo a mostrar:</span>
                  <select
                    value={widget.customSettings?.maxItems || 5}
                    onChange={(e) =>
                      onUpdateSettings?.({
                        ...widget.customSettings,
                        maxItems: Number(e.target.value),
                      })
                    }
                    className="px-2 py-0.5 rounded-lg bg-[#131726] border border-white/10 text-white text-xs"
                  >
                    <option value={3}>3 credenciales</option>
                    <option value={5}>5 credenciales</option>
                    <option value={10}>10 credenciales</option>
                    <option value={999}>Todas</option>
                  </select>
                </div>
              )}

              {widget.type === 'endorsers' && (
                <div className="flex items-center gap-2">
                  <span className="text-white/60 text-[11px]">Máximo a mostrar:</span>
                  <select
                    value={widget.customSettings?.maxItems || 6}
                    onChange={(e) =>
                      onUpdateSettings?.({
                        ...widget.customSettings,
                        maxItems: Number(e.target.value),
                      })
                    }
                    className="px-2 py-0.5 rounded-lg bg-[#131726] border border-white/10 text-white text-xs"
                  >
                    <option value={4}>4 recomendaciones</option>
                    <option value={6}>6 recomendaciones</option>
                    <option value={12}>12 recomendaciones</option>
                    <option value={999}>Todas</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* The Actual Widget Component Content */}
      <div className="flex-1">{children}</div>
    </div>
  );
};
