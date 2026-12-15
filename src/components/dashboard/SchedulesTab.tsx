import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DAYS_OF_WEEK } from '../../lib/constants';
import { Role, Place, RefProfession } from '../../types';
import { Plus, AlertTriangle } from 'lucide-react';

export interface SchedulesTabProps {
  activeRoles: (Role & { place: Place; profession: RefProfession })[];
}

export const SchedulesTab: React.FC<SchedulesTabProps> = ({ activeRoles }) => {
  const { state, addWorkSchedule, deleteWorkSchedule } = useApp();

  // Add Schedule Form
  const [schedRoleId, setSchedRoleId] = useState(activeRoles[0]?.id || '');
  const [schedDay, setSchedDay] = useState(1);
  const [schedStart, setSchedStart] = useState('09:00');
  const [schedEnd, setSchedEnd] = useState('13:00');
  const [schedError, setSchedError] = useState<string | null>(null);

  // Handle Add Schedule
  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setSchedError(null);

    const res = addWorkSchedule({
      role_id: schedRoleId || activeRoles[0]?.id,
      day_of_week: schedDay,
      start_time: schedStart,
      end_time: schedEnd,
    });

    if (!res.success) {
      setSchedError(res.error || 'Error al agregar horario.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">Horarios de Atención Semanal</h3>
          <p className="text-xs text-white/50">
            Define las franjas horarias en las que atiendes en cada establecimiento.
          </p>
        </div>

        {activeRoles.length > 1 && (
          <select
            value={schedRoleId}
            onChange={(e) => setSchedRoleId(e.target.value)}
            className="px-4 py-2 rounded-full bg-[#131726] border border-white/10 text-white text-xs font-medium focus:border-white/20 focus:outline-none"
          >
            {activeRoles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.place.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {schedError && (
        <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{schedError}</span>
        </div>
      )}

      {/* Add schedule form inline */}
      <form
        onSubmit={handleAddSchedule}
        className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md flex flex-wrap items-center gap-3 text-xs"
      >
        <div className="flex-1 min-w-[140px]">
          <label className="text-white/60 block mb-1 font-medium">Día</label>
          <select
            value={schedDay}
            onChange={(e) => setSchedDay(Number(e.target.value))}
            className="w-full px-3.5 py-2 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:outline-none"
          >
            {DAYS_OF_WEEK.map((d) => (
              <option key={d.value} value={d.value} className="bg-[#131726]">
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-28">
          <label className="text-white/60 block mb-1 font-medium">Desde</label>
          <input
            type="time"
            value={schedStart}
            onChange={(e) => setSchedStart(e.target.value)}
            className="w-full px-3.5 py-2 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono focus:outline-none"
          />
        </div>

        <div className="w-28">
          <label className="text-white/60 block mb-1 font-medium">Hasta</label>
          <input
            type="time"
            value={schedEnd}
            onChange={(e) => setSchedEnd(e.target.value)}
            className="w-full px-3.5 py-2 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="mt-5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-1 shadow-md transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar Franja
        </button>
      </form>

      {/* 7 Days Grid Display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3 pt-2">
        {DAYS_OF_WEEK.map((day) => {
          const daySchedules = state.workSchedules.filter(
            (ws) =>
              activeRoles.some((r) => r.id === ws.role_id) &&
              ws.day_of_week === day.value &&
              (!schedRoleId || ws.role_id === schedRoleId)
          );

          return (
            <div
              key={day.value}
              className="p-3.5 rounded-2xl bg-[#131726]/50 border border-white/10 backdrop-blur-md flex flex-col justify-between min-h-[140px]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
                <span className="font-bold text-white">{day.label}</span>
                <span className="text-[10px] text-white/40 font-mono">{day.short}</span>
              </div>

              <div className="space-y-1.5 py-2 flex-1">
                {daySchedules.length === 0 ? (
                  <span className="text-[11px] text-white/30 italic">Sin atención</span>
                ) : (
                  daySchedules.map((ws) => (
                    <div
                      key={ws.id}
                      className="p-1.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-mono text-[#7C3AED] font-medium">
                        {ws.start_time}-{ws.end_time}
                      </span>
                      <button
                        onClick={() => deleteWorkSchedule(ws.id)}
                        className="text-white/40 hover:text-rose-400 p-0.5 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
