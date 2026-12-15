/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Person, ProfileWidgetConfig, Role, Place, WorkSchedule, RefCity } from '../../../types';
import { DAYS_OF_WEEK } from '../../../lib/constants';
import {
  Building2,
  MapPin,
  Clock,
  Phone,
  Calendar,
  QrCode,
  CreditCard,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface PlacesWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  roles: Role[];
  places: Place[];
  workSchedules: WorkSchedule[];
  cities: RefCity[];
  onOpenMap: (place: Place) => void;
  onOpenQR: (role: Role) => void;
  onOpenBooking: (role: Role) => void;
}

export const PlacesWidget: React.FC<PlacesWidgetProps> = ({
  person,
  widget,
  roles,
  places,
  workSchedules,
  cities,
  onOpenMap,
  onOpenQR,
  onOpenBooking,
}) => {
  const density = widget.density;
  const showSchedules = widget.customSettings?.showSchedules !== false;
  const showCoverages = widget.customSettings?.showCoverages !== false;
  const showPaymentMethods = widget.customSettings?.showPaymentMethods !== false;
  const showMapButton = widget.customSettings?.showMapButton !== false;
  const showQrButton = widget.customSettings?.showQrButton !== false;

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Lugares de Atención'}
          </h3>
        </div>
        <span className="text-xs text-white/50 font-medium">
          {roles.length} {roles.length === 1 ? 'consultorio' : 'consultorios'}
        </span>
      </div>

      {roles.length === 0 ? (
        <p className="text-xs text-white/50 italic">
          No hay lugares de atención cargados actualmente.
        </p>
      ) : (
        <div className="space-y-4">
          {roles.map((role) => {
            const place = places.find((p) => p.id === role.place_id);
            if (!place) return null;
            const city = cities.find((c) => c.id === place.city_id);
            const schedules = workSchedules.filter((ws) => ws.role_id === role.id);

            return (
              <div
                key={role.id}
                className="p-5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors space-y-4"
              >
                {/* Place Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white/95">
                        {place.name}
                      </h4>
                      {place.is_verified && (
                        <span className="p-1 rounded-full bg-emerald-500/15 text-emerald-400" title="Lugar Verificado">
                          <ShieldCheck className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-white/60">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{place.street}, {city?.name || 'Misiones'}</span>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex items-center gap-2 pt-1 sm:pt-0">
                    {showMapButton && (
                      <button
                        type="button"
                        onClick={() => onOpenMap(place)}
                        className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        title="Ver ubicación en mapa interactivo"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="hidden sm:inline">Mapa</span>
                      </button>
                    )}

                    {showQrButton && (
                      <button
                        type="button"
                        onClick={() => onOpenQR(role)}
                        className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        title="Ver y escanear QR de recomendación"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#7C3AED]" />
                        <span className="hidden sm:inline">QR</span>
                      </button>
                    )}

                    {person.allow_appointments !== false && (
                      <button
                        type="button"
                        onClick={() => onOpenBooking(role)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Pedir Turno</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Schedules (controlled by density and toggle) */}
                {showSchedules && schedules.length > 0 && (
                  <div className="pt-2 border-t border-white/5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-white/50 font-medium">
                      <Clock className="w-3.5 h-3.5 text-white/40" />
                      <span>Días y Horarios de Atención:</span>
                    </div>

                    {density === 'compact' ? (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {schedules.map((s) => {
                          const dayObj = DAYS_OF_WEEK.find((d) => d.value === s.day_of_week);
                          return (
                            <span
                              key={s.id}
                              className="px-2 py-0.5 rounded-lg bg-white/[0.04] text-white/70 font-mono"
                            >
                              {dayObj?.short || 'Día'}: {s.start_time}-{s.end_time}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {schedules.map((s) => {
                          const dayObj = DAYS_OF_WEEK.find((d) => d.value === s.day_of_week);
                          return (
                            <div
                              key={s.id}
                              className="p-2 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between"
                            >
                              <span className="text-white/80 font-medium">
                                {dayObj?.label || 'Día'}
                              </span>
                              <span className="font-mono text-[11px] text-emerald-400 font-semibold">
                                {s.start_time} a {s.end_time} hs
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Coberturas & Payment Methods if not compact */}
                {density !== 'compact' && (
                  <div className="pt-2 border-t border-white/5 space-y-2 text-xs">
                    {showCoverages && role.coverages && role.coverages.length > 0 && (
                      <div>
                        <span className="text-white/40 text-[11px] block mb-1">
                          Obras Sociales & Prepagas Aceptadas:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {role.coverages.map((cov, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] font-medium"
                            >
                              {cov}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {showPaymentMethods && role.payment_methods && role.payment_methods.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <CreditCard className="w-3.5 h-3.5 text-white/40 shrink-0" />
                        <span className="text-white/60 text-[11px]">
                          Medios de pago: {role.payment_methods.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
