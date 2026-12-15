/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import {
  Calendar,
  Clock,
  User,
  Bookmark,
  FileText,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Phone,
  Mail,
  ShieldCheck,
  Building2,
  Search,
  ChevronRight,
  Check,
  Ban,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { PhoneEntry, QuoteProforma } from '../../types';
import { getPendingEmailConfirmation } from '../../lib/storage';

interface ClientDashboardViewProps {
  initialTab?: string;
  onNavigate?: (view: string, param?: string) => void;
}

interface PendingEmailBannerProps {
  email: string;
  resendEmailConfirmation: (email: string) => Promise<{ success: boolean; error?: string }>;
}

const PendingEmailBanner: React.FC<PendingEmailBannerProps> = ({ email, resendEmailConfirmation }) => {
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleResendConfirmation = async () => {
    setIsResending(true);
    setErrorMessage(null);
    try {
      const res = await resendEmailConfirmation(email);
      if (res.success) {
        setConfirmationSent(true);
      } else {
        setErrorMessage(res.error || 'No se pudo reenviar el enlace. Intentá de nuevo.');
      }
    } catch {
      setErrorMessage('No se pudo reenviar el enlace. Intentá de nuevo.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="p-5 rounded-3xl bg-violet-950/40 border border-[#7C3AED]/40 backdrop-blur-xl space-y-3">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-2xl bg-[#7C3AED]/20 border border-[#7C3AED]/40">
          <Mail className="w-5 h-5 text-[#A78BFA]" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-white">Confirmá tu correo electrónico</h3>
          <p className="text-xs text-white/70 leading-relaxed">
            Tu cuenta fue creada correctamente, pero todavía no confirmaste tu email (
            <strong className="text-[#A78BFA]">{email}</strong>). Hacé clic en el enlace que te enviamos para activar
            todas las funciones de tu perfil.
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {confirmationSent ? (
          <span className="inline-flex items-center gap-2 text-emerald-300 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Reenviamos el enlace. Revisá tu bandeja de entrada (y el spam).
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={isResending}
            className="px-5 py-2 rounded-full bg-[#7C3AED]/25 hover:bg-[#7C3AED]/35 border border-[#7C3AED]/40 text-[#A78BFA] text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            Reenviar enlace de confirmación
          </button>
        )}
        {errorMessage && (
          <span className="text-rose-300 text-xs flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errorMessage}
          </span>
        )}
      </div>
    </div>
  );
};

export const ClientDashboardView: React.FC<ClientDashboardViewProps> = ({ initialTab, onNavigate }) => {
  const {
    state,
    currentUser,
    currentPerson,
    getAppointmentsForRequester,
    getQuoteRequestsForRequester,
    getFollowedConnections,
    unfollowPerson,
    updateBasicInfo,
    updatePhones,
    acceptQuoteProforma,
    rejectQuoteRequest,
    resendEmailConfirmation,
  } = useApp();

  const { theme } = useTheme();

  const normalizeTab = (tab?: string): 'appointments' | 'quotes' | 'saved' | 'profile' => {
    if (tab === 'citas' || tab === 'turnos' || tab === 'appointments') return 'appointments';
    if (tab === 'presupuestos' || tab === 'quotes') return 'quotes';
    if (tab === 'guardados' || tab === 'conexiones' || tab === 'saved' || tab === 'connections') return 'saved';
    if (tab === 'perfil' || tab === 'profile') return 'profile';
    return 'appointments';
  };

  const [activeTab, setActiveTab] = useState<'appointments' | 'quotes' | 'saved' | 'profile'>(() => normalizeTab(initialTab));

  useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeTab(initialTab));
    }
  }, [initialTab]);

  // Profile Form state
  const [firstName, setFirstName] = useState(currentPerson?.first_name || currentUser.name.split(' ')[0] || '');
  const [lastName, setLastName] = useState(currentPerson?.last_name || currentUser.name.split(' ').slice(1).join(' ') || '');
  const [phone, setPhone] = useState(currentPerson?.phones?.[0]?.number || '');
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);

  // Selected Proforma Modal
  const [viewingProforma, setViewingProforma] = useState<{ quoteId: string; proforma: QuoteProforma } | null>(null);

  if (!currentPerson) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
        <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/50 mb-4">
          <User className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Inicia sesión para ver tu panel</h2>
        <p className="text-sm text-white/60 max-w-md mb-6">
          Gestiona tus turnos, solicitudes de presupuestos y profesionales guardados desde un solo lugar.
        </p>
        <button
          onClick={() => onNavigate?.('search')}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white font-medium text-sm hover:opacity-90 transition-opacity"
        >
          Explorar Profesionales
        </button>
      </div>
    );
  }

  const appointments = getAppointmentsForRequester(currentPerson.id);
  const quoteRequests = getQuoteRequestsForRequester(currentPerson.id);
  const savedConnections = getFollowedConnections(currentPerson.id);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPerson) return;

    updateBasicInfo(currentPerson.id, {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      bio: currentPerson.bio || '',
    });

    if (phone.trim()) {
      const phones: PhoneEntry[] = [{ number: phone.trim(), type: 'personal', is_public: false }];
      updatePhones(currentPerson.id, phones);
    }

    setProfileSuccessMsg('Tus datos de contacto han sido actualizados exitosamente.');
    setTimeout(() => setProfileSuccessMsg(null), 3000);
  };

  const handleUpgradeToProfessional = () => {
    if (!currentPerson) return;
    updateBasicInfo(currentPerson.id, {
      first_name: currentPerson.first_name,
      last_name: currentPerson.last_name,
      bio: currentPerson.bio || '',
      is_public: true,
      profile_type: 'professional',
    });
    // Trigger view refresh or navigate to dashboard
    if (onNavigate) {
      onNavigate('dashboard');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Pending email confirmation banner */}
      {(() => {
        const pendingEmail = getPendingEmailConfirmation();
        const sessionEmail = (currentUser.email || '').trim().toLowerCase();
        if (!pendingEmail || (sessionEmail && pendingEmail.toLowerCase() !== sessionEmail)) return null;
        return <PendingEmailBanner email={pendingEmail} resendEmailConfirmation={resendEmailConfirmation} />;
      })()}

      {/* Client Profile Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/70 border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#7C3AED]/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#06B6D4] p-[2px] shadow-lg">
                <div className="w-full h-full rounded-2xl bg-[#131726] flex items-center justify-center overflow-hidden">
                  {currentPerson.avatar_url ? (
                    <img
                      src={currentPerson.avatar_url}
                      alt={currentPerson.first_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl sm:text-2xl font-bold text-white font-mono">
                      {currentPerson.first_name[0]}
                      {currentPerson.last_name[0]}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {currentPerson.first_name} {currentPerson.last_name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-white/80 border border-white/10">
                  Paciente / Cliente
                </span>
              </div>
              <p className="text-xs sm:text-sm text-white/50">
                {currentUser.email || currentPerson.emails?.[0]?.email || 'Usuario verificado'}
              </p>
            </div>
          </div>

          {/* Upgrade Banner Button */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={handleUpgradeToProfessional}
              className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED]/20 to-[#06B6D4]/20 hover:from-[#7C3AED]/30 hover:to-[#06B6D4]/30 border border-[#7C3AED]/30 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-md group cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#7C3AED] group-hover:rotate-12 transition-transform" />
              <span>¿Sos profesional? Ofrecé tus servicios</span>
              <ArrowRight className="w-3.5 h-3.5 text-white/50 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-8 pt-6 border-t border-white/10 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-lg'
                : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Mis Turnos</span>
            {appointments.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-black/30 text-white font-mono">
                {appointments.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('quotes')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'quotes'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-lg'
                : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Presupuestos</span>
            {quoteRequests.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-black/30 text-white font-mono">
                {quoteRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('saved')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'saved'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-lg'
                : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Profesionales Guardados</span>
            {savedConnections.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-black/30 text-white font-mono">
                {savedConnections.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'profile'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-lg'
                : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Mis Datos de Contacto</span>
          </button>
        </div>
      </div>

      {/* TAB CONTENT: APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Turnos Solicitados</h2>
              <p className="text-xs text-white/50">Historial y estado de tus solicitudes de atención con profesionales.</p>
            </div>
            <button
              onClick={() => onNavigate?.('search')}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium flex items-center gap-2 transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>Buscar Nuevo Turno</span>
            </button>
          </div>

          {appointments.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">No tienes turnos programados</h3>
                <p className="text-xs text-white/50 max-w-sm mx-auto">
                  Encontrá profesionales certificados, consultá sus horarios disponibles y agendá una cita con confirmación.
                </p>
              </div>
              <button
                onClick={() => onNavigate?.('search')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center gap-2"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Explorar Profesionales</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appointments.map((apt) => {
                const professional = state.persons.find((p) => p.id === apt.professional_person_id);
                const place = state.places.find((pl) => pl.id === apt.place_id);

                return (
                  <div
                    key={apt.id}
                    className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md shadow-xl flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={professional?.avatar_url || ''}
                            alt={professional?.first_name || 'Profesional'}
                            className="w-10 h-10 rounded-xl object-cover border border-white/10"
                          />
                          <div>
                            <h4 className="text-sm font-bold text-white">
                              {professional ? `${professional.first_name} ${professional.last_name}` : 'Profesional'}
                            </h4>
                            <p className="text-[11px] text-white/50 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-[#7C3AED]" />
                              <span>{place?.name || 'Consultorio Profesional'}</span>
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        {apt.status === 'confirmed' || apt.status === 'approved' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Confirmado
                          </span>
                        ) : apt.status === 'declined' || apt.status === 'cancelled' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            Cancelado
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            En espera
                          </span>
                        )}
                      </div>

                      {/* Date & Time */}
                      <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-white/80">
                          <Calendar className="w-4 h-4 text-[#7C3AED]" />
                          <span className="font-semibold">{apt.requested_date}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/80">
                          <Clock className="w-4 h-4 text-[#06B6D4]" />
                          <span className="font-mono">{apt.requested_time}</span>
                        </div>
                      </div>

                      {/* Reason */}
                      {apt.reason && (
                        <p className="text-xs text-white/70 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                          <span className="text-white/40 font-medium">Motivo: </span>
                          {apt.reason}
                        </p>
                      )}

                      {/* Notes / Response */}
                      {apt.professional_notes && (
                        <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
                          <p className="font-semibold text-[10px] uppercase tracking-wider text-indigo-400">Respuesta del profesional:</p>
                          <p className="mt-0.5">{apt.professional_notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                      {professional && (
                        <button
                          onClick={() => onNavigate?.('profile', professional.slug)}
                          className="text-xs text-[#7C3AED] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <span>Ver perfil del profesional</span>
                          <ChevronRight className="w-3.5 h-3.5" />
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

      {/* TAB CONTENT: QUOTES */}
      {activeTab === 'quotes' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Presupuestos y Cotizaciones</h2>
            <p className="text-xs text-white/50">Solicitudes de cotización enviadas a prestadores independientes y clínicas.</p>
          </div>

          {quoteRequests.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">No tienes presupuestos activos</h3>
                <p className="text-xs text-white/50 max-w-sm mx-auto">
                  Podés solicitar presupuestos formales o estimados desde el perfil de cualquier profesional habilitado.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {quoteRequests.map((q) => {
                const prof = state.persons.find((p) => p.id === q.professional_person_id);

                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md shadow-xl space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white">{q.service_title || 'Solicitud de Presupuesto'}</h4>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                              q.status === 'accepted'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : q.status === 'rejected'
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                : q.status === 'proforma_sent'
                                ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                                : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                            }`}
                          >
                            {q.status === 'accepted'
                              ? 'Aceptado'
                              : q.status === 'rejected'
                              ? 'Rechazado'
                              : q.status === 'proforma_sent'
                              ? 'Cotización Lista'
                              : 'Pendiente'}
                          </span>
                        </div>
                        <p className="text-xs text-white/50 mt-1">
                          Profesional: <span className="text-white font-medium">{prof ? `${prof.first_name} ${prof.last_name}` : 'Prestador'}</span> •{' '}
                          Fecha: <span className="font-mono">{q.created_at.slice(0, 10)}</span>
                        </p>
                      </div>

                      {q.proforma && (
                        <button
                          onClick={() => setViewingProforma({ quoteId: q.id, proforma: q.proforma! })}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer shadow-md"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Ver Proforma Detallada</span>
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-white/70 bg-white/[0.02] p-3 rounded-2xl border border-white/5">
                      {q.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: SAVED PROFESSIONALS */}
      {activeTab === 'saved' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Profesionales Guardados</h2>
            <p className="text-xs text-white/50">Tus prestadores recomendados de confianza y notas privadas.</p>
          </div>

          {savedConnections.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto">
                <Bookmark className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">No guardaste ningún profesional todavía</h3>
                <p className="text-xs text-white/50 max-w-sm mx-auto">
                  Guardá los perfiles que visites con el botón de "Guardar Profesional" para tener acceso rápido y seguimiento.
                </p>
              </div>
              <button
                onClick={() => onNavigate?.('search')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center gap-2"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar Profesionales</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedConnections.map(({ connection, person, metrics }) => (
                <div
                  key={connection.id}
                  className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md shadow-xl flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={person.avatar_url || ''}
                          alt={person.first_name}
                          className="w-12 h-12 rounded-2xl object-cover border border-white/10"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-white">
                            {person.first_name} {person.last_name}
                          </h4>
                          <p className="text-xs text-white/50">
                            {state.professions.find((pr) => pr.id === person.declared_professions?.[0])?.name_es || 'Profesional'}
                          </p>
                        </div>
                      </div>

                      {metrics && (
                        <div className="scale-90 origin-top-right">
                          <TrustScoreBadge score={metrics.trust_score} size="sm" />
                        </div>
                      )}
                    </div>

                    {connection.personal_notes && (
                      <p className="text-xs text-white/60 italic bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                        "{connection.personal_notes}"
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                    <button
                      onClick={() => onNavigate?.('profile', person.slug)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Ver Perfil</span>
                      <ExternalLink className="w-3 h-3 text-white/50" />
                    </button>

                    <button
                      onClick={() => unfollowPerson(person.id)}
                      className="text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors cursor-pointer"
                    >
                      Dejar de seguir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: PROFILE / CONTACT DATA */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 backdrop-blur-md shadow-2xl space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Mis Datos de Contacto</h2>
              <p className="text-xs text-white/50">
                Esta información es utilizada para coordinar turnos y presupuestos con los profesionales.
              </p>
            </div>

            {profileSuccessMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1">Nombre</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1">Apellido</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">Teléfono / WhatsApp</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-white/40 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+54 9 376 412-3456"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">Email de Cuenta</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/40 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    disabled
                    value={currentUser.email || currentPerson.emails?.[0]?.email || ''}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-white/50 text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-lg"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFORMA DETAIL MODAL */}
      {viewingProforma && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#131726] border border-white/10 p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Presupuesto Detallado</h3>
                <p className="text-xs text-white/50">Válido hasta: {viewingProforma.proforma.valid_until}</p>
              </div>
              <button
                onClick={() => setViewingProforma(null)}
                className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Items Table */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-white/50 uppercase tracking-wider flex justify-between px-2">
                <span>Concepto</span>
                <span>Subtotal</span>
              </div>
              <div className="space-y-1.5">
                {viewingProforma.proforma.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex justify-between text-xs text-white"
                  >
                    <span>
                      {it.concept}{' '}
                      {it.quantity > 1 && <span className="text-white/40">x{it.quantity}</span>}
                    </span>
                    <span className="font-mono font-semibold">
                      {viewingProforma.proforma.currency} ${it.total.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total */}
            <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/20 flex justify-between items-center text-sm">
              <span className="font-bold text-white">Total Presupuestado:</span>
              <span className="text-lg font-mono font-bold text-[#7C3AED]">
                {viewingProforma.proforma.currency} ${viewingProforma.proforma.total.toLocaleString()}
              </span>
            </div>

            {/* Terms */}
            {viewingProforma.proforma.terms_and_conditions && (
              <p className="text-[11px] text-white/50 italic bg-white/[0.02] p-2.5 rounded-xl">
                {viewingProforma.proforma.terms_and_conditions}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  acceptQuoteProforma(viewingProforma.quoteId);
                  setViewingProforma(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Check className="w-4 h-4" />
                <span>Aceptar Presupuesto</span>
              </button>
              <button
                onClick={() => {
                  rejectQuoteRequest(viewingProforma.quoteId, 'Rechazado por el cliente');
                  setViewingProforma(null);
                }}
                className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-rose-500/20 text-white/70 hover:text-rose-300 border border-white/10 text-xs font-medium cursor-pointer"
              >
                Rechazar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
