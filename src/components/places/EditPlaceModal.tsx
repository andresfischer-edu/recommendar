import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Place } from '../../types';
import { GoogleIcon } from './GooglePlaceWidget';
import {
  Building2,
  X,
  MapPin,
  Phone,
  Globe,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Star,
  ShieldCheck,
  Clock,
} from 'lucide-react';

interface EditPlaceModalProps {
  place: Place;
  isOpen: boolean;
  onClose: () => void;
  onOpenGoogleSync?: () => void;
}

export const EditPlaceModal: React.FC<EditPlaceModalProps> = ({
  place,
  isOpen,
  onClose,
  onOpenGoogleSync,
}) => {
  const { state, updatePlace, submitPlaceVerification } = useApp();

  const [name, setName] = useState(place.name || '');
  const [type, setType] = useState(place.type || 'Consultorio Privado');
  const [description, setDescription] = useState(place.description || '');
  const [street, setStreet] = useState(place.street || '');
  const [cityId, setCityId] = useState(place.city_id || state.cities[0]?.id || '');
  const [phone, setPhone] = useState(place.phone || '');
  const [website, setWebsite] = useState(place.website || '');
  const [healthCoverages, setHealthCoverages] = useState<string[]>(place.health_coverages || []);
  const [newCoverage, setNewCoverage] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifMessage, setVerifMessage] = useState<string | null>(null);
  const [verifError, setVerifError] = useState<string | null>(null);

  const verifsOfPlace = state.placeVerifications.filter((v) => v.place_id === place.id);
  const pendingVerif = verifsOfPlace.find((v) => v.status === 'pending');
  const approvedVerif = verifsOfPlace.find((v) => v.status === 'approved');
  const verifScore = approvedVerif ? approvedVerif.score_awarded : 0;

  const handleRequestVerification = () => {
    setVerifMessage(null);
    setVerifError(null);
    const res = submitPlaceVerification(place.id);
    if (res.success) {
      setVerifMessage('Solicitud enviada. Nuestro equipo de administración la evaluará y sumará los puntos de verificación.');
    } else {
      setVerifError(res.error || 'No se pudo solicitar la verificación.');
    }
  };

  // Keep state in sync with place if it changes
  useEffect(() => {
    setName(place.name || '');
    setType(place.type || 'Consultorio Privado');
    setDescription(place.description || '');
    setStreet(place.street || '');
    setCityId(place.city_id || state.cities[0]?.id || '');
    setPhone(place.phone || '');
    setWebsite(place.website || '');
    setHealthCoverages(place.health_coverages || []);
    setErrorMessage(null);
    setSuccessMessage(false);
  }, [place]);

  if (!isOpen) return null;

  const handleAddCoverage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCoverage.trim();
    if (!trimmed) return;
    if (!healthCoverages.includes(trimmed)) {
      setHealthCoverages([...healthCoverages, trimmed]);
    }
    setNewCoverage('');
  };

  const handleRemoveCoverage = (covToRemove: string) => {
    setHealthCoverages(healthCoverages.filter((c) => c !== covToRemove));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('El nombre del establecimiento es obligatorio.');
      return;
    }
    if (!street.trim()) {
      setErrorMessage('La dirección es obligatoria.');
      return;
    }

    setIsSaving(true);

    const res = updatePlace(place.id, {
      name: name.trim(),
      type: type.trim(),
      description: description.trim(),
      street: street.trim(),
      city_id: cityId,
      phone: phone.trim(),
      website: website.trim(),
      health_coverages: healthCoverages,
    });

    setIsSaving(false);

    if (res.success) {
      setSuccessMessage(true);
      setTimeout(() => {
        setSuccessMessage(false);
        onClose();
      }, 1200);
    } else {
      setErrorMessage(res.error || 'Servicio no disponible');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-2xl p-6 sm:p-7 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl text-white space-y-5 max-h-[92vh] overflow-y-auto backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-[#7C3AED]/20 to-[#7C3AED]/10 border border-[#7C3AED]/30 text-[#A78BFA]">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Editar Información del Establecimiento
              </h3>
              <p className="text-xs text-white/50">{place.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Places Integration Banner / Action */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <GoogleIcon className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">Google Places y Google Maps</span>
                {place.google_place?.sync_enabled && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Vinculado
                  </span>
                )}
              </div>
              <p className="text-white/60 text-[11px] mt-0.5">
                {place.google_place?.sync_enabled
                  ? `Sincronizado (${place.google_place.rating.toFixed(1)} ★ con ${place.google_place.user_rating_count} opiniones).`
                  : 'Vincula este centro para mostrar opiniones, estrellas y ficha oficial de Google Maps.'}
              </p>
            </div>
          </div>

          {onOpenGoogleSync && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGoogleSync();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 border border-white/10"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{place.google_place ? 'Gestionar Google Places' : 'Vincular Google Places'}</span>
            </button>
          )}
        </div>

        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>¡Información del establecimiento guardada con éxito!</span>
          </div>
        )}

        {/* Edit Form */}
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Basic Identification */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-semibold text-white/80 block">
                Nombre Institucional / Comercial *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Clínica San Lucas"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-white/80 block">Tipo de Establecimiento</label>
              <input
                type="text"
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="Ej: Centro Médico, Clínica, Sanatorio"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          {/* Description / Bio */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-white/80 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#7C3AED]" />
                Descripción y Biografía del Establecimiento
              </label>
              <span className="text-[11px] text-white/40">{description.length} caracteres</span>
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Presenta tu centro médico, clínica o consultorio: especialidades de atención, equipamiento, historia, valores institucionales o mensaje para los pacientes..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30 resize-none leading-relaxed"
            />
          </div>

          {/* Location & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-white/80 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-white/40" />
                Dirección (Calle y Número) *
              </label>
              <input
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Ej: Av. Corrientes 1845, Piso 4"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-white/80 block">Ciudad</label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white focus:border-white/20 focus:outline-none"
              >
                {state.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-white/80 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-white/40" />
                Teléfono de Atención / Turnos
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej: +54 376 443-8822"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-white/80 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-white/40" />
                Sitio Web Institucional
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Ej: https://sanlucas-salud.ar"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          {/* Health Coverages Tags */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <label className="font-semibold text-white/80 block">
              Obras Sociales y Prepagas Aceptadas
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCoverage}
                onChange={(e) => setNewCoverage(e.target.value)}
                placeholder="Ej: OSDE, Swiss Medical, Galeno, IPS..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCoverage(e);
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddCoverage}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </button>
            </div>

            {healthCoverages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {healthCoverages.map((cov, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-xl bg-white/[0.04] text-[#A78BFA] border border-white/10 text-xs flex items-center gap-1.5"
                  >
                    <span>{cov}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCoverage(cov)}
                      className="text-white/40 hover:text-rose-400 cursor-pointer"
                      title="Quitar obra social"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Establishment Verification */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="text-xs">
                  <div className="font-bold text-white">Verificación del Establecimiento</div>
                  <p className="text-white/50 text-[11px] mt-0.5">
                    {pendingVerif
                      ? 'En revisión por administración. Aún no suma puntos.'
                      : approvedVerif
                        ? `Verificado. ${verifScore} pts. sumados al puntaje del establecimiento.`
                        : 'Suma verificaciones para aumentar la confiabilidad del establecimiento.'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-lg font-bold text-emerald-400">
                  {place.verification_score}
                  <span className="text-white/40 text-xs font-mono"> / 100 pts</span>
                </div>
                {pendingVerif && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px] font-semibold mt-1">
                    <Clock className="w-3 h-3" /> En revisión
                  </span>
                )}
                {!pendingVerif && !approvedVerif && (
                  <button
                    type="button"
                    onClick={handleRequestVerification}
                    className="mt-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Solicitar verificación
                  </button>
                )}
                {approvedVerif && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-semibold mt-1">
                    <CheckCircle2 className="w-3 h-3" /> Establecimiento verificado
                  </span>
                )}
              </div>
            </div>

            {verifMessage && (
              <div className="mt-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{verifMessage}</span>
              </div>
            )}
            {verifError && (
              <div className="mt-3 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{verifError}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all shadow-md shadow-[#7C3AED]/20"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Información'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
