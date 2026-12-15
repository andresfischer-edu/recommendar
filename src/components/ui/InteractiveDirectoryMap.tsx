/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, Place, RefCity } from '../../types';
import { TrustScoreBadge } from './TrustScoreBadge';
import {
  MapPin,
  Building2,
  ShieldCheck,
  ArrowRight,
  Navigation,
  Sparkles,
  Layers,
  ZoomIn,
  ZoomOut,
  ExternalLink,
} from 'lucide-react';

interface InteractiveDirectoryMapProps {
  type: 'professionals' | 'places';
  items: Array<{
    id: string;
    name: string;
    subtitle?: string;
    city: RefCity | undefined;
    street?: string;
    avatarUrl?: string;
    verificationLevel?: number;
    trustScore?: number;
    endorsementsCount?: number;
    slug: string;
    rawItem: Person | Place;
  }>;
  cities: RefCity[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  onNavigate: (view: string, param?: string) => void;
}

export const InteractiveDirectoryMap: React.FC<InteractiveDirectoryMapProps> = ({
  type,
  items,
  cities,
  selectedCityId,
  onSelectCity,
  onNavigate,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(items[0]?.id || null);

  const activeCity = cities.find((c) => c.id === selectedCityId) || cities[0];
  const lat = activeCity?.latitude || -27.3671;
  const lng = activeCity?.longitude || -55.8961;

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0];

  // OpenStreetMap embed URL centered around active city
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.04}%2C${lat - 0.03}%2C${lng + 0.04}%2C${lat + 0.03}&layer=mapnik`;

  return (
    <div className="rounded-3xl bg-[#131726]/80 border border-white/10 shadow-2xl backdrop-blur-2xl overflow-hidden flex flex-col lg:flex-row min-h-[560px]">
      {/* Left / Top Controls & Item List Sidebar */}
      <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-5 flex flex-col justify-between bg-black/20 backdrop-blur-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#7C3AED]" />
              <h3 className="text-sm font-bold text-white">
                {type === 'professionals' ? 'Especialistas en Zona' : 'Establecimientos en Mapa'}
              </h3>
            </div>
            <span className="text-[11px] font-mono text-white/50">{items.length} puntos</span>
          </div>

          {/* City selector inside map */}
          <div className="space-y-1">
            <label className="text-[11px] text-white/50 font-medium">Filtrar por ciudad:</label>
            <select
              value={selectedCityId}
              onChange={(e) => onSelectCity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-white/20"
            >
              <option value="all">Todas las Ciudades</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Scrollable list of items */}
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {items.map((item) => {
              const isSelected = item.id === selectedItemId;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className={`w-full p-3 rounded-2xl text-left text-xs transition-all flex items-start gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#6366F1]/20 via-[#7C3AED]/20 to-transparent border border-white/20 text-white shadow-md'
                      : 'bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 text-white/70 hover:text-white'
                  }`}
                >
                  {item.avatarUrl ? (
                    <img
                      src={item.avatarUrl}
                      alt={item.name}
                      className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/10 shrink-0 mt-0.5"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED] shrink-0 mt-0.5">
                      <Building2 className="w-4 h-4" />
                    </div>
                  )}

                  <div className="truncate flex-1">
                    <div className="font-semibold text-white truncate flex items-center gap-1">
                      <span>{item.name}</span>
                      {item.verificationLevel === 2 && (
                        <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#7C3AED] truncate">{item.subtitle}</p>
                    <p className="text-[10px] text-white/40 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="w-2.5 h-2.5" />
                      {item.street || item.city?.name || 'Misiones'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Item summary card */}
        {selectedItem && (
          <div className="pt-3 mt-3 border-t border-white/10 space-y-2.5">
            <button
              onClick={() =>
                onNavigate(type === 'professionals' ? 'profile' : 'place', selectedItem.slug)
              }
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <span>{type === 'professionals' ? 'Ver Perfil Oficial' : 'Ver Ficha del Lugar'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Right Map Canvas Section */}
      <div className="flex-1 relative min-h-[380px] bg-[#080A12] flex flex-col">
        {/* OpenStreetMap iframe */}
        <iframe
          title="Mapa de Ubicaciones"
          src={mapUrl}
          className="w-full h-full min-h-[380px] border-0 filter contrast-[0.92] brightness-[0.88] grayscale-[0.25]"
          loading="lazy"
        />

        {/* Floating Active Card on Map */}
        {selectedItem && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm p-4 rounded-2xl bg-[#131726]/95 border border-white/15 shadow-2xl backdrop-blur-2xl text-white space-y-2 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedItem.avatarUrl ? (
                  <img
                    src={selectedItem.avatarUrl}
                    alt={selectedItem.name}
                    className="w-11 h-11 rounded-xl object-cover ring-1 ring-white/20"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/20 border border-[#7C3AED]/30 flex items-center justify-center text-[#A78BFA]">
                    <Building2 className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5">
                    {selectedItem.name}
                    {selectedItem.verificationLevel === 2 && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </h4>
                  <p className="text-xs text-[#7C3AED]">{selectedItem.subtitle}</p>
                </div>
              </div>

              {selectedItem.trustScore !== undefined && (
                <TrustScoreBadge
                  score={selectedItem.trustScore}
                  totalEndorsements={selectedItem.endorsementsCount || 0}
                  size="sm"
                  showLabel={false}
                />
              )}
            </div>

            <p className="text-[11px] text-white/60 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-white/40 shrink-0" />
              <span className="truncate">
                {selectedItem.street ? `${selectedItem.street}, ` : ''}
                {selectedItem.city?.name || 'Misiones, Argentina'}
              </span>
            </p>

            <div className="pt-1 flex items-center justify-between gap-2 text-xs">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${selectedItem.name}, ${selectedItem.street || ''}, ${
                    selectedItem.city?.name || 'Posadas'
                  }`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-white/50 hover:text-white flex items-center gap-1"
              >
                <Navigation className="w-3 h-3" />
                Cómo llegar
              </a>

              <button
                type="button"
                onClick={() =>
                  onNavigate(type === 'professionals' ? 'profile' : 'place', selectedItem.slug)
                }
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Acceder</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
