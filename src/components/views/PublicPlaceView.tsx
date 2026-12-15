/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Place } from '../../types';
import { PlaceMapModal } from '../ui/PlaceMapModal';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import { InteractiveDirectoryMap } from '../ui/InteractiveDirectoryMap';
import { GooglePlaceWidget } from '../places/GooglePlaceWidget';
import { GooglePlacesSyncModal } from '../places/GooglePlacesSyncModal';
import { PlaceClaimModal } from '../places/PlaceClaimModal';
import { EditPlaceModal } from '../places/EditPlaceModal';
import {
  Building2,
  ShieldCheck,
  MapPin,
  Phone,
  Globe,
  Users,
  Navigation,
  ArrowRight,
  Stethoscope,
  Clock,
  CreditCard,
  Map as MapIcon,
  LayoutGrid,
  Sparkles,
  Crown,
  CheckCircle2,
  Pencil,
  FileText,
  Loader2,
} from 'lucide-react';

interface PublicPlaceViewProps {
  slug?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const PublicPlaceView: React.FC<PublicPlaceViewProps> = ({ slug, onNavigate }) => {
  const {
    state,
    getPlaceBySlug,
    getPersonGlobalTrust,
    isPlaceOwner,
    canManagePlaceGoogleSync,
    isAdmin,
    isHydrating,
    ensurePlaceHydrated,
  } = useApp();
  const [isSlugHydrating, setIsSlugHydrating] = useState(false);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    setIsSlugHydrating(true);
    ensurePlaceHydrated(slug)
      .catch(() => false)
      .finally(() => {
        if (active) setIsSlugHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [slug, ensurePlaceHydrated]);
  const [selectedMapPlace, setSelectedMapPlace] = useState<Place | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedCityId, setSelectedCityId] = useState<string>('all');

  const filteredPlaces = useMemo(() => {
    return state.places.filter((p) => {
      if (selectedCityId !== 'all' && p.city_id !== selectedCityId) {
        return false;
      }
      return true;
    });
  }, [state.places, selectedCityId]);

  const mapItems = useMemo(() => {
    return filteredPlaces.map((p) => {
      const city = state.cities.find((c) => c.id === p.city_id);
      const activeProfCount = state.roles.filter((r) => r.place_id === p.id && r.is_active).length;

      return {
        id: p.id,
        name: p.name,
        subtitle: `${p.type} • ${activeProfCount} profesionales`,
        city,
        street: p.street,
        verificationLevel: p.verification_score >= 50 ? 2 : 1,
        slug: p.slug,
        rawItem: p,
      };
    });
  }, [filteredPlaces, state.roles, state.cities]);

  // If slug is provided, show single place; otherwise show places directory
  if (slug) {
    const place = getPlaceBySlug(slug);
    if (!place) {
      if (isHydrating || isSlugHydrating) {
        return (
          <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto mb-4">
              <Loader2 className="w-8 h-8 text-[#06B6D4] animate-spin" />
            </div>
            <h2 className="text-lg font-bold text-white">Cargando establecimiento...</h2>
          </div>
        );
      }
      return (
        <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
          <h2 className="text-lg font-bold text-white">Establecimiento no encontrado</h2>
          <button
            onClick={() => onNavigate('places')}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold shadow-lg"
          >
            Ver todos los lugares
          </button>
        </div>
      );
    }

    const city = state.cities.find((c) => c.id === place.city_id);
    const placeRoles = state.roles.filter((r) => r.place_id === place.id && r.is_active);

    const isOwner = isPlaceOwner(place);
    const canManageGoogle = canManagePlaceGoogleSync(place);
    const hasOwnerRole = state.roles.some((r) => r.place_id === place.id && r.charge_type === 'owner' && r.is_active);
    const isClaimed = Boolean(
      place.owner_person_id || place.claimed_by_person_id || place.claim_status === 'claimed' || hasOwnerRole
    );

    const handleClaimClick = () => {
      const isLoggedIn = Boolean(state.currentUser.person_id && state.currentUser.role !== 'guest');
      if (!isLoggedIn) {
        onNavigate('login', place.slug);
        return;
      }
      const claimantPerson = state.currentUser.person_id
        ? state.persons.find((p) => p.id === state.currentUser.person_id)
        : undefined;
      const isPremiumClaimant = isAdmin || (claimantPerson?.plan || 'free') === 'premium';
      if (!isPremiumClaimant) {
        onNavigate('dashboard', 'plan');
        return;
      }
      setIsClaimModalOpen(true);
    };

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Place Hero */}
        <div className="p-8 rounded-3xl bg-[#131726]/75 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 flex items-center justify-center text-[#A78BFA]">
                <Building2 className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-extrabold text-white tracking-tight">
                    {place.name}
                  </h1>
                  {place.verification_score >= 50 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Lugar Verificado ({place.verification_score} pts)
                    </span>
                  )}
                  {isClaimed && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-blue-400" />
                      Titular Verificado
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[#7C3AED] mt-1">{place.type}</p>
                <p className="text-xs text-white/50 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-white/40" />
                  {place.street}, {city?.name || 'Misiones'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setSelectedMapPlace(place)}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-[#7C3AED]/20 transition-all shrink-0 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              Ver en Mapa y Cómo Llegar
            </button>
          </div>

          {/* Institutional Ownership / Claim Card */}
          {isOwner ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-white block">
                    Eres el Propietario Verificado de este Establecimiento
                  </span>
                  <span className="text-emerald-300/80 text-[11px]">
                    Cuentas con permisos de titularidad para gestionar este perfil institucional y vincularlo con Google Places.
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Editar Información y Bio</span>
                </button>
                <button
                  onClick={() => setIsSyncModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-500/30 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{place.google_place ? 'Gestionar Google Places' : 'Vincular con Google Places'}</span>
                </button>
                <button
                  onClick={() => onNavigate('dashboard', 'places')}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Ver en Mis Lugares</span>
                </button>
              </div>
            </div>
          ) : !isClaimed ? (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div className="flex items-start sm:items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0 mt-0.5 sm:mt-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">
                      ¿Eres el propietario o director de este establecimiento?
                    </h4>
                  </div>
                  <p className="text-white/60 text-xs">
                    Reclama la titularidad de este perfil institucional para agregarlo a tu sección de <b>Mis Lugares</b>, gestionar sus datos oficiales y sincronizar opiniones.
                  </p>
                </div>
              </div>
              <button
                onClick={handleClaimClick}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/20 transition-all shrink-0"
              >
                <ShieldCheck className="w-4 h-4 fill-black" />
                Reclamar este Lugar
              </button>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs text-white/50">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                Establecimiento verificado y administrado por su titular oficial
              </span>
              {isAdmin && (
                <button
                  onClick={() => setIsSyncModalOpen(true)}
                  className="text-amber-400 hover:underline text-[11px] font-semibold cursor-pointer"
                >
                  Acceso Super Administrador (Google Places)
                </button>
              )}
            </div>
          )}

          {/* Institutional Bio / Description */}
          {place.description ? (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#7C3AED]" />
                  Descripción y Presentación Institucional
                </span>
                {isOwner && (
                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    className="text-[11px] text-[#A78BFA] hover:underline flex items-center gap-1 cursor-pointer font-medium"
                  >
                    <Pencil className="w-3 h-3" /> Editar Bio
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed whitespace-pre-line">
                {place.description}
              </p>
            </div>
          ) : isOwner ? (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-white/50">
                <FileText className="w-4 h-4 text-[#7C3AED] shrink-0" />
                <span>Aún no has agregado una descripción o biografía para este establecimiento.</span>
              </div>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 text-[#A78BFA]" />
                Agregar Descripción
              </button>
            </div>
          ) : null}

          {/* Details & Health Coverages */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="text-white/50">Teléfono:</span>
              <div className="font-mono text-white font-semibold">{place.phone || 'No especificado'}</div>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="text-white/50">Sitio Web:</span>
              <div>
                {place.website ? (
                  <a
                    href={place.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#7C3AED] hover:underline flex items-center gap-1 truncate"
                  >
                    <Globe className="w-3 h-3 shrink-0" />
                    <span className="truncate">{place.website.replace('https://', '')}</span>
                  </a>
                ) : (
                  <span className="text-white/40">No especificado</span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="text-white/50">Puntaje Institucional:</span>
              <div className="text-emerald-400 font-bold font-mono">{place.verification_score} / 100</div>
            </div>
          </div>

          {place.health_coverages.length > 0 && (
            <div className="pt-2 text-xs">
              <span className="text-white/60 font-semibold block mb-2">
                Coberturas y Obras Sociales recibidas:
              </span>
              <div className="flex flex-wrap gap-2">
                {place.health_coverages.map((cov, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-xl bg-white/[0.04] text-[#A78BFA] border border-white/10 text-xs"
                  >
                    {cov}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Google Places Official Integration Widget */}
          <GooglePlaceWidget
            place={place}
            canManage={canManageGoogle}
            onOpenSyncModal={() => setIsSyncModalOpen(true)}
          />
        </div>

        {/* Associated Professionals Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#7C3AED]" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Profesionales que Atienden en este Establecimiento
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {placeRoles.map((role) => {
              const person = state.persons.find((p) => p.id === role.person_id);
              const prof = state.professions.find((p) => p.id === role.profession_id);
              if (!person) return null;

              const trust = getPersonGlobalTrust(person.id);

              return (
                <div
                  key={role.id}
                  className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 hover:border-white/20 transition-all flex items-center justify-between gap-4 backdrop-blur-md"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={person.avatar_url || ''}
                      alt={person.first_name}
                      className="w-12 h-12 rounded-2xl object-cover ring-1 ring-white/15"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-white text-sm">
                          {person.first_name} {person.last_name}
                        </h4>
                        {person.verification_level === 2 && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </div>
                      <p className="text-xs text-[#7C3AED] font-medium">
                        {role.custom_title || prof?.name_es}
                      </p>
                      <div className="mt-1">
                        <TrustScoreBadge score={trust.score} size="sm" showLabel={false} />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onNavigate('profile', person.slug)}
                    className="p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 text-white transition-colors border border-white/10 cursor-pointer"
                    title="Ver perfil profesional"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Map Modal */}
        {selectedMapPlace && (
          <PlaceMapModal
            place={selectedMapPlace}
            city={city}
            isOpen={true}
            onClose={() => setSelectedMapPlace(null)}
          />
        )}

        <GooglePlacesSyncModal
          place={place}
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
        />
        <PlaceClaimModal
          place={place}
          isOpen={isClaimModalOpen}
          onClose={() => setIsClaimModalOpen(false)}
          onOpenGoogleSync={() => setIsSyncModalOpen(true)}
          onNavigate={onNavigate}
        />
        <EditPlaceModal
          place={place}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onOpenGoogleSync={() => setIsSyncModalOpen(true)}
        />
      </div>
    );
  }

  // Directory view
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#131726]/80 text-white/90 border border-white/10 backdrop-blur-md mb-2">
            <Building2 className="w-3.5 h-3.5 text-[#7C3AED]" />
            Red de Establecimientos Vinculados
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Establecimientos y Centros de Atención
          </h1>
          <p className="text-xs sm:text-sm text-white/60 mt-1">
            Consultorios, sanatorios, clínicas y estudios verificados en la provincia.
          </p>
        </div>

        {/* View Mode Switcher: Grid vs Map */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#131726]/80 border border-white/10 backdrop-blur-md shrink-0">
          <button
            id="places-view-mode-grid"
            type="button"
            onClick={() => setViewMode((prev) => (prev === 'grid' ? 'map' : 'grid'))}
            title={viewMode === 'grid' ? 'Actualmente en Cuadrícula. Clic para alternar a Mapa' : 'Ver en Cuadrícula'}
            className={`px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20'
                : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Cuadrícula</span>
          </button>

          <button
            id="places-view-mode-map"
            type="button"
            onClick={() => setViewMode((prev) => (prev === 'map' ? 'grid' : 'map'))}
            title={viewMode === 'map' ? 'Actualmente en Mapa. Clic para alternar a Cuadrícula' : 'Ver en Mapa'}
            className={`px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer ${
              viewMode === 'map'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white shadow-sm ring-1 ring-white/30'
                : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Ver en Mapa</span>
          </button>
        </div>
      </div>

      {/* City filter row */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-white/50 font-medium">Filtrar por ciudad:</span>
        <select
          value={selectedCityId}
          onChange={(e) => setSelectedCityId(e.target.value)}
          className="px-3.5 py-1.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-white/20 backdrop-blur-md cursor-pointer"
        >
          <option value="all">Todas las Ciudades</option>
          {state.cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* MAP VIEW */}
      {viewMode === 'map' ? (
        <InteractiveDirectoryMap
          type="places"
          items={mapItems}
          cities={state.cities}
          selectedCityId={selectedCityId}
          onSelectCity={(cid) => setSelectedCityId(cid)}
          onNavigate={onNavigate}
        />
      ) : (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map((place) => {
            const city = state.cities.find((c) => c.id === place.city_id);
            const activeProfCount = state.roles.filter((r) => r.place_id === place.id && r.is_active).length;

            return (
              <div
                key={place.id}
                className="p-6 rounded-3xl bg-[#131726]/60 border border-white/10 hover:border-white/20 shadow-2xl backdrop-blur-md transition-all flex flex-col justify-between group hover:bg-[#191D2D]/80"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 flex items-center justify-center text-[#A78BFA]">
                      <Building2 className="w-6 h-6" />
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {place.verification_score >= 50 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          Verificado
                        </span>
                      )}
                      {(place.owner_person_id || place.claimed_by_person_id || place.claim_status === 'claimed') && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-blue-400" />
                          Titular Oficial
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-white text-base group-hover:text-[#6366F1] dark:group-hover:text-[#7C3AED] transition-colors">
                      {place.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#7C3AED] mt-0.5">{place.type}</p>
                    <p className="text-xs text-white/50 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-white/40 shrink-0" />
                      <span className="truncate">{place.street}, {city?.name || 'Misiones'}</span>
                    </p>
                    {place.description && (
                      <p className="text-xs text-white/60 line-clamp-2 mt-2 leading-relaxed">
                        {place.description}
                      </p>
                    )}
                  </div>

                  <div className="text-xs text-white/50 pt-1">
                    <strong className="text-white font-mono">{activeProfCount}</strong> profesional(es) asociado(s)
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedMapPlace(place)}
                    className="text-xs text-[#7C3AED] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Mapa
                  </button>

                  <button
                    onClick={() => onNavigate('place', place.slug)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-xs font-semibold flex items-center gap-1 backdrop-blur-md transition-colors cursor-pointer"
                  >
                    <span>Ver Ficha</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedMapPlace && (
        <PlaceMapModal
          place={selectedMapPlace}
          city={state.cities.find((c) => c.id === selectedMapPlace.city_id)}
          isOpen={true}
          onClose={() => setSelectedMapPlace(null)}
        />
      )}
    </div>
  );
};
