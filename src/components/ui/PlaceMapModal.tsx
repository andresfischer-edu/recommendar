/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, MapPin, ExternalLink, Navigation } from 'lucide-react';
import { Place, RefCity } from '../../types';

interface PlaceMapModalProps {
  place: Place;
  city?: RefCity;
  isOpen: boolean;
  onClose: () => void;
}

export const PlaceMapModal: React.FC<PlaceMapModalProps> = ({
  place,
  city,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const lat = city?.latitude || -27.3671;
  const lng = city?.longitude || -55.8961;

  // OpenStreetMap embed iframe
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.015}%2C${lat - 0.015}%2C${lng + 0.015}%2C${lat + 0.015}&layer=mapnik&marker=${lat}%2C${lng}`;

  const externalDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${place.name}, ${place.street}, ${city?.name || 'Posadas'}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in">
      <div className="relative w-full max-w-xl rounded-3xl bg-[#131726]/90 border border-white/10 shadow-2xl backdrop-blur-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED]">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">{place.name}</h3>
              <p className="text-xs text-white/50">
                {place.street}, {city?.name || 'Misiones'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Map View */}
        <div className="relative h-72 w-full bg-[#080A12]">
          <iframe
            title={place.name}
            src={mapUrl}
            className="w-full h-full border-0 filter contrast-[0.95] brightness-[0.9]"
            loading="lazy"
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 bg-[#131726] border-t border-white/10 text-xs">
          <div className="text-white/60">
            {place.phone ? <span>Tel: <strong className="text-white">{place.phone}</strong></span> : 'Atención presencial'}
          </div>

          <a
            href={externalDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold flex items-center gap-1.5 shadow-lg transition-transform hover:scale-105"
          >
            <Navigation className="w-3.5 h-3.5" />
            Cómo llegar
          </a>
        </div>
      </div>
    </div>
  );
};
