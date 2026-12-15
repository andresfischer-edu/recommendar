/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, ProfileWidgetConfig, RefBranch, RefProfession, RefSpecialty } from '../../../types';
import { User, Sparkles, ChevronDown, ChevronUp, Edit3 } from 'lucide-react';

interface BioWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  branches: RefBranch[];
  professions: RefProfession[];
  specialties: RefSpecialty[];
  isEditMode?: boolean;
  onEditBio?: () => void;
}

export const BioWidget: React.FC<BioWidgetProps> = ({
  person,
  widget,
  branches,
  professions,
  specialties,
  isEditMode,
  onEditBio,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const density = widget.density;

  // Find profession titles
  const userProfessions = professions.filter((p) =>
    person.declared_professions?.includes(p.id)
  );

  const userSpecialties = specialties.filter((s) =>
    person.declared_specialties?.includes(s.id)
  );

  const shouldTruncate = density === 'compact' && person.bio && person.bio.length > 180;
  const displayedBio = shouldTruncate && !isExpanded
    ? `${person.bio.slice(0, 180)}...`
    : person.bio;

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden group">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#7C3AED]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#7C3AED]" />
            <h3 className="text-base font-bold text-white tracking-tight">
              {widget.title || 'Sobre el Profesional'}
            </h3>
          </div>

          {isEditMode && onEditBio && (
            <button
              type="button"
              onClick={onEditBio}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 border border-[#7C3AED]/40 text-[#A78BFA] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar Datos</span>
            </button>
          )}
        </div>

        {/* Declared Professions & Specialties Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {userProfessions.map((prof) => (
            <span
              key={prof.id}
              className="px-3 py-1 rounded-xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 text-[#A78BFA] text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-[#7C3AED]" />
              {prof.name_es}
            </span>
          ))}

          {userSpecialties.map((spec) => (
            <span
              key={spec.id}
              className="px-2.5 py-1 rounded-xl bg-white/[0.05] border border-white/10 text-white/80 text-xs font-medium"
            >
              {spec.name_es}
            </span>
          ))}
        </div>

        {/* Bio text */}
        {person.bio ? (
          <div className="space-y-2">
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">
              {displayedBio}
            </p>

            {shouldTruncate && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-1 text-xs text-[#7C3AED] hover:text-[#A78BFA] font-semibold cursor-pointer pt-1 transition-colors"
              >
                {isExpanded ? (
                  <>
                    <span>Ver menos</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Leer biografía completa</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-white/50 italic">
            El profesional no ha redactado una biografía pública aún.
          </p>
        )}

        {/* Detailed mode extra info */}
        {density === 'detailed' && (
          <div className="pt-3 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-white/70">
            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
              <span className="text-white/40 block text-[10px] uppercase font-bold tracking-wider">
                Perfil de Atención
              </span>
              <span className="text-white font-medium mt-0.5 block">
                {person.profile_type === 'professional' ? 'Profesional Independiente e Institucional' : 'Organización de Salud'}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
              <span className="text-white/40 block text-[10px] uppercase font-bold tracking-wider">
                Turnos Directos
              </span>
              <span className={`font-medium mt-0.5 block ${person.allow_appointments !== false ? 'text-emerald-400' : 'text-amber-400'}`}>
                {person.allow_appointments !== false ? 'Habilitados en el portal' : 'Solo coordinación telefónica'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
