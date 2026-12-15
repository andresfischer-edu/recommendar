/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import { InteractiveDirectoryMap } from '../ui/InteractiveDirectoryMap';
import {
  extractSearchTokens,
  matchPersonAgainstQuery,
  ProfessionalSearchContext,
} from '../../lib/searchUtils';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  ShieldCheck,
  Award,
  Sparkles,
  ArrowRight,
  Stethoscope,
  Scale,
  Building2,
  Cpu,
  Brain,
  TrendingUp,
  Wrench,
  GraduationCap,
  CheckCircle2,
  Map as MapIcon,
  LayoutGrid,
  LayoutList,
  ArrowUpDown,
} from 'lucide-react';

export type SortOption = 'relevance' | 'recommendations' | 'trustScore' | 'alphabetical' | 'alphabetical_desc';

const PAGE_SIZE = 24;

interface SearchExploreViewProps {
  onNavigate: (view: string, param?: string) => void;
  param?: string;
}

export const SearchExploreView: React.FC<SearchExploreViewProps> = ({ onNavigate, param }) => {
  const { state, getRolesByPerson, getPersonGlobalTrust, searchRemoteDirectory } = useApp();

  const [query, setQuery] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedCityId, setSelectedCityId] = useState<string>('all');
  const [onlyLevel2, setOnlyLevel2] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [remoteMeta, setRemoteMeta] = useState<{ totalCount: number | null; hasMore: boolean; isSearching: boolean }>({
    totalCount: null,
    hasMore: false,
    isSearching: false,
  });

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    let cancelled = false;
    const timer = setTimeout(() => {
      setRemoteMeta((prev) => ({ ...prev, isSearching: true }));
      searchRemoteDirectory({
        query,
        branchId: selectedBranchId,
        cityId: selectedCityId,
        onlyLevel2,
        offset: 0,
        limit: 48,
      })
        .then((res) => {
          if (cancelled) return;
          if (res) {
            setRemoteMeta({ totalCount: res.totalCount, hasMore: res.hasMore, isSearching: false });
          } else {
            setRemoteMeta({ totalCount: null, hasMore: false, isSearching: false });
          }
        })
        .catch(() => {
          if (!cancelled) setRemoteMeta((prev) => ({ ...prev, isSearching: false }));
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selectedBranchId, selectedCityId, onlyLevel2, searchRemoteDirectory]);

  // Synchronize incoming search param if navigated from home or external link
  useEffect(() => {
    if (param) {
      if (param.includes('=')) {
        const sp = new URLSearchParams(param);
        const q = sp.get('q');
        if (q) setQuery(q);
        const branch = sp.get('branch');
        if (branch) setSelectedBranchId(branch);
        const city = sp.get('city');
        if (city) setSelectedCityId(city);
      } else {
        setQuery(param);
      }
    }
  }, [param]);

  // Filtered & Ranked professionals
  const filteredProfessionals = useMemo(() => {
    const tokens = extractSearchTokens(query);
    const searchContext: ProfessionalSearchContext = {
      professions: state.professions,
      specialties: state.specialties,
      branches: state.branches,
      cities: state.cities,
      provinces: state.provinces,
      places: state.places,
      getRolesByPerson,
    };

    return state.persons
      .filter((p) => p.profile_type === 'professional' && p.is_public)
      .filter((p) => {
        // Query filter: handles typos, diacritics/accents, synonyms, name, profession, specialty, city, place
        if (tokens.length > 0) {
          if (!matchPersonAgainstQuery(p, tokens, searchContext)) {
            return false;
          }
        }

        // Branch filter
        if (selectedBranchId !== 'all') {
          const hasBranch = p.declared_professions.some((profId) => {
            const prof = state.professions.find((pr) => pr.id === profId);
            return prof?.branch_id === selectedBranchId;
          });
          if (!hasBranch) return false;
        }

        // City filter
        if (selectedCityId !== 'all') {
          const roles = getRolesByPerson(p.id);
          const hasCityInPlaces = roles.some((r) => {
            const place = state.places.find((pl) => pl.id === r.place_id) || (r as any).place;
            return place?.city_id === selectedCityId;
          });
          const hasCityInAddress =
            p.work_address?.city_id === selectedCityId ||
            p.home_address?.city_id === selectedCityId;

          if (!hasCityInPlaces && !hasCityInAddress) return false;
        }

        // Level 2 filter
        if (onlyLevel2 && p.verification_level < 2) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const trustA = getPersonGlobalTrust(a.id);
        const trustB = getPersonGlobalTrust(b.id);

        if (sortBy === 'recommendations') {
          // Ordenar por cantidad de recomendaciones recibidas
          const diff = trustB.totalUnique - trustA.totalUnique;
          if (diff !== 0) return diff;
          return trustB.score - trustA.score;
        }

        if (sortBy === 'trustScore') {
          // Ordenar por Trust Score
          const diff = trustB.score - trustA.score;
          if (diff !== 0) return diff;
          return trustB.totalUnique - trustA.totalUnique;
        }

        if (sortBy === 'alphabetical') {
          // Orden alfabético (A - Z por Apellido y Nombre)
          const comp = a.last_name.localeCompare(b.last_name, 'es', { sensitivity: 'base' });
          if (comp !== 0) return comp;
          return a.first_name.localeCompare(b.first_name, 'es', { sensitivity: 'base' });
        }

        if (sortBy === 'alphabetical_desc') {
          // Orden alfabético inverso (Z - A por Apellido y Nombre)
          const comp = b.last_name.localeCompare(a.last_name, 'es', { sensitivity: 'base' });
          if (comp !== 0) return comp;
          return b.first_name.localeCompare(a.first_name, 'es', { sensitivity: 'base' });
        }

        // Relevancia / Destacados (predeterminado)
        let boostA = (a.plan === 'pro' || a.plan === 'premium' ? 1.2 : 1.0) * (a.verification_level === 2 ? 1.1 : 1.0);
        let boostB = (b.plan === 'pro' || b.plan === 'premium' ? 1.2 : 1.0) * (b.verification_level === 2 ? 1.1 : 1.0);

        const rankA = (trustA.totalUnique * 10 + trustA.score) * boostA;
        const rankB = (trustB.totalUnique * 10 + trustB.score) * boostB;

        return rankB - rankA;
      });
  }, [state.persons, state.professions, state.specialties, state.branches, state.cities, state.provinces, state.places, query, selectedBranchId, selectedCityId, onlyLevel2, sortBy, getRolesByPerson, getPersonGlobalTrust]);

  const displayedProfessionals = useMemo(
    () => filteredProfessionals.slice(0, visibleCount),
    [filteredProfessionals, visibleCount]
  );

  const handleLoadMore = async () => {
    const nextVisible = visibleCount + PAGE_SIZE;
    setVisibleCount(nextVisible);
    if (remoteMeta.hasMore && nextVisible >= filteredProfessionals.length && !remoteMeta.isSearching) {
      setRemoteMeta((prev) => ({ ...prev, isSearching: true }));
      const res = await searchRemoteDirectory({
        query,
        branchId: selectedBranchId,
        cityId: selectedCityId,
        onlyLevel2,
        offset: filteredProfessionals.length,
        limit: PAGE_SIZE * 2,
      });
      if (res) {
        setRemoteMeta({ totalCount: res.totalCount, hasMore: res.hasMore, isSearching: false });
      } else {
        setRemoteMeta((prev) => ({ ...prev, isSearching: false }));
      }
    }
  };

  const mapItems = useMemo(() => {
    return filteredProfessionals.map((p) => {
      const trust = getPersonGlobalTrust(p.id);
      const mainProf = state.professions.find((pr) => pr.id === p.declared_professions[0]);
      const roles = getRolesByPerson(p.id).filter((r) => r.is_active);
      const city = state.cities.find((c) => c.id === p.work_address?.city_id) || (roles[0] ? state.cities.find((c) => c.id === roles[0].place.city_id) : undefined);

      return {
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        subtitle: mainProf?.name_es || 'Profesional',
        city,
        street: roles[0]?.place.street || p.work_address?.street,
        avatarUrl: p.avatar_url || '',
        verificationLevel: p.verification_level,
        trustScore: trust.score,
        endorsementsCount: trust.totalEndorsements,
        slug: p.slug,
        rawItem: p,
      };
    });
  }, [filteredProfessionals]);

  const getBranchIcon = (slug: string) => {
    switch (slug) {
      case 'salud':
        return <Stethoscope className="w-3.5 h-3.5" />;
      case 'legal':
        return <Scale className="w-3.5 h-3.5" />;
      case 'construccion':
        return <Building2 className="w-3.5 h-3.5" />;
      case 'tecnica':
        return <Cpu className="w-3.5 h-3.5" />;
      case 'bienestar':
        return <Brain className="w-3.5 h-3.5" />;
      case 'finanzas':
        return <TrendingUp className="w-3.5 h-3.5" />;
      case 'oficios':
        return <Wrench className="w-3.5 h-3.5" />;
      default:
        return <GraduationCap className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Encuentra especialistas con recomendaciones reales
        </h1>
      </div>

      {/* Search Input Bar (Frosted Capsule) */}
      <div className="rgb-border-search rounded-[32px] shadow-2xl transition-all duration-300 focus-within:shadow-[#7C3AED]/20 focus-within:shadow-2xl max-w-3xl mx-auto">
        <div className="rgb-bg-surface relative z-[1] p-2 rounded-[30px] flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Buscar por nombre, especialidad médica, abogacía, ciudad..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-4 py-3 pl-11 rounded-full bg-white/[0.03] border border-white/10 text-white text-xs sm:text-sm focus:border-white/20 focus:outline-none placeholder:text-white/40"
            />
            <Search className="w-5 h-5 text-white/40 absolute left-3.5 top-3.5" />
          </div>

          {query && (
            <button
              onClick={() => setQuery('')}
              className="px-3 py-2 text-xs text-white/50 hover:text-white cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Filter Row: Branches & Cities */}
      <div className="space-y-4">
        {/* Branch Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedBranchId('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
              selectedBranchId === 'all'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-lg shadow-[#7C3AED]/20'
                : 'bg-white dark:bg-[#131726]/60 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/60 hover:text-slate-900 dark:hover:text-white backdrop-blur-md shadow-sm'
            }`}
          >
            Todas las Ramas
          </button>

          {state.branches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranchId(b.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                selectedBranchId === b.id
                  ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-lg shadow-[#7C3AED]/20'
                  : 'bg-white dark:bg-[#131726]/60 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/60 hover:text-slate-900 dark:hover:text-white backdrop-blur-md shadow-sm'
              }`}
            >
              <span>{getBranchIcon(b.slug)}</span>
              <span>{b.name_es}</span>
            </button>
          ))}
        </div>

        {/* Secondary filters: City & Level 2 & Sort & View Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-600 dark:text-white/50 font-medium">Ubicación:</span>
              <select
                value={selectedCityId}
                onChange={(e) => setSelectedCityId(e.target.value)}
                className="px-3.5 py-1.5 rounded-2xl bg-white dark:bg-[#131726] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#7C3AED] focus:outline-none backdrop-blur-md cursor-pointer shadow-sm"
              >
                <option value="all">Todas las Ciudades</option>
                {state.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2">
              <span className="text-slate-600 dark:text-white/50 font-medium flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 dark:text-white/40" />
                Ordenar:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3.5 py-1.5 rounded-2xl bg-white dark:bg-[#131726] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#7C3AED] focus:outline-none backdrop-blur-md cursor-pointer shadow-sm"
              >
                <option value="relevance">Relevancia / Destacados</option>
                <option value="recommendations">Más Recomendaciones</option>
                <option value="trustScore">Mayor Trust Score</option>
                <option value="alphabetical">Alfabético (A - Z)</option>
                <option value="alphabetical_desc">Alfabético (Z - A)</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none bg-white dark:bg-[#131726]/60 border border-slate-200 dark:border-white/10 px-3 py-1.5 rounded-2xl backdrop-blur-md shadow-sm">
              <input
                type="checkbox"
                checked={onlyLevel2}
                onChange={(e) => setOnlyLevel2(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-white/10 border-white/20 text-[#7C3AED] focus:ring-[#7C3AED]/40 cursor-pointer"
              />
              <span className="text-slate-800 dark:text-white/80 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Solo Verificados Nivel 2
              </span>
            </label>
          </div>

          {/* View mode toggle: Grid vs List vs Map */}
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-[#131726]/80 border border-slate-300/80 dark:border-white/10 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Vista en Cuadrícula"
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cuadrícula</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Vista en Lista"
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('map')}
              title="Ver en Mapa"
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white shadow-sm'
                  : 'text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Mapa</span>
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-white/50 pt-2 border-t border-slate-200 dark:border-white/10">
        <span>
          Mostrando <strong className="text-slate-900 dark:text-white">{displayedProfessionals.length}</strong> de{' '}
          <strong className="text-slate-900 dark:text-white">
            {remoteMeta.totalCount !== null ? Math.max(remoteMeta.totalCount, filteredProfessionals.length) : filteredProfessionals.length}
          </strong>{' '}
          profesionales
          {remoteMeta.isSearching ? ' · Actualizando...' : ''}
        </span>
        <span className="text-slate-500 dark:text-white/40 hidden sm:inline">
          {sortBy === 'recommendations' && 'Ordenado por: Más recomendaciones'}
          {sortBy === 'trustScore' && 'Ordenado por: Mayor Trust Score'}
          {sortBy === 'alphabetical' && 'Ordenado por: Alfabético (A - Z)'}
          {sortBy === 'alphabetical_desc' && 'Ordenado por: Alfabético (Z - A)'}
          {sortBy === 'relevance' && 'Ordenado por: Relevancia'}
        </span>
      </div>

      {/* VIEW MODE: MAP VIEW */}
      {viewMode === 'map' ? (
        <InteractiveDirectoryMap
          type="professionals"
          items={mapItems}
          cities={state.cities}
          selectedCityId={selectedCityId}
          onSelectCity={(cid) => setSelectedCityId(cid)}
          onNavigate={onNavigate}
        />
      ) : filteredProfessionals.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white/80 dark:bg-[#131726]/40 border border-slate-200 dark:border-white/10 text-center space-y-2 backdrop-blur-md">
          <Search className="w-8 h-8 text-slate-400 dark:text-white/30 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">No se encontraron resultados</h3>
          <p className="text-xs text-slate-600 dark:text-white/50 max-w-sm mx-auto">
            Prueba ajustando los términos de búsqueda o quitando los filtros aplicados.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* VIEW MODE: LIST VIEW */
        <div className="flex flex-col gap-3">
          {displayedProfessionals.map((person) => {
            const trust = getPersonGlobalTrust(person.id);
            const roles = getRolesByPerson(person.id).filter((r) => r.is_active);
            const mainProf = state.professions.find((p) => p.id === person.declared_professions[0]);
            const city = state.cities.find((c) => c.id === person.work_address?.city_id);

            return (
              <div
                key={person.id}
                className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-[#131726]/60 border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 shadow-md hover:shadow-xl backdrop-blur-md transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-slate-50 dark:hover:bg-[#191D2D]/80"
              >
                {/* Left Side: Avatar + Details */}
                <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                  <div className="relative flex-shrink-0">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-0.5 shadow-md">
                      <img
                        src={person.avatar_url || ''}
                        alt={person.first_name}
                        className="w-full h-full rounded-[14px] object-cover bg-[#080A12]"
                      />
                    </div>
                    {person.verification_level === 2 && (
                      <div
                        className="absolute -bottom-1 -right-1 p-1 rounded-lg bg-emerald-500 text-slate-950 shadow"
                        title="Nivel 2 Verificado"
                      >
                        <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight group-hover:text-[#6366F1] dark:group-hover:text-[#7C3AED] transition-colors">
                        {person.first_name} {person.last_name}
                      </h3>
                      {person.verification_level === 2 && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <ShieldCheck className="w-3 h-3" /> Verificado Nivel 2
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-semibold text-[#7c3aed] dark:text-[#7C3AED]">
                        {mainProf?.name_es || 'Profesional'}
                      </span>
                      {city && (
                        <span className="text-slate-600 dark:text-white/60 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 dark:text-white/40" />
                          {city.name}
                        </span>
                      )}
                      {roles[0] && (
                        <span className="text-slate-500 dark:text-white/50 flex items-center gap-1 text-[11px] hidden md:inline-flex">
                          <Building2 className="w-3 h-3 text-[#7c3aed] dark:text-[#7C3AED]" />
                          {roles[0].place.name}
                          {roles.length > 1 && ` (+${roles.length - 1})`}
                        </span>
                      )}
                    </div>

                    {person.bio && (
                      <p className="text-xs text-slate-600 dark:text-white/70 line-clamp-1 sm:line-clamp-2 max-w-2xl leading-relaxed pt-0.5">
                        {person.bio}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Side: Trust Score + Recommendations + Action Button */}
                <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-white/10 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <TrustScoreBadge
                      score={trust.score}
                      totalEndorsements={trust.totalEndorsements}
                      size="sm"
                      showLabel={false}
                    />
                    <div className="text-right hidden sm:block">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {trust.totalUnique > 0 ? `${trust.totalUnique}` : '0'}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-white/50">
                        {trust.totalUnique === 1 ? 'recomendación' : 'recomendaciones'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onNavigate('profile', person.slug)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-900 dark:text-white border border-slate-300 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Ver Perfil</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW MODE: GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedProfessionals.map((person) => {
            const trust = getPersonGlobalTrust(person.id);
            const roles = getRolesByPerson(person.id).filter((r) => r.is_active);
            const mainProf = state.professions.find((p) => p.id === person.declared_professions[0]);
            const city = state.cities.find((c) => c.id === person.work_address?.city_id);

            return (
              <div
                key={person.id}
                className="p-6 rounded-3xl bg-white/95 dark:bg-[#131726]/60 border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 shadow-md hover:shadow-xl backdrop-blur-md transition-all duration-300 flex flex-col justify-between group hover:bg-slate-50 dark:hover:bg-[#191D2D]/80"
              >
                <div className="space-y-4">
                  {/* Top Row: Avatar + Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-0.5 shadow-md">
                        <img
                          src={person.avatar_url || ''}
                          alt={person.first_name}
                          className="w-full h-full rounded-[14px] object-cover bg-[#080A12]"
                        />
                      </div>
                      {person.verification_level === 2 && (
                        <div
                          className="absolute -bottom-1 -right-1 p-1 rounded-lg bg-emerald-500 text-slate-950 shadow"
                          title="Nivel 2 Verificado"
                        >
                          <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
                        </div>
                      )}
                    </div>

                    <TrustScoreBadge
                      score={trust.score}
                      totalEndorsements={trust.totalEndorsements}
                      size="sm"
                      showLabel={false}
                    />
                  </div>

                  {/* Name & Specialty */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight group-hover:text-[#6366F1] dark:group-hover:text-[#7C3AED] transition-colors">
                      {person.first_name} {person.last_name}
                    </h3>
                    <p className="text-xs font-semibold text-[#7c3aed] dark:text-[#7C3AED] mt-0.5">
                      {mainProf?.name_es || 'Profesional'}
                    </p>

                    {city && (
                      <p className="text-[11px] text-slate-500 dark:text-white/50 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400 dark:text-white/40" />
                        {city.name}
                      </p>
                    )}
                  </div>

                  {/* Bio Truncated */}
                  <p className="text-xs text-slate-600 dark:text-white/70 line-clamp-2 leading-relaxed">
                    {person.bio}
                  </p>

                  {/* Places Summary */}
                  {roles.length > 0 && (
                    <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-[11px] text-slate-600 dark:text-white/60 space-y-1 backdrop-blur-md">
                      <div className="font-semibold text-slate-900 dark:text-white/80 flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-[#7c3aed] dark:text-[#7C3AED]" />
                        {roles[0].place.name}
                      </div>
                      {roles.length > 1 && (
                        <span className="text-[10px] text-[#7c3aed] dark:text-[#7C3AED]">
                          +{roles.length - 1} lugar(es) más
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-white/40 font-medium">
                    {trust.totalUnique > 0 ? `${trust.totalUnique} recomendaciones` : 'Nuevo'}
                  </span>

                  <button
                    onClick={() => onNavigate('profile', person.slug)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-900 dark:text-white border border-slate-300 dark:border-white/10 text-xs font-semibold flex items-center gap-1 backdrop-blur-md transition-colors cursor-pointer"
                  >
                    <span>Ver Perfil</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode !== 'map' && (visibleCount < filteredProfessionals.length || remoteMeta.hasMore) && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            disabled={remoteMeta.isSearching}
            onClick={handleLoadMore}
            className="px-6 py-2.5 rounded-full bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-300 dark:border-white/15 text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {remoteMeta.isSearching ? 'Cargando más...' : 'Cargar más profesionales'}
          </button>
        </div>
      )}
    </div>
  );
};
