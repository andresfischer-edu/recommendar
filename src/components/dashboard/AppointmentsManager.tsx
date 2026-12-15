/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AppointmentRequest,
  AppointmentStatus,
  BlockedAvailability,
  BlockedAvailabilityType,
  Person,
  Place,
} from '../../types';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarCheck,
  AlertCircle,
  Building2,
  User,
  Phone,
  Mail,
  FileText,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Filter,
  Check,
  X,
  RefreshCw,
  Ban,
  Plus,
  Trash2,
  CalendarX,
  CalendarRange,
  CalendarOff,
  AlertTriangle,
  Info,
  Lock,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../../lib/constants';

interface AppointmentsManagerProps {
  person: Person;
  isPremium?: boolean;
  onRequirePremium?: () => void;
}

const MONTH_NAMES = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const COMMON_BLOCK_REASONS = [
  'Vacaciones / Receso anual',
  'Congreso o Jornadas médicas',
  'Guardia hospitalaria externa',
  'Licencia médica / Personal',
  'Día no laborable / Feriado',
  'Sin atención presencial',
];

export const AppointmentsManager: React.FC<AppointmentsManagerProps> = ({ person, isPremium = true, onRequirePremium }) => {
  const {
    state,
    currentUser,
    getAppointmentsForProfessional,
    getAppointmentsForRequester,
    approveAppointment,
    rejectAppointment,
    rescheduleAppointment,
    cancelAppointment,
    updateAppointmentsEnabled,
    addBlockedAvailability,
    removeBlockedAvailability,
  } = useApp();

  // Active subtab
  const [mainTab, setMainTab] = useState<'incoming' | 'blocked' | 'my_requests'>('incoming');

  // Find updated person from state to keep allow_appointments reactive
  const currentPersonState = state.persons.find((p) => p.id === person.id) || person;
  const isAppointmentsEnabled = currentPersonState.allow_appointments !== false;

  const appointments = getAppointmentsForProfessional(person.id);
  const myRequestedAppointments = getAppointmentsForRequester(person.id);
  const personBlocks = (state.blockedAvailabilities || []).filter(
    (b) => b.person_id === person.id
  );

  const [filterStatus, setFilterStatus] = useState<AppointmentStatus | 'all'>('all');
  const [filterPlaceId, setFilterPlaceId] = useState<string>('all');

  // Modal / Action states for incoming appointments
  const [selectedAppointmentForAction, setSelectedAppointmentForAction] = useState<AppointmentRequest | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'reschedule' | null>(null);

  // Form states for actions
  const [actionMessage, setActionMessage] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00');
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Form states for Blocking Availability
  const [isCreatingBlock, setIsCreatingBlock] = useState(false);
  const [blockType, setBlockType] = useState<BlockedAvailabilityType>('date');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateStr = tomorrow.toISOString().split('T')[0];

  const [blockDate, setBlockDate] = useState(minDateStr);
  const [blockStartDate, setBlockStartDate] = useState(minDateStr);
  const [blockEndDate, setBlockEndDate] = useState(minDateStr);
  const [blockDayOfWeek, setBlockDayOfWeek] = useState<number>(0);
  const [blockMonth, setBlockMonth] = useState<number>(new Date().getMonth() + 1);
  const [blockYear, setBlockYear] = useState<string>(String(new Date().getFullYear()));
  const [blockReason, setBlockReason] = useState('Vacaciones / Receso anual');
  const [blockError, setBlockError] = useState<string | null>(null);

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const approvedCount = appointments.filter((a) => a.status === 'approved').length;
  const rescheduledCount = appointments.filter((a) => a.status === 'rescheduled').length;
  const rejectedCount = appointments.filter((a) => a.status === 'rejected').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    const matchesPlace = filterPlaceId === 'all' || a.place_id === filterPlaceId;
    return matchesStatus && matchesPlace;
  });

  const handleOpenAction = (appt: AppointmentRequest, type: 'approve' | 'reject' | 'reschedule') => {
    setSelectedAppointmentForAction(appt);
    setActionType(type);
    setActionMessage('');
    if (type === 'reschedule') {
      setRescheduleDate(appt.date || minDateStr);
      setRescheduleTime(appt.time || '10:00');
    }
  };

  const handleCloseAction = () => {
    setSelectedAppointmentForAction(null);
    setActionType(null);
    setActionMessage('');
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointmentForAction || !actionType) return;

    if (actionType === 'approve') {
      approveAppointment(selectedAppointmentForAction.id, actionMessage.trim() || undefined);
      setActionSuccessMsg('Turno aprobado correctamente.');
    } else if (actionType === 'reject') {
      rejectAppointment(selectedAppointmentForAction.id, actionMessage.trim() || undefined);
      setActionSuccessMsg('Solicitud de turno rechazada.');
    } else if (actionType === 'reschedule') {
      rescheduleAppointment(
        selectedAppointmentForAction.id,
        rescheduleDate,
        rescheduleTime,
        actionMessage.trim() || undefined
      );
      setActionSuccessMsg('Propuesta de nuevo turno enviada.');
    }

    handleCloseAction();
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  // Block Availability Submission
  const handleCreateBlock = (e: React.FormEvent) => {
    e.preventDefault();
    setBlockError(null);

    const res = addBlockedAvailability({
      person_id: person.id,
      type: blockType,
      date: blockType === 'date' ? blockDate : undefined,
      start_date: blockType === 'date_range' ? blockStartDate : undefined,
      end_date: blockType === 'date_range' ? blockEndDate : undefined,
      day_of_week: blockType === 'day_of_week' ? Number(blockDayOfWeek) : undefined,
      month: blockType === 'month' ? Number(blockMonth) : undefined,
      year: blockType === 'month' && blockYear ? Number(blockYear) : undefined,
      reason: blockReason.trim() || 'No disponible',
    });

    if (res.success) {
      setIsCreatingBlock(false);
      setActionSuccessMsg('Regla de bloqueo de disponibilidad guardada exitosamente.');
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } else {
      setBlockError(res.error || 'No se pudo crear la regla de bloqueo.');
    }
  };

  const handleDeleteBlock = (blockId: string) => {
    removeBlockedAvailability(blockId);
    setActionSuccessMsg('Regla de bloqueo eliminada.');
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const handleCancelUserRequest = (apptId: string) => {
    cancelAppointment(apptId, 'Cancelado por el solicitante desde su panel.');
    setActionSuccessMsg('Solicitud de turno cancelada correctamente.');
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const placesMap = new Map<string, { id: string; name: string }>();
  appointments.forEach((a) => {
    if (!placesMap.has(a.place_id)) {
      placesMap.set(a.place_id, { id: a.place_id, name: a.place_name });
    }
  });
  const places = Array.from(placesMap.values());

  if (!isPremium) {
    return (
      <div className="p-6 rounded-3xl bg-[#131726]/70 border border-[#7C3AED]/30 backdrop-blur-md space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#7C3AED]/20 border border-[#7C3AED]/30 text-[#A78BFA] shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Gestión de Turnos y Disponibilidad</h3>
            <p className="text-xs text-white/50">Turnero online disponible con el plan Premium</p>
          </div>
        </div>
        <p className="text-xs text-white/70 leading-relaxed">
          Con el plan Premium podés recibir solicitudes de turno de pacientes registrados, aprobar o reprogramar
          citas y bloquear días o períodos no disponibles.
        </p>
        {onRequirePremium && (
          <button
            type="button"
            onClick={onRequirePremium}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#7C3AED]/20 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ver Plan Premium
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[#131726]/70 border border-white/10 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Gestión de Turnos y Disponibilidad
            </h3>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                {pendingCount} Pendiente{pendingCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="text-xs text-white/50 mt-0.5">
            Administra solicitudes de pacientes, bloquea días no disponibles y gestiona tus propios turnos.
          </p>
        </div>

        {/* Quick Toggle Turnos Online */}
        <div className="flex items-center gap-3 shrink-0 p-2.5 px-4 rounded-2xl bg-white/[0.04] border border-white/10">
          <div className="text-right">
            <span className="text-xs font-bold text-white block">
              Recepción de Turnos
            </span>
            <span
              className={`text-[11px] font-medium ${
                isAppointmentsEnabled ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {isAppointmentsEnabled ? '🟢 Habilitada' : '⏸️ Pausada'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => updateAppointmentsEnabled(person.id, !isAppointmentsEnabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
              isAppointmentsEnabled ? 'bg-emerald-500' : 'bg-white/20'
            }`}
            title={
              isAppointmentsEnabled
                ? 'Pausar recepción de turnos'
                : 'Habilitar recepción de turnos'
            }
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isAppointmentsEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {!isAppointmentsEnabled && (
        <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <strong className="block font-semibold">La recepción de turnos online está pausada</strong>
              <span className="text-white/70">
                Los pacientes no podrán agendar nuevas citas desde tu perfil público hasta que vuelvas a activar esta opción.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateAppointmentsEnabled(person.id, true)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0 transition-colors cursor-pointer"
          >
            Activar Ahora
          </button>
        </div>
      )}

      {actionSuccessMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Main Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#131726]/60 border border-white/10 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setMainTab('incoming')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            mainTab === 'incoming'
              ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-md'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Solicitudes Recibidas</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              pendingCount > 0
                ? 'bg-amber-400 text-slate-950 animate-pulse'
                : 'bg-white/10 text-white/70'
            }`}
          >
            {appointments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('blocked')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            mainTab === 'blocked'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-md'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <Ban className="w-4 h-4" />
          <span>Bloqueo de Disponibilidad</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/10 text-white/70">
            {personBlocks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('my_requests')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            mainTab === 'my_requests'
              ? 'bg-gradient-to-r from-[#6366F1] to-teal-500 text-white shadow-md'
              : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Mis Turnos Solicitados</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/10 text-white/70">
            {myRequestedAppointments.length}
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: SOLICITUDES RECIBIDAS                              */}
      {/* ========================================================= */}
      {mainTab === 'incoming' && (
        <div className="space-y-4">
          {/* Status Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[#131726]/60 border border-white/10 backdrop-blur-md">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold scrollbar-none">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                  filterStatus === 'all'
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                Todos ({appointments.length})
              </button>
              <button
                onClick={() => setFilterStatus('pending')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  filterStatus === 'pending'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Pendientes ({pendingCount})
              </button>
              <button
                onClick={() => setFilterStatus('approved')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  filterStatus === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-emerald-400/70 hover:text-emerald-300 hover:bg-emerald-500/10'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aprobados ({approvedCount})
              </button>
              <button
                onClick={() => setFilterStatus('rescheduled')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  filterStatus === 'rescheduled'
                    ? 'bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/30'
                    : 'text-[#7C3AED]/80 hover:text-[#A78BFA] hover:bg-[#7C3AED]/10'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reprogramados ({rescheduledCount})
              </button>
              <button
                onClick={() => setFilterStatus('rejected')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  filterStatus === 'rejected'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'text-rose-400/70 hover:text-rose-300 hover:bg-rose-500/10'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                Rechazados ({rejectedCount})
              </button>
              <button
                onClick={() => setFilterStatus('cancelled')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  filterStatus === 'cancelled'
                    ? 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                    : 'text-slate-400/70 hover:text-slate-300 hover:bg-slate-500/10'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                Cancelados ({cancelledCount})
              </button>
            </div>

            {/* Filter by Place if multiple */}
            {places.length > 1 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-white/50 text-[11px]">Sede:</span>
                <select
                  value={filterPlaceId}
                  onChange={(e) => setFilterPlaceId(e.target.value)}
                  className="px-2.5 py-1 rounded-xl bg-white/[0.05] border border-white/10 text-white text-xs focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#131726]">
                    Todas las Sedes
                  </option>
                  {places.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#131726]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Appointments List */}
          {filteredAppointments.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <Calendar className="w-6 h-6 text-[#7C3AED]" />
              </div>
              <h4 className="text-sm font-bold text-white">No hay turnos con este filtro</h4>
              <p className="text-xs text-white/50 max-w-sm mx-auto">
                Los pacientes registrados que hagan click en &quot;Pedir Turno&quot; desde tu perfil público aparecerán aquí en tiempo real.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAppointments.map((appt) => {
                const reqDateObj = new Date(appt.date + 'T12:00:00');
                const dayOfWeek = reqDateObj.getDay();
                const dayName = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek)?.label || 'Día';

                return (
                  <div
                    key={appt.id}
                    className={`p-5 rounded-3xl border transition-all space-y-4 shadow-lg ${
                      appt.status === 'pending'
                        ? 'bg-amber-950/15 border-amber-500/30'
                        : appt.status === 'approved'
                        ? 'bg-emerald-950/15 border-emerald-500/30'
                        : appt.status === 'rescheduled'
                        ? 'bg-[#7C3AED]/10 border-[#7C3AED]/30'
                        : appt.status === 'cancelled'
                        ? 'bg-slate-900/60 border-white/10 opacity-70'
                        : 'bg-[#131726]/60 border-white/10 opacity-75'
                    }`}
                  >
                    {/* Header Row: Requester Info & Status Badge */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#7C3AED] p-0.5 shrink-0">
                          <div className="w-full h-full rounded-[14px] bg-[#131726] flex items-center justify-center font-bold text-xs text-white">
                            {appt.requester_name ? appt.requester_name[0] : 'U'}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">
                              {appt.requester_name}
                            </span>
                            <span className="text-[10px] text-white/50 bg-white/5 px-2 py-0.5 rounded-md font-mono">
                              Usuario Registrado
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-white/60 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-[#6366F1]" />
                              {appt.requester_email}
                            </span>
                            {appt.requester_phone && (
                              <a
                                href={`https://wa.me/${appt.requester_phone.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-emerald-400 hover:underline font-mono"
                              >
                                <Phone className="w-3 h-3" />
                                {appt.requester_phone}
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0">
                        {appt.status === 'pending' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                            <Clock className="w-3.5 h-3.5" />
                            Pendiente de Revisión
                          </span>
                        )}
                        {appt.status === 'approved' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Turno Confirmado
                          </span>
                        )}
                        {appt.status === 'rescheduled' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40">
                            <RefreshCw className="w-3.5 h-3.5" />
                            Cambio Propuesto
                          </span>
                        )}
                        {appt.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            <XCircle className="w-3.5 h-3.5" />
                            Solicitud Rechazada
                          </span>
                        )}
                        {appt.status === 'cancelled' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-500/20 text-slate-300 border border-slate-500/40">
                            <Ban className="w-3.5 h-3.5" />
                            Turno Cancelado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#6366F1]" />
                          Fecha y Hora Solicitada
                        </span>
                        <p className="font-bold text-white capitalize">
                          {dayName}, {appt.date}
                        </p>
                        <p className="font-mono text-[#7C3AED] font-extrabold text-sm">
                          {appt.time} hs
                        </p>
                      </div>

                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-[#7C3AED]" />
                          Lugar de Atención
                        </span>
                        <p className="font-bold text-white truncate">
                          {appt.place_name}
                        </p>
                        <p className="text-[11px] text-white/50">
                          Sede oficial registrada
                        </p>
                      </div>

                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <FileText className="w-3 h-3 text-emerald-400" />
                          Motivo / Consulta
                        </span>
                        <p className="text-white/80 italic line-clamp-2">
                          {appt.notes || 'Consulta general sin observaciones adicionales.'}
                        </p>
                      </div>
                    </div>

                    {/* Professional's response message (if any) */}
                    {appt.response_note && (
                      <div className="p-3 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-xs flex items-start gap-2 text-[#A78BFA]">
                        <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-white text-[11px]">
                            Respuesta o motivo registrado:
                          </span>
                          <span>{appt.response_note}</span>
                        </div>
                      </div>
                    )}

                    {/* Actions Toolbar */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
                      {appt.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenAction(appt, 'reject')}
                            className="px-3.5 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-rose-500/30 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Rechazar
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenAction(appt, 'reschedule')}
                            className="px-3.5 py-1.5 rounded-full bg-[#7C3AED]/15 hover:bg-[#7C3AED]/25 text-[#A78BFA] text-xs font-semibold flex items-center gap-1.5 transition-colors border border-[#7C3AED]/30 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Proponer Cambio de Turno
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenAction(appt, 'approve')}
                            className="px-5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Aprobar Turno
                          </button>
                        </>
                      )}

                      {appt.status === 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenAction(appt, 'reschedule')}
                            className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/70 text-xs font-medium flex items-center gap-1.5 transition-colors border border-white/10 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Reprogramar Turno
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAction(appt, 'reject')}
                            className="px-3 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium flex items-center gap-1.5 transition-colors border border-rose-500/20 cursor-pointer"
                          >
                            Cancelar Turno
                          </button>
                        </>
                      )}

                      {appt.status === 'rescheduled' && (
                        <button
                          type="button"
                          onClick={() => handleOpenAction(appt, 'approve')}
                          className="px-4 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 border border-emerald-500/30 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Confirmar Definitivo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: BLOQUEO DE DISPONIBILIDAD (NUEVA FUNCIONALIDAD)     */}
      {/* ========================================================= */}
      {mainTab === 'blocked' && (
        <div className="space-y-6">
          {/* Informative Guidance Card */}
          <div className="p-5 rounded-3xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-xs space-y-3">
            <div className="flex items-start gap-3">
              <Ban className="w-5 h-5 text-[#A78BFA] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">
                  Control de Bloqueos y Períodos No Disponibles
                </h4>
                <p className="text-white/70 mt-1 leading-relaxed">
                  Configura fechas específicas, rangos de días (ej. vacaciones), días fijos de la semana (ej. domingos) o meses enteros no disponibles. Cuando un paciente intente solicitar turno en estos intervalos, el sistema mostrará la fecha como <strong className="text-rose-300">&quot;No disponible&quot;</strong> junto con tu motivo y bloqueará el envío de la solicitud.
                </p>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#7C3AED]/20 text-center">
              <div className="p-2 rounded-xl bg-white/[0.04]">
                <span className="text-[10px] text-white/50 block">Total Bloqueos</span>
                <span className="font-mono font-bold text-white text-sm">{personBlocks.length}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/[0.04]">
                <span className="text-[10px] text-white/50 block">Fechas Puntuales</span>
                <span className="font-mono font-bold text-[#6366F1] text-sm">
                  {personBlocks.filter((b) => b.type === 'date').length}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white/[0.04]">
                <span className="text-[10px] text-white/50 block">Rangos de Fechas</span>
                <span className="font-mono font-bold text-[#7C3AED] text-sm">
                  {personBlocks.filter((b) => b.type === 'date_range').length}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white/[0.04]">
                <span className="text-[10px] text-white/50 block">Días / Meses</span>
                <span className="font-mono font-bold text-rose-400 text-sm">
                  {personBlocks.filter((b) => b.type === 'day_of_week' || b.type === 'month').length}
                </span>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarX className="w-4 h-4 text-rose-400" />
              Reglas de No Disponibilidad Activas ({personBlocks.length})
            </h4>

            {!isCreatingBlock && (
              <button
                type="button"
                onClick={() => setIsCreatingBlock(true)}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-md shadow-[#7C3AED]/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Bloquear Nueva Fecha / Período</span>
              </button>
            )}
          </div>

          {/* Creation Form Card */}
          {isCreatingBlock && (
            <form
              onSubmit={handleCreateBlock}
              className="p-6 rounded-3xl bg-[#131726] border border-[#7C3AED]/40 shadow-2xl space-y-5 animate-in fade-in"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#7C3AED]/20 flex items-center justify-center text-[#A78BFA]">
                    <Ban className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Configurar Nuevo Bloqueo de Disponibilidad
                    </h4>
                    <p className="text-[11px] text-white/50">
                      Selecciona el alcance del bloqueo (fecha, rango, día de la semana o mes completo).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatingBlock(false)}
                  className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {blockError && (
                <div className="p-3 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{blockError}</span>
                </div>
              )}

              {/* Type Selection Tabs */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-white">
                  1. Tipo de Bloqueo
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setBlockType('date')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      blockType === 'date'
                        ? 'bg-[#6366F1]/15 border-[#6366F1] text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-[#6366F1] mb-1.5" />
                    <span className="text-xs font-bold block">Fecha Puntual</span>
                    <span className="text-[10px] text-white/40 block">Un día específico</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBlockType('date_range')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      blockType === 'date_range'
                        ? 'bg-[#7C3AED]/15 border-[#7C3AED] text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <CalendarRange className="w-4 h-4 text-[#7C3AED] mb-1.5" />
                    <span className="text-xs font-bold block">Rango de Fechas</span>
                    <span className="text-[10px] text-white/40 block">Ej. Vacaciones</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBlockType('day_of_week')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      blockType === 'day_of_week'
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <Clock className="w-4 h-4 text-amber-400 mb-1.5" />
                    <span className="text-xs font-bold block">Día de Semana</span>
                    <span className="text-[10px] text-white/40 block">Recurrente semanal</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBlockType('month')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      blockType === 'month'
                        ? 'bg-rose-500/15 border-rose-500 text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <CalendarOff className="w-4 h-4 text-rose-400 mb-1.5" />
                    <span className="text-xs font-bold block">Mes Completo</span>
                    <span className="text-[10px] text-white/40 block">Receso o licencia</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Inputs according to block type */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-white">
                  2. Parámetros del Bloqueo
                </label>

                {blockType === 'date' && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-white/60 block">Fecha a bloquear:</span>
                    <input
                      type="date"
                      required
                      min={minDateStr}
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="w-full sm:w-72 px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                    />
                  </div>
                )}

                {blockType === 'date_range' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] text-white/60 block">Fecha de Inicio:</span>
                      <input
                        type="date"
                        required
                        min={minDateStr}
                        value={blockStartDate}
                        onChange={(e) => setBlockStartDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] text-white/60 block">Fecha de Fin:</span>
                      <input
                        type="date"
                        required
                        min={blockStartDate || minDateStr}
                        value={blockEndDate}
                        onChange={(e) => setBlockEndDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {blockType === 'day_of_week' && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-white/60 block">
                      Día de la semana que NO tendrás disponibilidad:
                    </span>
                    <select
                      value={blockDayOfWeek}
                      onChange={(e) => setBlockDayOfWeek(Number(e.target.value))}
                      className="w-full sm:w-72 px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                    >
                      {DAYS_OF_WEEK.map((d) => (
                        <option key={d.value} value={d.value} className="bg-[#131726]">
                          Todos los {d.label}s
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {blockType === 'month' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] text-white/60 block">Mes a bloquear:</span>
                      <select
                        value={blockMonth}
                        onChange={(e) => setBlockMonth(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                      >
                        {MONTH_NAMES.map((m) => (
                          <option key={m.value} value={m.value} className="bg-[#131726]">
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] text-white/60 block">
                        Año específico (opcional, deja vacío para todos los años):
                      </span>
                      <input
                        type="number"
                        placeholder="Ej. 2026 (o vacío para siempre)"
                        value={blockYear}
                        onChange={(e) => setBlockYear(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Reason and chips */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white">
                  3. Motivo del Bloqueo (visible para los pacientes)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Receso anual, Congreso de Cirugía, Guardia hospitalaria..."
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED]"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COMMON_BLOCK_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setBlockReason(reason)}
                      className="px-2.5 py-1 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-[10px] text-white/70 transition-colors cursor-pointer"
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsCreatingBlock(false)}
                  className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-gradient-to-r from-rose-500 to-[#F43F5E] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-md shadow-rose-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Confirmar y Guardar Bloqueo</span>
                </button>
              </div>
            </form>
          )}

          {/* List of Blocks */}
          {personBlocks.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <CalendarCheck className="w-6 h-6 text-emerald-400" />
              </div>
              <h4 className="text-sm font-bold text-white">
                No tienes fechas o períodos bloqueados
              </h4>
              <p className="text-xs text-white/50 max-w-md mx-auto">
                Tu agenda está abierta para recibir turnos en todos los días habilitados según tus horarios de atención. Si tienes vacaciones o fechas de congreso, bloquéalas aquí.
              </p>
              <button
                type="button"
                onClick={() => setIsCreatingBlock(true)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Primer Bloqueo</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {personBlocks.map((block) => {
                const dayLabel =
                  block.day_of_week !== undefined
                    ? DAYS_OF_WEEK.find((d) => d.value === block.day_of_week)?.label
                    : null;
                const monthLabel =
                  block.month !== undefined
                    ? MONTH_NAMES.find((m) => m.value === block.month)?.label
                    : null;

                return (
                  <div
                    key={block.id}
                    className="p-5 rounded-3xl bg-[#131726]/70 border border-white/10 space-y-3 backdrop-blur-sm shadow-md hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                          {block.type === 'date' && <Calendar className="w-4 h-4" />}
                          {block.type === 'date_range' && <CalendarRange className="w-4 h-4" />}
                          {block.type === 'day_of_week' && <Clock className="w-4 h-4" />}
                          {block.type === 'month' && <CalendarOff className="w-4 h-4" />}
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-rose-300 block">
                            {block.type === 'date' && 'Fecha Específica'}
                            {block.type === 'date_range' && 'Rango de Fechas'}
                            {block.type === 'day_of_week' && 'Día de la Semana'}
                            {block.type === 'month' && 'Mes Completo'}
                          </span>
                          <h5 className="font-bold text-white text-sm">
                            {block.type === 'date' && block.date}
                            {block.type === 'date_range' && `${block.start_date} al ${block.end_date}`}
                            {block.type === 'day_of_week' && `Todos los ${dayLabel}s`}
                            {block.type === 'month' &&
                              `${monthLabel} ${block.year ? `(${block.year})` : '(Todos los años)'}`}
                          </h5>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteBlock(block.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 transition-colors cursor-pointer"
                        title="Eliminar bloqueo y liberar disponibilidad"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1 text-xs">
                      <span className="text-[10px] text-white/40 block font-semibold">
                        Motivo informado:
                      </span>
                      <p className="text-white/80 font-medium">
                        {block.reason || 'No disponible para atención.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-white/40 pt-1">
                      <span>Estado: Bloqueo activo</span>
                      <span className="text-emerald-400 font-medium">
                        ✓ Protegido contra reservas
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: MIS TURNOS SOLICITADOS (COMO PACIENTE / USUARIO)    */}
      {/* ========================================================= */}
      {mainTab === 'my_requests' && (
        <div className="space-y-4">
          <div className="p-4 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md text-xs text-white/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#6366F1] shrink-0" />
              <span>
                Aquí figuran los turnos que has solicitado con otros profesionales. Puedes consultar el estado en tiempo real o cancelar una solicitud pendiente si deseas cambiar de fecha.
              </span>
            </div>
          </div>

          {myRequestedAppointments.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <Clock className="w-6 h-6 text-[#6366F1]" />
              </div>
              <h4 className="text-sm font-bold text-white">
                No tienes solicitudes de turnos realizadas
              </h4>
              <p className="text-xs text-white/50 max-w-sm mx-auto">
                Cuando pidas un turno con cualquier profesional desde su ficha pública, podrás seguir el estado de confirmación aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myRequestedAppointments.map((appt) => {
                const targetProfessional = state.persons.find(
                  (p) => p.id === appt.professional_person_id
                );
                const reqDateObj = new Date(appt.date + 'T12:00:00');
                const dayOfWeek = reqDateObj.getDay();
                const dayName = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek)?.label || 'Día';

                return (
                  <div
                    key={appt.id}
                    className={`p-5 rounded-3xl border transition-all space-y-4 shadow-lg ${
                      appt.status === 'pending'
                        ? 'bg-amber-950/15 border-amber-500/30'
                        : appt.status === 'approved'
                        ? 'bg-emerald-950/15 border-emerald-500/30'
                        : appt.status === 'rescheduled'
                        ? 'bg-[#7C3AED]/10 border-[#7C3AED]/30'
                        : 'bg-[#131726]/60 border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#7C3AED] p-0.5 shrink-0">
                          {targetProfessional?.avatar_url ? (
                            <img
                              src={targetProfessional.avatar_url}
                              alt=""
                              className="w-full h-full rounded-[14px] object-cover bg-[#131726]"
                            />
                          ) : (
                            <div className="w-full h-full rounded-[14px] bg-[#131726] flex items-center justify-center font-bold text-xs text-white">
                              {targetProfessional ? `${targetProfessional.first_name[0]}${targetProfessional.last_name[0]}` : 'P'}
                            </div>
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">
                            {targetProfessional
                              ? `${targetProfessional.first_name} ${targetProfessional.last_name}`
                              : 'Profesional Registrado'}
                          </h4>
                          <span className="text-[11px] text-white/50 block">
                            {appt.place_name}
                          </span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0">
                        {appt.status === 'pending' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                            <Clock className="w-3.5 h-3.5" />
                            Esperando Respuesta del Profesional
                          </span>
                        )}
                        {appt.status === 'approved' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Turno Confirmado
                          </span>
                        )}
                        {appt.status === 'rescheduled' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40">
                            <RefreshCw className="w-3.5 h-3.5" />
                            Cambio Propuesto por Profesional
                          </span>
                        )}
                        {appt.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            <XCircle className="w-3.5 h-3.5" />
                            Solicitud Rechazada
                          </span>
                        )}
                        {appt.status === 'cancelled' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-500/20 text-slate-300 border border-slate-500/40">
                            <Ban className="w-3.5 h-3.5" />
                            Cancelado por ti
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#6366F1]" />
                          Fecha y Horario
                        </span>
                        <p className="font-bold text-white capitalize">
                          {dayName}, {appt.date}
                        </p>
                        <p className="font-mono text-[#7C3AED] font-extrabold text-sm">
                          {appt.time} hs
                        </p>
                      </div>

                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-[#7C3AED]" />
                          Lugar de Atención
                        </span>
                        <p className="font-bold text-white truncate">{appt.place_name}</p>
                        <p className="text-[11px] text-white/50">Consultorio asignado</p>
                      </div>

                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                        <span className="text-white/40 text-[10px] uppercase font-bold flex items-center gap-1">
                          <FileText className="w-3 h-3 text-emerald-400" />
                          Tu motivo / consulta
                        </span>
                        <p className="text-white/80 italic line-clamp-2">
                          {appt.notes || 'Consulta general.'}
                        </p>
                      </div>
                    </div>

                    {/* Response note from professional */}
                    {appt.response_note && (
                      <div className="p-3.5 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 text-xs flex items-start gap-2.5 text-[#A78BFA]">
                        <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-white text-[11px]">
                            Mensaje del profesional:
                          </span>
                          <span>{appt.response_note}</span>
                        </div>
                      </div>
                    )}

                    {/* Action Toolbar for patient */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                      {appt.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelUserRequest(appt.id)}
                          className="px-4 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 border border-rose-500/40 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancelar Solicitud</span>
                        </button>
                      )}

                      {appt.status === 'rescheduled' && (
                        <button
                          type="button"
                          onClick={() => handleCancelUserRequest(appt.id)}
                          className="px-4 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 border border-rose-500/40 transition-all cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Desestimar Cambio / Cancelar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Action Dialog / Modal for Professional */}
      {selectedAppointmentForAction && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg rounded-[28px] bg-[#131726] border border-white/10 shadow-2xl p-6 sm:p-8 space-y-5">
            <button
              onClick={handleCloseAction}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  actionType === 'approve'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : actionType === 'reject'
                    ? 'bg-rose-500/20 text-rose-400'
                    : 'bg-[#7C3AED]/20 text-[#A78BFA]'
                }`}
              >
                {actionType === 'approve' && <CheckCircle2 className="w-5 h-5" />}
                {actionType === 'reject' && <XCircle className="w-5 h-5" />}
                {actionType === 'reschedule' && <RefreshCw className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {actionType === 'approve' && 'Aprobar Solicitud de Turno'}
                  {actionType === 'reject' && 'Rechazar Solicitud de Turno'}
                  {actionType === 'reschedule' && 'Proponer Reprogramación de Turno'}
                </h3>
                <p className="text-xs text-white/50">
                  Paciente: {selectedAppointmentForAction.requester_name} ({selectedAppointmentForAction.date} - {selectedAppointmentForAction.time} hs)
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmAction} className="space-y-4">
              {/* Fields for Reschedule */}
              {actionType === 'reschedule' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                  <div>
                    <label className="text-[11px] font-semibold text-white/80 block mb-1">
                      Nueva Fecha Propuesta *
                    </label>
                    <input
                      type="date"
                      required
                      min={minDateStr}
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-white/80 block mb-1">
                      Nuevo Horario Propuesto *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. 16:30"
                      value={rescheduleTime}
                      onChange={(e) => setRescheduleTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                </div>
              )}

              {/* Message textarea */}
              <div>
                <label className="text-[11px] font-semibold text-white/80 block mb-1">
                  {actionType === 'approve'
                    ? 'Mensaje o instrucciones para el paciente (opcional):'
                    : actionType === 'reject'
                    ? 'Motivo del rechazo / Mensaje explicativo:'
                    : 'Motivo de la propuesta de cambio:'}
                </label>
                <textarea
                  rows={3}
                  placeholder={
                    actionType === 'approve'
                      ? 'Ej. Turno confirmado. Por favor concurrir con estudios previos y presentarse en mesa de entrada.'
                      : actionType === 'reject'
                      ? 'Ej. Consultorio sin cupos para la fecha solicitada o cerrado por guardia médica.'
                      : 'Ej. Hola Lucas, el martes no estaré en consultorio por cirugía programada. Te propongo el jueves a las 16:30 hs.'
                  }
                  value={actionMessage}
                  onChange={(e) => setActionMessage(e.target.value)}
                  className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED] resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleCloseAction}
                  className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={`px-5 py-2 rounded-full text-white text-xs font-bold tracking-wide transition-all shadow-md cursor-pointer ${
                    actionType === 'approve'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 shadow-emerald-500/20'
                      : actionType === 'reject'
                      ? 'bg-gradient-to-r from-rose-500 to-red-600 hover:opacity-95 shadow-rose-500/20'
                      : 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 shadow-[#7C3AED]/20'
                  }`}
                >
                  {actionType === 'approve' && 'Confirmar Aprobación'}
                  {actionType === 'reject' && 'Confirmar Rechazo'}
                  {actionType === 'reschedule' && 'Enviar Propuesta de Cambio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
