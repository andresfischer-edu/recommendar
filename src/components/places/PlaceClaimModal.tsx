import React, { useState } from 'react';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
  Lock,
  FileText,
  UserCheck,
  Sparkles,
  Phone,
  Mail,
  LogIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Place } from '../../types';

interface PlaceClaimModalProps {
  place: Place;
  isOpen: boolean;
  onClose: () => void;
  onOpenGoogleSync?: () => void;
  onNavigate?: (view: string, param?: string) => void;
}

export const PlaceClaimModal: React.FC<PlaceClaimModalProps> = ({
  place,
  isOpen,
  onClose,
  onOpenGoogleSync,
  onNavigate,
}) => {
  const { state, claimPlace } = useApp();

  const currentPerson = state.persons.find((p) => p.id === state.currentUser.person_id);
  const isLoggedIn = Boolean(state.currentUser.person_id && state.currentUser.role !== 'guest');

  const isAlreadyClaimed = Boolean(
    place.claim_status === 'claimed' ||
    place.claimed_by_person_id ||
    place.claimed_at ||
    place.owner_person_id ||
    state.roles.some((r) => r.place_id === place.id && r.charge_type === 'owner' && r.is_active && r.person_id !== state.currentUser.person_id)
  );

  const [claimantName, setClaimantName] = useState(
    currentPerson ? `${currentPerson.first_name} ${currentPerson.last_name}`.trim() : state.currentUser.name || ''
  );
  const [claimantEmail, setClaimantEmail] = useState(
    currentPerson?.email || state.currentUser.email || ''
  );
  const [claimantPhone, setClaimantPhone] = useState(
    currentPerson?.phone || place.phone || ''
  );
  const [claimantDniCuit, setClaimantDniCuit] = useState(currentPerson?.national_id || '');
  const [claimantRoleTitle, setClaimantRoleTitle] = useState('Propietario / Titular');
  const [documentProofType, setDocumentProofType] = useState('declaracion_jurada');
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (isAlreadyClaimed) {
      setErrorMessage('Este establecimiento ya ha sido reclamado. No se puede volver a reclamar.');
      return;
    }

    if (!claimantName.trim()) {
      setErrorMessage('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!claimantEmail.trim() || !claimantEmail.includes('@')) {
      setErrorMessage('Por favor ingresa un correo electrónico de contacto válido.');
      return;
    }
    if (!claimantPhone.trim()) {
      setErrorMessage('Por favor ingresa un teléfono de contacto.');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('Debes aceptar la declaración jurada de veracidad para continuar.');
      return;
    }

    setIsSubmitting(true);

    const res = claimPlace(place.id, {
      claimant_name: claimantName,
      claimant_email: claimantEmail,
      claimant_phone: claimantPhone,
      claimant_dni_cuit: claimantDniCuit,
      claimant_role_title: claimantRoleTitle,
      document_proof_type: documentProofType,
      notes,
    });

    setIsSubmitting(false);

    if (res.success) {
      setIsSuccess(true);
    } else {
      setErrorMessage(res.error || 'Servicio no disponible');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-xl p-6 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl text-white space-y-5 max-h-[92vh] overflow-y-auto backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-amber-400/10 border border-amber-500/30 text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Reclamar Establecimiento
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider flex items-center gap-1">
                  Titularidad Oficial
                </span>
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

        {/* State 0: Place Already Claimed */}
        {isAlreadyClaimed && (
          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto text-blue-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Establecimiento Ya Reclamado</h4>
              <p className="text-xs text-white/60 max-w-sm mx-auto leading-relaxed">
                Este establecimiento ya ha sido reclamado y verificado por su titular oficial. Un lugar reclamado no se puede volver a reclamar.
              </p>
            </div>
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Entendido / Cerrar
              </button>
            </div>
          </div>
        )}

        {/* State 1: User Not Logged In */}
        {!isAlreadyClaimed && !isLoggedIn && (
          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Inicio de Sesión o Registro Requerido</h4>
              <p className="text-xs text-white/60 max-w-sm mx-auto leading-relaxed">
                Para reclamar la titularidad de este lugar y administrarlo como propietario en tu sección de <b>Mis Lugares</b>, debes iniciar sesión con tu cuenta o registrarte.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onNavigate) {
                    onNavigate('login', place.slug);
                  }
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#6366F1]/20 transition-all"
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sesión / Registrarme
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* State 2: Claim Success Screen */}
        {isLoggedIn && isSuccess && (
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-4">
            <div className="w-14 h-14 rounded-3xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">¡Establecimiento Reclamado con Éxito!</h4>
              <p className="text-xs text-white/70 max-w-md mx-auto leading-relaxed">
                El lugar <span className="text-emerald-300 font-semibold">{place.name}</span> se ha agregado a tu listado de <b>Mis Lugares</b> y ahora figuras como su <b>Propietario oficial</b>.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-left text-xs space-y-2 max-w-md mx-auto">
              <div className="flex items-center justify-between text-white/60 text-[11px]">
                <span>Titular oficial:</span>
                <span className="text-white font-semibold">{claimantName}</span>
              </div>
              <div className="flex items-center justify-between text-white/60 text-[11px]">
                <span>Cargo:</span>
                <span className="text-white font-semibold">{claimantRoleTitle}</span>
              </div>
              <div className="flex items-center justify-between text-white/60 text-[11px]">
                <span>Estado:</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Propietario Verificado en Mis Lugares
                </span>
              </div>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onNavigate) {
                    onNavigate('dashboard', 'places');
                  }
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 transition-all"
              >
                <Building2 className="w-4 h-4" />
                Ir a Mis Lugares
              </button>
              {onOpenGoogleSync && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGoogleSync();
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#6366F1]/20 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  Vincular con Google Places
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Ver Establecimiento Actualizado
              </button>
            </div>
          </div>
        )}

        {/* State 3: User Logged In - Claim Form */}
        {!isAlreadyClaimed && isLoggedIn && !isSuccess && (
          <form onSubmit={handleSubmitClaim} className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-white/80 space-y-1">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Reclamo de Titularidad Institucional
              </div>
              <p className="text-white/60 text-[11px] leading-relaxed">
                Al confirmar el reclamo, este establecimiento se agregará a tu sección <b>Mis Lugares</b> como <b>Propietario</b>. El botón de reclamo desaparecerá para otros usuarios y podrás gestionar el perfil institucional.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="text-xs font-semibold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                Datos del Titular / Solicitante
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-white/70 block">
                    Nombre y Apellido *
                  </label>
                  <input
                    type="text"
                    value={claimantName}
                    onChange={(e) => setClaimantName(e.target.value)}
                    required
                    placeholder="Ej. Dr. Martín Gomez"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-white/70 block">
                    Cargo o Rol Institucional *
                  </label>
                  <select
                    value={claimantRoleTitle}
                    onChange={(e) => setClaimantRoleTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#191D2D] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Propietario / Titular">Propietario / Titular</option>
                    <option value="Director Médico">Director Médico</option>
                    <option value="Administrador General">Administrador General</option>
                    <option value="Socio Fundador">Socio Fundador</option>
                    <option value="Representante Legal">Representante Legal</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-white/70 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-white/40" /> Email de Contacto *
                  </label>
                  <input
                    type="email"
                    value={claimantEmail}
                    onChange={(e) => setClaimantEmail(e.target.value)}
                    required
                    placeholder="contacto@institucion.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-white/70 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-white/40" /> Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    value={claimantPhone}
                    onChange={(e) => setClaimantPhone(e.target.value)}
                    required
                    placeholder="+54 11 1234-5678"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-medium text-white/70 block">
                    DNI o CUIT del Titular / Razón Social
                  </label>
                  <input
                    type="text"
                    value={claimantDniCuit}
                    onChange={(e) => setClaimantDniCuit(e.target.value)}
                    placeholder="Ej. 20-30405060-7 o DNI del titular"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none placeholder:text-white/30"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                Respaldo de Titularidad
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-medium text-white/70 block">
                  Método de validación institucional
                </label>
                <select
                  value={documentProofType}
                  onChange={(e) => setDocumentProofType(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#191D2D] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
                >
                  <option value="declaracion_jurada">Declaración jurada de titularidad / dirección médica</option>
                  <option value="habilitacion_sanitaria">Habilitación sanitaria provincial / municipal</option>
                  <option value="constancia_afip">Constancia de CUIT y Razón Social</option>
                  <option value="linea_telefonica">Validación inmediata por teléfono institucional</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-white/70 block">
                  Observaciones o N° de Matrícula / Habilitación (opcional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Detalles sobre la dirección, habilitación o facultades de administración..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none placeholder:text-white/30 resize-none"
                />
              </div>

              <label className="p-3 rounded-xl bg-white/[0.02] border border-white/10 flex items-start gap-2.5 cursor-pointer text-xs text-white/80">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-white/20 text-amber-500 focus:ring-amber-500/20"
                />
                <span className="leading-snug text-[11px] text-white/70">
                  Declaro bajo juramento que soy el propietario o representante debidamente facultado de este establecimiento, y que todos los datos consignados son verídicos.
                </span>
              </label>
            </div>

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
                disabled={isSubmitting || !termsAccepted}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all shadow-md shadow-amber-500/20"
              >
                <ShieldCheck className="w-4 h-4 fill-black" />
                <span>{isSubmitting ? 'Procesando Reclamo...' : 'Confirmar y Reclamar Titularidad'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

