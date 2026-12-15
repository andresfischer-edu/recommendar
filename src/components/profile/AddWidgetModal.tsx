/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ProfileWidgetConfig, ProfileWidgetType, WidgetColSpan } from '../../types';
import { WIDGET_DEFINITIONS, DEFAULT_PROFILE_WIDGETS } from '../../lib/profileWidgets';
import {
  X,
  Plus,
  Check,
  Sparkles,
  User,
  Radar,
  TrendingUp,
  Building2,
  Calendar,
  Award,
  ShieldCheck,
  Phone,
  HeartHandshake,
  HelpCircle,
  LayoutGrid,
} from 'lucide-react';

interface AddWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeWidgets: ProfileWidgetConfig[];
  onAddWidget: (type: ProfileWidgetType, colSpan?: WidgetColSpan) => void;
}

export const AddWidgetModal: React.FC<AddWidgetModalProps> = ({
  isOpen,
  onClose,
  activeWidgets,
  onAddWidget,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  if (!isOpen) return null;

  const getWidgetIcon = (iconName: string) => {
    switch (iconName) {
      case 'User':
        return <User className="w-5 h-5 text-[#7C3AED]" />;
      case 'Radar':
        return <Radar className="w-5 h-5 text-[#6366F1]" />;
      case 'TrendingUp':
        return <TrendingUp className="w-5 h-5 text-emerald-400" />;
      case 'Building2':
        return <Building2 className="w-5 h-5 text-emerald-400" />;
      case 'Calendar':
        return <Calendar className="w-5 h-5 text-teal-400" />;
      case 'Award':
        return <Award className="w-5 h-5 text-[#7C3AED]" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      case 'Phone':
        return <Phone className="w-5 h-5 text-emerald-400" />;
      case 'HeartHandshake':
        return <HeartHandshake className="w-5 h-5 text-[#06B6D4]" />;
      case 'HelpCircle':
        return <HelpCircle className="w-5 h-5 text-amber-400" />;
      default:
        return <LayoutGrid className="w-5 h-5 text-[#7C3AED]" />;
    }
  };

  const activeWidgetTypes = new Set(
    activeWidgets.filter((w) => w.visible).map((w) => w.type)
  );

  const allDefinitions = Object.values(WIDGET_DEFINITIONS);

  const filtered = allDefinitions.filter((def) => {
    if (selectedCategory === 'all') return true;
    return def.category === selectedCategory;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-[#131726] border border-white/10 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-[#7C3AED]/15 text-[#7C3AED] border border-[#7C3AED]/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Galería de Widgets del Perfil
              </h2>
              <p className="text-xs text-white/50">
                Agrega y personaliza los bloques de información que verán tus pacientes y colegas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Categories Bar */}
        <div className="px-6 py-3 border-b border-white/5 flex gap-2 overflow-x-auto shrink-0 text-xs">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'reputation', label: 'Reputación y Avales' },
            { id: 'attention', label: 'Atención y Turnos' },
            { id: 'info', label: 'Información y Registro' },
            { id: 'core', label: 'Bio y Especialidades' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#7C3AED] text-white shadow-md'
                  : 'bg-white/5 hover:bg-white/10 text-white/70'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Widgets Grid */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {filtered.map((def) => {
            const isAlreadyActive = activeWidgetTypes.has(def.type);

            return (
              <div
                key={def.type}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isAlreadyActive
                    ? 'bg-white/[0.02] border-white/5 opacity-75'
                    : 'bg-white/[0.04] hover:bg-white/[0.07] border-white/10 hover:border-[#7C3AED]/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 shrink-0">
                    {getWidgetIcon(def.iconName)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm">
                        {def.defaultTitle}
                      </h4>
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-medium uppercase bg-white/5 text-white/50">
                        {def.defaultColSpan === 'full' ? '100% Ancho' : '50% Mitad'}
                      </span>
                    </div>
                    <p className="text-xs text-white/60 max-w-md leading-relaxed">
                      {def.description}
                    </p>
                  </div>
                </div>

                {/* Add / Status Button */}
                <div className="shrink-0 self-end sm:self-center">
                  {isAlreadyActive ? (
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      <span>Ya en Perfil</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onAddWidget(def.type, def.defaultColSpan);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-[#7C3AED]/20 cursor-pointer transition-transform hover:scale-105"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar al Perfil</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 bg-[#131726] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Cerrar Galería
          </button>
        </div>
      </div>
    </div>
  );
};
