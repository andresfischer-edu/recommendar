/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import {
  Search,
  Sparkles,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Award,
  Building2,
  ChevronRight,
  Info,
  Scale,
  ShieldAlert,
} from 'lucide-react';

interface HomeLandingViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const HomeLandingView: React.FC<HomeLandingViewProps> = ({ onNavigate }) => {
  const { state, getPersonGlobalTrust, getRolesByPerson } = useApp();

  const [query, setQuery] = useState('');

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    const searchParams = new URLSearchParams();
    if (query.trim()) {
      searchParams.set('q', query.trim());
      onNavigate('search', searchParams.toString());
    } else {
      onNavigate('search');
    }
  };

  const handleQuickTagClick = (tagQuery: string, branchId?: string, cityId?: string) => {
    const searchParams = new URLSearchParams();
    if (tagQuery) searchParams.set('q', tagQuery);
    if (branchId) searchParams.set('branch', branchId);
    if (cityId) searchParams.set('city', cityId);

    onNavigate('search', searchParams.toString());
  };

  const featuredPersons = state.persons.filter(
    (p) => p.is_public && p.verification_level === 2
  );

  return (
    <div className="min-h-[calc(100vh-14rem)] flex flex-col justify-between space-y-16 pb-16">
      {/* Clean Minimal Hero & Large Centered Search Box */}
      <section className="relative pt-20 sm:pt-28 pb-6 overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-8 relative z-10">
          {/* Main Title */}
          <div className="space-y-4 max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-white tracking-tight leading-[1.12]">
              Tu prestigio profesional,{' '}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4]">
                certificado y portable
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/60 max-w-xl mx-auto font-normal">
              Encuentra y valida especialistas con identidad protegida y reputación auditada en 10 dimensiones.
            </p>
          </div>

          {/* Large Centered Search Box */}
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleSearchSubmit}
              className="rgb-border-search rounded-[32px] shadow-2xl transition-all duration-300 focus-within:shadow-[#7C3AED]/20 focus-within:shadow-2xl"
            >
              <div className="rgb-bg-surface relative z-[1] p-3 sm:p-4 rounded-[30px] space-y-2 sm:space-y-3">
                {/* 1. Name / Keyword Input - Full Width */}
                <div className="relative flex items-center w-full">
                  <Search className="w-5 h-5 text-white/40 absolute left-4 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nombre, especialidad o ciudad (ej: médico en Posadas)..."
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 text-white placeholder:text-white/40 text-sm focus:outline-none focus:border-white/30 transition-colors"
                  />
                </div>

                {/* Submit Search Button */}
                <div>
                  <button
                    id="home-search-submit-btn"
                    type="submit"
                    onClick={(e) => {
                      e.preventDefault();
                      handleSearchSubmit(e);
                    }}
                    className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-sm tracking-wide shadow-xl shadow-[#7C3AED]/25 transition-all flex items-center justify-center gap-2 group cursor-pointer active:scale-[0.99]"
                  >
                    <Search className="w-4 h-4" />
                    <span>Buscar Profesionales Verificados</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </form>

            {/* Popular quick tags */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-4 text-xs">
              <span className="text-white/40 font-medium">Búsquedas sugeridas:</span>
              <button
                type="button"
                onClick={() => handleQuickTagClick('Cardiología')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                Cardiología
              </button>
              <button
                type="button"
                onClick={() => handleQuickTagClick('Odontología')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                Odontología
              </button>
              <button
                type="button"
                onClick={() => handleQuickTagClick('Psicología')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                Psicología
              </button>
              <button
                type="button"
                onClick={() => handleQuickTagClick('Abogacía')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                Abogacía
              </button>
              <button
                type="button"
                onClick={() => handleQuickTagClick('', undefined, 'city_pos')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer flex items-center gap-1"
              >
                <MapPin className="w-3 h-3 text-[#7C3AED]" />
                Posadas
              </button>
              <button
                type="button"
                onClick={() => handleQuickTagClick('', undefined, 'city_obe')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer flex items-center gap-1"
              >
                <MapPin className="w-3 h-3 text-[#7C3AED]" />
                Oberá
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Professionals Preview (Clean, Non-intrusive) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Especialistas Destacados
            </h2>
          </div>

          <button
            onClick={() => onNavigate('search')}
            className="text-xs font-semibold text-[#7C3AED] hover:text-[#A78BFA] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Ver directorio completo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredPersons.slice(0, 3).map((person) => {
            const trust = getPersonGlobalTrust(person.id);
            const roles = getRolesByPerson(person.id).filter((r) => r.is_active);
            const mainProf = state.professions.find((p) => p.id === person.declared_professions[0]);
            const city = state.cities.find((c) => c.id === person.work_address?.city_id);

            return (
              <div
                key={person.id}
                onClick={() => onNavigate('profile', person.slug)}
                className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 hover:border-white/20 shadow-2xl backdrop-blur-md transition-all duration-300 flex flex-col justify-between group hover:bg-[#191D2D]/80 cursor-pointer"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative">
                      <img
                        src={person.avatar_url || ''}
                        alt={person.first_name}
                        className="w-13 h-13 rounded-2xl object-cover ring-2 ring-white/15"
                      />
                      <div
                        className="absolute -bottom-1 -right-1 p-1 rounded-lg bg-emerald-500 text-slate-950 shadow"
                        title="Nivel 2 Verificado"
                      >
                        <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
                      </div>
                    </div>

                    <TrustScoreBadge
                      score={trust.score}
                      totalEndorsements={trust.totalEndorsements}
                      size="sm"
                      showLabel={false}
                    />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#6366F1] dark:group-hover:text-[#7C3AED] transition-colors">
                      {person.first_name} {person.last_name}
                    </h3>
                    <p className="text-xs text-[#7C3AED] font-semibold">{mainProf?.name_es}</p>
                    {city && (
                      <p className="text-[11px] text-white/50 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-white/40" />
                        {city.name}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                    {person.bio}
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-white/40 font-mono">
                    {trust.totalUnique} recomendaciones
                  </span>
                  <span className="text-[#7C3AED] group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 font-semibold text-[11px]">
                    Ver Ficha <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimal link to About page and Derecho al Olvido */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-xs text-white/70 hover:text-white transition-all cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>Conoce más acerca de nuestra matriz de reputación 10D y matrícula blindada</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onNavigate('derecho-al-olvido')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-300 hover:text-rose-200 transition-all cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5 text-rose-400" />
            <span>Derecho al Olvido / Solicitud de Baja de Perfil</span>
            <ArrowRight className="w-3.5 h-3.5 text-rose-400" />
          </button>
        </div>
      </section>
    </div>
  );
};
