/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Person, Role, Place, RefProfession } from '../../types';
import {
  Calendar,
  Clock,
  MapPin,
  Building2,
  CheckCircle2,
  X,
  AlertCircle,
  FileText,
  User,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Ban,
  Trash2,
  CalendarX,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../../lib/constants';

interface AppointmentBookingModalProps {
  person: Person;
  initialRole?: (Role & { place: Place; profession: RefProfession }) | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AppointmentBookingModal: React.FC<AppointmentBookingModalProps> = ({
  person,
  initialRole,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    state,
    currentUser,
    getRolesByPerson,
    createAppointmentRequest,
    cancelAppointment,
    checkDateAvailability,
    hasActiveAppointmentWithProfessional,
    openAuthModal,
  } = useApp();

  const activeRoles = getRolesByPerson(person.id).filter((r) => r.is_active);

  // Default tomorrow's date formatted as YYYY-MM-DD
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateStr = tomorrow.toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState<string>(minDateStr);
  const [selectedTime, setSelectedTime] = useState<string>('10:00');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    initialRole?.id || activeRoles[0]?.id || ''
  );
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCancellingPending, setIsCancellingPending] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState<{
    id: string;
    date: string;
    time: string;
    placeName: string;
  } | null>(null);

  if (!isOpen) return null;

  const currentSelectedRole = activeRoles.find((r) => r.id === selectedRoleId) || activeRoles[0];
  const selectedPlace = currentSelectedRole?.place;
  const selectedProfession = currentSelectedRole?.profession;

  // Check if current user already has an active pending request with this professional
  const activePendingCheck = currentUser.person_id
    ? hasActiveAppointmentWithProfessional(currentUser.person_id, person.id)
    : { hasActive: false };

  // Check if selected date is blocked for this professional
  const blockCheck = checkDateAvailability(person.id, selectedDate);

  // Calculate day of week of selected date (0 = Sunday, 1 = Monday, etc.)
  const selectedDateObj = new Date(selectedDate + 'T12:00:00');
  const dayOfWeekIndex = selectedDateObj.getDay();
  const dayName = DAYS_OF_WEEK.find((d) => d.value === dayOfWeekIndex)?.label || 'Día';

  // Check if professional has specific schedule on this day for this role
  const roleSchedules = state.workSchedules.filter(
    (ws) => ws.role_id === currentSelectedRole?.id && ws.day_of_week === dayOfWeekIndex
  );

  // Professional's active blocked rules for info badges
  const professionalBlocks = (state.blockedAvailabilities || []).filter(
    (b) => b.person_id === person.id
  );

  // Generate standard timeslots or schedule-based slots
  const standardTimeSlots = [
    '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30', '18:00', '18:30', '19:00',
  ];

  const handleCancelExisting = () => {
    if (!activePendingCheck.appointment) return;
    setIsCancellingPending(true);
    const res = cancelAppointment(activePendingCheck.appointment.id, 'Cancelado por el solicitante desde el modal de reserva.');
    setIsCancellingPending(false);
    if (!res.success) {
      setErrorMsg(res.error || 'No se pudo cancelar la solicitud.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (currentUser.role === 'guest' || !currentUser.person_id) {
      openAuthModal({
        title: 'Solicitar Turno',
        subtitle: 'Inicia sesión para pedir un turno con este profesional.',
      });
      return;
    }

    if (activePendingCheck.hasActive) {
      setErrorMsg(
        'Ya posees una solicitud de turno pendiente con este profesional. Debes esperar su respuesta o cancelarla para solicitar una nueva fecha.'
      );
      return;
    }

    if (blockCheck.isBlocked) {
      setErrorMsg(
        `La fecha elegida no está disponible (${blockCheck.reason || 'Bloqueada por el profesional'}). Por favor elige otra fecha.`
      );
      return;
    }

    if (!selectedPlace) {
      setErrorMsg('Debes seleccionar un lugar de atención válido.');
      return;
    }

    setIsSubmitting(true);
    const res = createAppointmentRequest({
      professional_person_id: person.id,
      role_id: currentSelectedRole?.id,
      place_id: selectedPlace.id,
      place_name: selectedPlace.name,
      profession_id: selectedProfession?.id || person.declared_professions[0] || 'prof_general',
      date: selectedDate,
      time: selectedTime,
      notes: notes.trim() || undefined,
    });

    setIsSubmitting(false);

    if (res.success && res.appointmentId) {
      setBookedAppointment({
        id: res.appointmentId,
        date: selectedDate,
        time: selectedTime,
        placeName: selectedPlace.name,
      });
      if (onSuccess) onSuccess();
    } else {
      setErrorMsg(res.error || 'No se pudo registrar la solicitud de turno.');
    }
  };

  const handleModalClose = () => {
    setBookedAppointment(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl my-8 rounded-[32px] bg-[#131726] border border-white/10 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Close Button */}
        <button
          onClick={handleModalClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {bookedAppointment ? (
          /* Success Screen */
          <div className="text-center py-6 space-y-6 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                <Clock className="w-3.5 h-3.5" />
                Estado: Pendiente de Revisión
              </span>
              <h3 className="text-2xl font-black text-white tracking-tight">
                ¡Solicitud de Turno Enviada!
              </h3>
              <p className="text-xs sm:text-sm text-white/70 max-w-md mx-auto leading-relaxed">
                Tu solicitud ha sido registrada correctamente y enviada al panel profesional de{' '}
                <strong>{person.first_name} {person.last_name}</strong>.
              </p>
            </div>

            {/* Appointment Summary Box */}
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-left space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-white/50">Profesional:</span>
                <span className="text-white font-bold">{person.first_name} {person.last_name}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-white/50">Fecha Solicitada:</span>
                <span className="text-white font-semibold capitalize">
                  {dayName}, {bookedAppointment.date}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-white/50">Hora:</span>
                <span className="text-[#7C3AED] font-mono font-bold text-sm">
                  {bookedAppointment.time} hs
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/50">Lugar de Atención:</span>
                <span className="text-white font-semibold">{bookedAppointment.placeName}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-left text-xs text-white/70 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
              <span>
                El profesional revisará tu solicitud desde su panel. Podrá <strong>confirmarla</strong>, <strong>rechazarla</strong> o <strong>proponer un cambio de fecha/horario</strong> según su disponibilidad.
              </span>
            </div>

            <button
              onClick={handleModalClose}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
            >
              Entendido / Finalizar
            </button>
          </div>
        ) : (
          /* Booking Form */
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Header with Professional Info */}
            <div className="flex items-center gap-4 pb-4 border-b border-white/10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#7C3AED] p-0.5 shrink-0">
                {person.avatar_url ? (
                  <img
                    src={person.avatar_url}
                    alt={person.first_name}
                    className="w-full h-full rounded-[14px] object-cover bg-[#131726]"
                  />
                ) : (
                  <div className="w-full h-full rounded-[14px] bg-[#131726] flex items-center justify-center font-bold text-white">
                    {person.first_name[0]}{person.last_name[0]}
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Pedir Turno con {person.first_name} {person.last_name}
                  </h3>
                  {person.verification_level === 2 && (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-white/60">
                  Selecciona fecha, horario y lugar de atención para enviar tu solicitud.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Active Pending Request Warning with Cancel Action */}
            {activePendingCheck.hasActive && activePendingCheck.appointment && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block">
                      Ya tienes una solicitud de turno activa con este profesional
                    </span>
                    <span className="text-white/70 block mt-0.5">
                      Turno solicitado para el <strong className="text-white">{activePendingCheck.appointment.date}</strong> a las <strong className="text-white">{activePendingCheck.appointment.time} hs</strong> en {activePendingCheck.appointment.place_name}.
                    </span>
                    <p className="text-[11px] text-amber-300/80 mt-1">
                      No está permitido solicitar múltiples turnos en simultáneo con el mismo profesional. Si necesitas cambiar de fecha, cancela tu solicitud actual primero.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleCancelExisting}
                    disabled={isCancellingPending}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isCancellingPending ? 'Cancelando...' : 'Cancelar Solicitud Actual'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Professional's Active Block Rules Notice */}
            {professionalBlocks.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1.5 text-[11px] text-white/60">
                <span className="font-semibold text-white/80 flex items-center gap-1.5">
                  <Ban className="w-3.5 h-3.5 text-amber-400" />
                  Períodos o días no disponibles configurados por el profesional:
                </span>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {professionalBlocks.map((b) => (
                    <span
                      key={b.id}
                      className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[10px] text-white/70"
                    >
                      {b.type === 'day_of_week' &&
                        `${DAYS_OF_WEEK.find((d) => d.value === b.day_of_week)?.label || 'Día'}: ${b.reason || 'No disponible'}`}
                      {b.type === 'date' && `${b.date}: ${b.reason || 'No disponible'}`}
                      {b.type === 'date_range' &&
                        `${b.start_date} al ${b.end_date}: ${b.reason || 'No disponible'}`}
                      {b.type === 'month' &&
                        `Mes ${b.month}${b.year ? `/${b.year}` : ''}: ${b.reason || 'No disponible'}`}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Step 1: Select Place / Sede */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#7C3AED]" />
                1. Seleccionar Lugar de Atención
              </label>

              {activeRoles.length === 0 ? (
                <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 text-xs text-white/50">
                  Consultorio particular / Sede central
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeRoles.map((role) => {
                    const isSelected = selectedRoleId === role.id;
                    return (
                      <button
                        type="button"
                        key={role.id}
                        onClick={() => setSelectedRoleId(role.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#7C3AED]/15 border-[#7C3AED] shadow-md ring-1 ring-[#7C3AED]'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] text-white/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-white text-xs block truncate">
                            {role.place.name}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                          )}
                        </div>
                        <span className="text-[11px] text-white/50 block truncate mt-0.5">
                          {role.place.street || 'Dirección registrada'}
                        </span>
                        <span className="text-[10px] text-[#A78BFA] block mt-1">
                          {role.slot_duration_minutes || 30} min • {role.profession.name_es}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: Select Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Date Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#6366F1]" />
                  2. Fecha del Turno
                </label>
                <input
                  type="date"
                  min={minDateStr}
                  required
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border text-white text-xs focus:outline-none cursor-pointer ${
                    blockCheck.isBlocked
                      ? 'border-rose-500/60 focus:border-rose-500'
                      : 'border-white/10 focus:border-[#7C3AED]'
                  }`}
                />

                {blockCheck.isBlocked && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
                    <CalendarX className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold block">Fecha No Disponible</span>
                      <span className="text-[11px] text-rose-200/80 block">{blockCheck.reason}</span>
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-white/50 capitalize px-1 flex items-center justify-between">
                  <span>{dayName}</span>
                  {roleSchedules.length > 0 && (
                    <span className="text-emerald-400 font-medium">
                      Atención: {roleSchedules.map((s) => `${s.start_time}-${s.end_time}`).join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Time Slots Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#06B6D4]" />
                  3. Horario Preferido
                </label>
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                >
                  {standardTimeSlots.map((time) => (
                    <option key={time} value={time} className="bg-[#131726] text-white">
                      {time} hs
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-white/40 block px-1">
                  Horario de referencia sujeto a confirmación
                </span>
              </div>
            </div>

            {/* Step 3: Motivo de Consulta / Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#7C3AED]" />
                4. Motivo de Consulta o Observaciones
              </label>
              <textarea
                rows={2}
                placeholder="Ej. Chequeo anual, primera consulta, derivación médica, seguimiento de estudios..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED] resize-none"
              />
            </div>

            {/* Requester Contact Confirmation */}
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1 text-[11px] text-white/70">
              <div className="font-semibold text-white/90 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#6366F1]" />
                Datos del Solicitante Registrado
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-white/60">
                <span>{currentUser.name}</span>
                <span>• {currentUser.email}</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || activePendingCheck.hasActive || blockCheck.isBlocked}
              className={`w-full py-3.5 px-4 rounded-full font-bold text-xs tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activePendingCheck.hasActive || blockCheck.isBlocked
                  ? 'bg-white/10 text-white/40 cursor-not-allowed border border-white/10'
                  : 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white shadow-[#7C3AED]/20 disabled:opacity-50'
              }`}
            >
              {activePendingCheck.hasActive ? (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>Ya posees una solicitud activa (cancélala para cambiar fecha)</span>
                </>
              ) : blockCheck.isBlocked ? (
                <>
                  <CalendarX className="w-4 h-4 text-rose-400" />
                  <span>Fecha no disponible (Selecciona otra fecha)</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  <span>{isSubmitting ? 'Enviando...' : 'Solicitar Turno (Pendiente de Revisión)'}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
