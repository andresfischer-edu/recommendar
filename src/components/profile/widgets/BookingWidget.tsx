/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, ProfileWidgetConfig, Role, Place } from '../../../types';
import { Calendar, Clock, MapPin, CheckCircle2, ChevronRight, AlertCircle, Lock } from 'lucide-react';

interface BookingWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  roles: Role[];
  places: Place[];
  onOpenBooking: (role?: Role) => void;
  planLocked?: boolean;
}

export const BookingWidget: React.FC<BookingWidgetProps> = ({
  person,
  widget,
  roles,
  places,
  onOpenBooking,
  planLocked = false,
}) => {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(roles[0]?.id || '');
  const density = widget.density;

  if (planLocked) {
    return (
      <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#7C3AED]" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Turnos y Consultas'}
          </h3>
        </div>
        <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-xs text-[#A78BFA] space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Turnero disponible con el plan Premium</span>
          </div>
          <p className="text-white/70">
            El profesional coordina consultas a través de sus canales de contacto directo. El turnero online se habilita con el plan Premium.
          </p>
        </div>
      </div>
    );
  }

  if (person.allow_appointments === false) {
    return (
      <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Turnos y Consultas'}
          </h3>
        </div>
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Turnero Online Temporalmente en Pausa</span>
          </div>
          <p className="text-white/70">
            El profesional prefiere coordinar sus consultas directamente por WhatsApp o llamada telefónica. Utiliza el canal de contacto para coordinar día y horario.
          </p>
        </div>
      </div>
    );
  }

  const selectedRole = roles.find((r) => r.id === selectedRoleId) || roles[0];
  const selectedPlace = places.find((p) => p.id === selectedRole?.place_id);

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-br from-[#131726]/90 to-[#131726]/50 border border-emerald-500/20 shadow-xl backdrop-blur-md relative overflow-hidden space-y-4">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              {widget.title || 'Solicitar Turno Directo'}
            </h3>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
            Disponibilidad Inmediata
          </span>
        </div>

        <p className="text-xs text-white/70">
          Selecciona el consultorio donde deseas atenderte y solicita tu cita. Recibirás confirmación directa del profesional.
        </p>

        {/* Place Selector */}
        {roles.length > 1 && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-white/60 block">
              Consultorio de Atención:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {roles.map((role) => {
                const place = places.find((p) => p.id === role.place_id);
                const isSelected = role.id === selectedRoleId;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-white shadow-sm'
                        : 'bg-white/[0.03] border-white/5 text-white/70 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="font-semibold text-xs block truncate">
                      {place?.name || 'Consultorio'}
                    </span>
                    <span className="text-[10px] text-white/50 block truncate">
                      {place?.street}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Place Details if single */}
        {selectedPlace && roles.length <= 1 && (
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="font-semibold text-white/90 block">
                  {selectedPlace.name}
                </span>
                <span className="text-white/50 text-[11px]">
                  {selectedPlace.street}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Booking CTA Button */}
        <button
          type="button"
          onClick={() => onOpenBooking(selectedRole)}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all transform hover:scale-[1.01]"
        >
          <Calendar className="w-4 h-4" />
          <span>Elegir Día y Horario para la Cita</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
