/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, ProfileWidgetConfig, Endorsement } from '../../../types';
import {
  HeartHandshake,
  Star,
  ShieldCheck,
  UserCheck,
  CalendarCheck,
  Building2,
  ThumbsUp,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface EndorsersWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  endorsements: Endorsement[];
  onNavigateToRecommend: () => void;
}

export const EndorsersWidget: React.FC<EndorsersWidgetProps> = ({
  person,
  widget,
  endorsements,
  onNavigateToRecommend,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<'all' | 'verified' | 'social'>('all');
  const density = widget.density;
  const configuredMax = widget.customSettings?.maxItems || 6;

  const verifiedCount = endorsements.filter(
    (e) => e.counts_toward_trust_score || e.verification_source === 'appointment' || e.verification_source === 'confirmed_relationship'
  ).length;
  const socialCount = endorsements.length - verifiedCount;

  const filteredEndorsements = endorsements.filter((e) => {
    const isVerif = e.counts_toward_trust_score || e.verification_source === 'appointment' || e.verification_source === 'confirmed_relationship';
    if (filter === 'verified') return isVerif;
    if (filter === 'social') return !isVerif;
    return true;
  });

  const limit = density === 'compact' ? 3 : density === 'detailed' ? 999 : configuredMax;
  const displayedEndorsements = showAll ? filteredEndorsements : filteredEndorsements.slice(0, limit);

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <HeartHandshake className="w-5 h-5 text-[#06B6D4]" />
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              {widget.title || 'Recomendaciones y Avales Públicos'}
            </h3>
            <p className="text-xs text-white/50">
              Evaluaciones nominales auditadas • {verifiedCount} verificadas • {socialCount} comunitarias
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateToRecommend}
          className="px-4 py-2 rounded-xl bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-[#06B6D4]/40 text-[#fca5a5] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors self-start sm:self-auto shadow-sm"
        >
          <Star className="w-3.5 h-3.5 fill-[#fca5a5]" />
          <span>Avalar a este Profesional</span>
        </button>
      </div>

      {/* Filter Tabs */}
      {endorsements.length > 0 && (
        <div className="flex items-center gap-2 pb-1 border-b border-white/5 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            Todos ({endorsements.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('verified')}
            className={`px-3 py-1 rounded-full font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              filter === 'verified'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-emerald-400/70 hover:text-emerald-300 hover:bg-emerald-500/10'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verificados ({verifiedCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('social')}
            className={`px-3 py-1 rounded-full font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              filter === 'social'
                ? 'bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Sociales ({socialCount})</span>
          </button>
        </div>
      )}

      {endorsements.length === 0 ? (
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 text-center space-y-2">
          <p className="text-xs text-white/60">
            Aún no se han registrado avales públicos para este perfil.
          </p>
          <button
            type="button"
            onClick={onNavigateToRecommend}
            className="text-xs text-[#06B6D4] hover:underline font-semibold cursor-pointer"
          >
            Sé el primero en dejar una recomendación verificada
          </button>
        </div>
      ) : filteredEndorsements.length === 0 ? (
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 text-center text-xs text-white/50">
          No hay avales en esta categoría de filtro.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayedEndorsements.map((end) => {
              const isTurno = end.verification_source === 'appointment';
              const isRelacion = end.verification_source === 'confirmed_relationship';
              const isSocial = !isTurno && !isRelacion;

              // Calculate individual score average if available
              const scoreVals = end.scores ? (Object.values(end.scores) as number[]) : [];
              const avg = scoreVals.length > 0
                ? Math.round(scoreVals.reduce((a, b) => a + b, 0) / scoreVals.length)
                : null;

              return (
                <div
                  key={end.id}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors space-y-3 flex flex-col justify-between text-xs"
                >
                  <div className="space-y-2.5">
                    {/* Header with evaluator & verification badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7C3AED]/30 to-[#6366F1]/30 border border-white/10 flex items-center justify-center font-bold text-white text-xs shrink-0">
                          {end.evaluator_name?.slice(0, 2).toUpperCase() || 'AV'}
                        </div>
                        <div>
                          <span className="font-semibold text-white/90 block">
                            {end.evaluator_name || 'Evaluador Registrado'}
                          </span>
                          <span className="text-[10px] text-white/50 block">
                            {new Date(end.created_at).toLocaleDateString('es-AR', {
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Badge according to Phase 1 specs */}
                      {isTurno && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0" title="Atención y turno completado en Recommend.ar">
                          <CalendarCheck className="w-3 h-3 text-emerald-400" />
                          <span>Turno</span>
                        </span>
                      )}

                      {isRelacion && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-[#7C3AED]/15 text-[#A78BFA] border border-[#7C3AED]/30 flex items-center gap-1 shrink-0" title="Vínculo profesional verificado">
                          <Building2 className="w-3 h-3 text-[#7C3AED]" />
                          <span>Relación</span>
                        </span>
                      )}

                      {isSocial && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/10 text-white/60 border border-white/10 flex items-center gap-1 shrink-0" title="Aval comunitario nominal">
                          <MessageSquare className="w-3 h-3 text-white/50" />
                          <span>Social</span>
                        </span>
                      )}
                    </div>

                    {/* Relational Context Metadata */}
                    {(end.organization_or_place || end.relationship_type || end.role_at_time) && (
                      <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] text-white/70 space-y-0.5">
                        {end.relationship_type && (
                          <div className="text-white/80 font-medium capitalize">
                            Vínculo: <span className="text-white font-semibold">{end.relationship_type}</span>
                            {end.role_at_time && <span className="text-white/50"> ({end.role_at_time})</span>}
                          </div>
                        )}
                        {end.organization_or_place && (
                          <div className="text-white/50 text-[10px] truncate">
                            Lugar: <span className="text-white/70">{end.organization_or_place}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Comments */}
                    {end.comments && (
                      <p className="text-white/80 italic text-[11px] leading-relaxed line-clamp-3">
                        "{end.comments}"
                      </p>
                    )}
                  </div>

                  {/* Footer with would_work_again & score */}
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-white/60">
                    <div>
                      {end.would_work_again !== undefined && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <ThumbsUp className="w-3 h-3" />
                          <span>{end.would_work_again ? 'Volvería a elegirlo' : 'No volvería'}</span>
                        </span>
                      )}
                    </div>

                    {avg !== null && (
                      <div className="flex items-center gap-1 font-mono text-amber-300 font-bold">
                        <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                        <span>{avg} / 100</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredEndorsements.length > limit && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="w-full py-2 text-center text-xs font-semibold text-[#06B6D4] hover:text-[#fca5a5] flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              {showAll ? (
                <>
                  <span>Mostrar menos</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Ver todas las {filteredEndorsements.length} recomendaciones</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

