import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { GoogleIcon } from '../places/GooglePlaceWidget';
import { Person, Place, RefProfession, Role } from '../../types';
import {
  Plus,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Edit2,
  ExternalLink,
  Star,
  QrCode,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';

export interface PlacesTabProps {
  currentPerson: Person;
  ownedPlaces: Place[];
  allRoles: (Role & { place: Place; profession: RefProfession })[];
  onSelectPlaceForEdit: (place: Place) => void;
  onSelectPlaceForGoogleSync: (place: Place) => void;
  onSelectRoleForQR: (role: Role & { place: Place; profession: RefProfession }) => void;
  onOpenSchedulesTab: () => void;
  onNavigate: (view: string, param?: string) => void;
}

export const PlacesTab: React.FC<PlacesTabProps> = ({
  currentPerson,
  ownedPlaces,
  allRoles,
  onSelectPlaceForEdit,
  onSelectPlaceForGoogleSync,
  onSelectRoleForQR,
  onOpenSchedulesTab,
  onNavigate,
}) => {
  const { state, createPlaceAndRole, deactivateRole, isPlaceOwner, canManagePlaceGoogleSync } = useApp();

  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [rolePlaceName, setRolePlaceName] = useState('');
  const [rolePlaceType, setRolePlaceType] = useState('Consultorio Privado');
  const [roleCityId, setRoleCityId] = useState(state.cities[0]?.id || 'city_pos');
  const [roleStreet, setRoleStreet] = useState('');
  const [rolePhone, setRolePhone] = useState('');
  const [roleProfessionId, setRoleProfessionId] = useState(currentPerson.declared_professions[0] || 'prof_cardio');
  const [roleChargeType, setRoleChargeType] = useState<Role['charge_type']>('owner');
  const [roleCustomTitle, setRoleCustomTitle] = useState('');
  const [roleSlotMinutes] = useState(30);
  const [rolePaymentMethods] = useState<any[]>([{ type: 'efectivo' }, { type: 'transferencia' }]);
  const [roleCoverages] = useState<string[]>(['Particular con reintegro']);

  const handleAddRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPlaceAndRole({
      place_name: rolePlaceName,
      place_type: rolePlaceType,
      city_id: roleCityId,
      street: roleStreet,
      phone: rolePhone,
      profession_id: roleProfessionId,
      charge_type: roleChargeType,
      custom_title: roleCustomTitle,
      slot_duration_minutes: roleSlotMinutes,
      timezone: 'America/Argentina/Buenos_Aires',
      payment_methods: rolePaymentMethods,
      health_coverages: roleCoverages,
      specialties: [],
    });
    setIsAddRoleOpen(false);
    setRolePlaceName('');
    setRoleStreet('');
    setRolePhone('');
    setRoleProfessionId(currentPerson.declared_professions[0] || 'prof_cardio');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white">Mis Lugares de Atención</h3>
          <p className="text-xs text-white/50">
            Administra tus consultorios, clínicas o despachos donde prestas servicios.
          </p>
        </div>

        <button
          onClick={() => setIsAddRoleOpen(true)}
          className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar Lugar / Posición
        </button>
      </div>

      {/* SECTION: PLACES OWNED / CLAIMED BY USER */}
      {ownedPlaces.length > 0 && (
        <div className="p-6 rounded-3xl bg-[#131726]/90 border border-amber-500/20 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  Establecimientos bajo tu Titularidad
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {ownedPlaces.length} {ownedPlaces.length === 1 ? 'Lugar' : 'Lugares'}
                  </span>
                </h4>
                <p className="text-xs text-white/50">
                  Como propietario verificado, puedes editar los datos oficiales, biografía institucional y gestionar la vinculación con Google Places.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {ownedPlaces.map((pl) => {
              const city = state.cities.find((c) => c.id === pl.city_id);
              return (
                <div
                  key={pl.id}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="text-sm font-bold text-white">{pl.name}</h5>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-blue-400" />
                          Titular Verificado
                        </span>
                        <span className="text-xs text-[#7C3AED] font-medium">{pl.type}</span>
                      </div>
                      <p className="text-xs text-white/50 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-white/40 shrink-0" />
                        {pl.street}, {city?.name || 'Misiones'}
                        {pl.phone && <span className="ml-2 font-mono text-white/60">• Tel: {pl.phone}</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        onClick={() => onSelectPlaceForEdit(pl)}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/10 transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-[#A78BFA]" />
                        <span>Editar Información y Bio</span>
                      </button>

                      <button
                        onClick={() => onSelectPlaceForGoogleSync(pl)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                          pl.google_place
                            ? 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border-blue-500/30'
                            : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                        }`}
                      >
                        <GoogleIcon className="w-3.5 h-3.5" />
                        <span>{pl.google_place ? 'Google Maps' : 'Vincular Google Places'}</span>
                      </button>

                      <button
                        onClick={() => onNavigate('place', pl.slug)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        title="Ver perfil público"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {pl.description ? (
                    <div className="p-3 rounded-xl bg-black/20 border border-white/5 text-xs text-white/80 leading-relaxed">
                      <span className="text-[10px] text-white/40 uppercase font-semibold block mb-1">
                        Presentación / Bio:
                      </span>
                      <p className="whitespace-pre-line">{pl.description}</p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-500/5 border border-dashed border-amber-500/20 flex items-center justify-between gap-2 text-xs">
                      <span className="text-amber-300/80">
                        Aún no has agregado una descripción o biografía institucional para este lugar.
                      </span>
                      <button
                        onClick={() => onSelectPlaceForEdit(pl)}
                        className="text-xs text-amber-400 hover:underline font-semibold cursor-pointer shrink-0"
                      >
                        + Agregar Bio
                      </button>
                    </div>
                  )}

                  {pl.google_place && pl.google_place.sync_enabled ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="px-2.5 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-white text-[11px] font-semibold flex items-center gap-1.5">
                        <GoogleIcon className="w-3.5 h-3.5" />
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {pl.google_place.rating > 0 ? pl.google_place.rating.toFixed(1) : 'S/D'}{' '}
                        ({pl.google_place.user_rating_count} opiniones sincronizadas)
                      </span>
                      {pl.google_place.regular_opening_hours?.open_now !== undefined && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            pl.google_place.regular_opening_hours.open_now
                              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                              : 'text-rose-400 bg-rose-500/10 border-rose-500/20'
                          }`}
                        >
                          {pl.google_place.regular_opening_hours.open_now ? 'Abierto' : 'Cerrado'}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="pt-1">
                      <span className="text-[11px] text-white/40 flex items-center gap-1.5">
                        <GoogleIcon className="w-3 h-3 opacity-60" />
                        Sin sincronizar con Google Places. Haz clic en "Vincular Google Places" para importar opiniones y estado de atención.
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Places List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pt-2">
          <h4 className="text-sm font-bold text-white/80">Posiciones de Atención y Consultorios Activos</h4>
        </div>
        {allRoles.map((role) => {
          const city = state.cities.find((c) => c.id === role.place.city_id);
          const scheds = state.workSchedules.filter((ws) => ws.role_id === role.id);

          return (
            <div
              key={role.id}
              className={`p-5 rounded-3xl border backdrop-blur-md transition-all ${
                role.is_active
                  ? 'bg-[#131726]/60 border-white/10 shadow-lg'
                  : 'bg-white/[0.02] border-white/5 opacity-60'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{role.place.name}</h4>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        role.is_active
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/10 text-white/50'
                      }`}
                    >
                      {role.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                  <p className="text-xs text-[#7C3AED] font-medium mt-0.5">
                    {role.custom_title || role.profession.name_es} •{' '}
                    <span className="capitalize text-white/50">{role.charge_type}</span>
                  </p>
                  <p className="text-xs text-white/50 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-white/40" />
                    {role.place.street}, {city?.name || 'Misiones'}
                  </p>

                  {role.place.google_place && role.place.google_place.sync_enabled ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-white text-[11px] font-semibold flex items-center gap-1.5">
                        <GoogleIcon className="w-3.5 h-3.5" />
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {role.place.google_place.rating > 0 ? role.place.google_place.rating.toFixed(1) : 'S/D'}{' '}
                        ({role.place.google_place.user_rating_count} reseñas Google)
                      </span>
                      {role.place.google_place.regular_opening_hours?.open_now !== undefined && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            role.place.google_place.regular_opening_hours.open_now
                              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                              : 'text-rose-400 bg-rose-500/10 border-rose-500/20'
                          }`}
                        >
                          {role.place.google_place.regular_opening_hours.open_now ? 'Abierto' : 'Cerrado'}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2">
                      <span className="text-[11px] text-white/40 flex items-center gap-1">
                        <GoogleIcon className="w-3 h-3 opacity-60" />
                        Sin vincular con Google Places
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {isPlaceOwner(role.place, currentPerson.id) && (
                    <button
                      onClick={() => onSelectPlaceForEdit(role.place)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border border-white/10 bg-white/10 hover:bg-white/15 text-white transition-all cursor-pointer"
                      title="Editar información institucional y biografía"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-[#A78BFA]" />
                      <span>Editar Lugar</span>
                    </button>
                  )}

                  {canManagePlaceGoogleSync(role.place) && (
                    <button
                      onClick={() => onSelectPlaceForGoogleSync(role.place)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border transition-all cursor-pointer ${
                        role.place.google_place
                          ? 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border-blue-500/30'
                          : 'bg-white/10 hover:bg-white/15 text-white border-white/10'
                      }`}
                      title="Vincular o sincronizar opiniones de Google Places (Super Administrador o Propietario)"
                    >
                      <GoogleIcon className="w-3.5 h-3.5" />
                      <span>{role.place.google_place ? 'Google Maps' : 'Vincular Google'}</span>
                    </button>
                  )}

                  <button
                    onClick={() => onSelectRoleForQR(role)}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5 border border-white/10 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#7C3AED]" />
                    QR Consultorio
                  </button>

                  <button
                    onClick={onOpenSchedulesTab}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5 border border-white/10 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-white/60" />
                    {scheds.length} Horarios
                  </button>

                  <button
                    onClick={() => deactivateRole(role.id)}
                    className={`p-2 rounded-full text-xs transition-colors cursor-pointer ${
                      role.is_active
                        ? 'text-amber-400 hover:bg-amber-950/30'
                        : 'text-emerald-400 hover:bg-emerald-950/30'
                    }`}
                    title={role.is_active ? 'Desactivar posición' : 'Reactivar posición'}
                  >
                    {role.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Place Dialog Modal */}
      {isAddRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-xl p-6 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl text-white space-y-4 max-h-[90vh] overflow-y-auto backdrop-blur-xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white">Agregar Nuevo Lugar de Atención</h3>
              <button
                onClick={() => setIsAddRoleOpen(false)}
                className="text-white/40 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddRoleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-white/80 block mb-1">
                  Nombre del Establecimiento / Consultorio *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Clínica Privada San Martín"
                  value={rolePlaceName}
                  onChange={(e) => setRolePlaceName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-white/80 block mb-1">Tipo de Lugar</label>
                  <select
                    value={rolePlaceType}
                    onChange={(e) => setRolePlaceType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white focus:border-white/20 focus:outline-none"
                  >
                    <option value="Consultorio Privado">Consultorio Privado</option>
                    <option value="Clínica / Sanatorio">Clínica / Sanatorio</option>
                    <option value="Estudio Jurídico">Estudio Jurídico</option>
                    <option value="Estudio de Arquitectura">Estudio de Arquitectura</option>
                    <option value="Taller de Servicio">Taller de Servicio</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-white/80 block mb-1">Ciudad *</label>
                  <select
                    value={roleCityId}
                    onChange={(e) => setRoleCityId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white focus:border-white/20 focus:outline-none"
                  >
                    {state.cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-white/80 block mb-1">
                  Dirección y Calle *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Av. San Martín 1540, Piso 2"
                  value={roleStreet}
                  onChange={(e) => setRoleStreet(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-white/80 block mb-1">Tipo de Cargo</label>
                  <select
                    value={roleChargeType}
                    onChange={(e) => setRoleChargeType(e.target.value as Role['charge_type'])}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white focus:border-white/20 focus:outline-none"
                  >
                    <option value="owner">Titular / Dueño</option>
                    <option value="contractor">Prestador Externo</option>
                    <option value="employee">Empleado / En relación</option>
                    <option value="volunteer">Colaborador</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-white/80 block mb-1">
                    Título Personalizado (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Jefe de Servicio"
                    value={roleCustomTitle}
                    onChange={(e) => setRoleCustomTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddRoleOpen(false)}
                  className="px-4 py-2 rounded-full bg-white/10 text-white/70 hover:text-white text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold cursor-pointer"
                >
                  Guardar Posición
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
