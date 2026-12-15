/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Person, QuoteRequest } from '../../types';
import { ProformaResponseModal } from '../ui/ProformaResponseModal';
import { ProformaViewModal } from '../ui/ProformaViewModal';
import {
  FileSpreadsheet,
  ToggleLeft,
  ToggleRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Search,
  Filter,
  User,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  Receipt,
  Eye,
  MessageCircle,
  Plus,
  ArrowRight,
  Send,
  AlertTriangle,
  Lock,
  Sparkles,
} from 'lucide-react';

interface QuotesManagerProps {
  person: Person;
  isPremium?: boolean;
  onRequirePremium?: () => void;
}

export const QuotesManager: React.FC<QuotesManagerProps> = ({ person, isPremium = true, onRequirePremium }) => {
  const {
    quoteRequests,
    updateQuoteRequestsEnabled,
    rejectQuoteRequest,
    currentUser,
  } = useApp();

  // Mode tab: 'received' (as professional) vs 'sent' (as client requesting quotes)
  const [activeSubTab, setActiveSubTab] = useState<'received' | 'sent'>('received');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'answered' | 'accepted' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [respondingQuote, setRespondingQuote] = useState<QuoteRequest | null>(null);
  const [viewingQuote, setViewingQuote] = useState<QuoteRequest | null>(null);

  // Reject modal / inline state
  const [rejectingQuoteId, setRejectingQuoteId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Is quotes enabled for this professional? Default is true if undefined
  const isQuotesEnabled = person.allow_quote_requests !== false;

  const handleToggleQuotes = () => {
    updateQuoteRequestsEnabled(person.id, !isQuotesEnabled);
  };

  // Quotes received by this professional
  const receivedQuotes = quoteRequests.filter(
    (q) => q.professional_person_id === person.id
  );

  // Quotes sent by this user as a client
  const sentQuotes = quoteRequests.filter(
    (q) => q.requester_person_id === person.id
  );

  const activeQuotesList = activeSubTab === 'received' ? receivedQuotes : sentQuotes;

  // Filtered list
  const filteredQuotes = activeQuotesList.filter((q) => {
    if (filterStatus !== 'all' && q.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const qry = searchQuery.toLowerCase();
      const matchTitle = q.title.toLowerCase().includes(qry);
      const matchDesc = q.description.toLowerCase().includes(qry);
      const matchClient = q.requester_name.toLowerCase().includes(qry);
      if (!matchTitle && !matchDesc && !matchClient) return false;
    }
    return true;
  });

  const pendingReceivedCount = receivedQuotes.filter((q) => q.status === 'pending').length;

  const handleConfirmReject = (id: string) => {
    rejectQuoteRequest(id, rejectionReason.trim() || undefined);
    setRejectingQuoteId(null);
    setRejectionReason('');
  };

  if (!isPremium) {
    return (
      <div className="p-6 rounded-3xl bg-[#131726]/70 border border-[#7C3AED]/30 backdrop-blur-md space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#7C3AED]/20 border border-[#7C3AED]/30 text-[#A78BFA] shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Solicitudes de Presupuesto y Proformas</h3>
            <p className="text-xs text-white/50">Presupuestos online disponibles con el plan Premium</p>
          </div>
        </div>
        <p className="text-xs text-white/70 leading-relaxed">
          Con el plan Premium podés recibir solicitudes de cotización de clientes registrados y responderlas con
          proformas formales (ítems, plazos, condiciones de pago y totales).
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
      {/* Top Header & Toggle Switch */}
      <div className="p-6 rounded-3xl bg-[#0D1020] border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-[#7C3AED]/20 border border-[#7C3AED]/40 flex items-center justify-center text-[#7C3AED] shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white leading-tight">
                Gestión de Presupuestos y Proformas
              </h2>
              <p className="text-xs text-white/60">
                Recibe requerimientos de clientes y envía proformas formales con el detalle de costos y alcance.
              </p>
            </div>
          </div>

          {/* Toggle Button */}
          <div className="flex items-center gap-3 bg-white/[0.04] p-2.5 rounded-2xl border border-white/10 shrink-0">
            <div className="text-right">
              <div className="text-xs font-bold text-white">
                Recepción de Presupuestos
              </div>
              <div className="text-[11px] text-white/50">
                {isQuotesEnabled ? (
                  <span className="text-emerald-400 font-medium">Activa en tu perfil público</span>
                ) : (
                  <span className="text-amber-400 font-medium">Pausada temporalmente</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleQuotes}
              className={`p-1 rounded-xl transition-all cursor-pointer ${
                isQuotesEnabled
                  ? 'text-emerald-400 hover:text-emerald-300'
                  : 'text-white/40 hover:text-white/60'
              }`}
              title={isQuotesEnabled ? 'Pausar recepción de presupuestos' : 'Activar recepción de presupuestos'}
            >
              {isQuotesEnabled ? (
                <ToggleRight className="w-10 h-10 transition-transform" />
              ) : (
                <ToggleLeft className="w-10 h-10 transition-transform" />
              )}
            </button>
          </div>
        </div>

        {/* Warning Banner if Paused */}
        {!isQuotesEnabled && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Recepción pausada:</strong> Los usuarios que visiten tu perfil público no verán habilitado el botón para solicitar presupuestos.
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleQuotes}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
            >
              Habilitar ahora
            </button>
          </div>
        )}
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Subtabs: Received vs Sent */}
        <div className="flex items-center p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveSubTab('received')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'received'
                ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <span>Solicitudes Recibidas</span>
            {pendingReceivedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[10px]">
                {pendingReceivedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('sent')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'sent'
                ? 'bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <span>Mis Solicitudes Enviadas</span>
            <span className="text-[10px] text-white/50 font-mono">({sentQuotes.length})</span>
          </button>
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          {[
            { id: 'all', label: 'Todas' },
            { id: 'pending', label: 'Pendientes' },
            { id: 'answered', label: 'Con Proforma' },
            { id: 'accepted', label: 'Aceptadas' },
            { id: 'rejected', label: 'Rechazadas' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setFilterStatus(st.id as any)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterStatus === st.id
                  ? 'bg-white/15 border-white/30 text-white font-bold'
                  : 'bg-white/[0.02] border-white/5 text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por cliente, título del requerimiento o palabras clave..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-purple-500"
        />
      </div>

      {/* Quotes List */}
      <div className="space-y-3">
        {filteredQuotes.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#0D1020] border border-white/10 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mx-auto text-white/40">
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white">No hay solicitudes de presupuesto</h4>
            <p className="text-xs text-white/60 max-w-sm mx-auto">
              {activeSubTab === 'received'
                ? 'Las solicitudes que los clientes te hagan desde tu perfil público aparecerán aquí para que respondas con una proforma formal.'
                : 'Cuando solicites cotizaciones a otros profesionales en Recommend.ar, podrás hacer el seguimiento de sus respuestas aquí.'}
            </p>
          </div>
        ) : (
          filteredQuotes.map((q) => {
            const isPending = q.status === 'pending';
            const isAnswered = q.status === 'answered';
            const isAccepted = q.status === 'accepted';
            const isRejected = q.status === 'rejected';

            const formattedDate = new Date(q.created_at).toLocaleDateString('es-AR', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={q.id}
                className="p-5 rounded-3xl bg-[#0D1020] border border-white/10 hover:border-white/20 transition-all space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-sm">
                      {q.requester_name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {activeSubTab === 'received' ? q.requester_name : `Para profesional (${q.professional_person_id})`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            q.urgency === 'urgent'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : q.urgency === 'high'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-white/10 text-white/60'
                          }`}
                        >
                          {q.urgency === 'urgent' ? 'Urgente' : q.urgency === 'high' ? 'Prioridad Alta' : 'Normal'}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/50 flex items-center gap-3">
                        <span>Recibido: {formattedDate}</span>
                        {q.preferred_deadline && (
                          <span className="text-amber-300 flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Plazo: {q.preferred_deadline}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-2">
                    {isPending && (
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> Pendiente de Respuesta
                      </span>
                    )}
                    {isAnswered && (
                      <span className="px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-semibold flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5" /> Proforma Enviada (${q.proforma?.total.toLocaleString('es-AR')} {q.proforma?.currency})
                      </span>
                    )}
                    {isAccepted && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Presupuesto Aceptado
                      </span>
                    )}
                    {isRejected && (
                      <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-white/50 text-xs font-semibold flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" /> Rechazado
                      </span>
                    )}
                  </div>
                </div>

                {/* Request Content */}
                <div className="space-y-1.5 bg-white/[0.02] p-3.5 rounded-2xl border border-white/5 text-xs">
                  <div className="font-bold text-white text-sm flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                    {q.title}
                  </div>
                  <p className="text-white/70 leading-relaxed">
                    {q.description}
                  </p>
                  {q.estimated_budget_range && (
                    <div className="text-[11px] text-white/50 pt-1 flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Presupuesto estimado del cliente: <strong className="text-white">{q.estimated_budget_range}</strong></span>
                    </div>
                  )}
                </div>

                {/* Contact strip & rejection note */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                  <div className="flex flex-wrap items-center gap-4 text-white/60">
                    <div className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-white/40" />
                      <span>{q.requester_email}</span>
                    </div>
                    {q.requester_phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-white/40" />
                        <span>{q.requester_phone}</span>
                      </div>
                    )}
                    {q.requester_phone && (
                      <a
                        href={`https://wa.me/${q.requester_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          `Hola ${q.requester_name}, me contacto de Recommend.ar respecto a tu solicitud de presupuesto por "${q.title}".`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>

                  {/* Rejection notice */}
                  {q.status === 'rejected' && q.rejection_reason && (
                    <div className="text-amber-300/80 text-[11px] italic">
                      Motivo: {q.rejection_reason}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 ml-auto">
                    {activeSubTab === 'received' && (
                      <>
                        {isPending && (
                          <>
                            <button
                              type="button"
                              onClick={() => setRespondingQuote(q)}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-md shadow-[#7C3AED]/20 flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Contestar con Proforma</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setRejectingQuoteId(q.id)}
                              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-red-300 font-medium text-xs transition-colors cursor-pointer"
                            >
                              Rechazar
                            </button>
                          </>
                        )}

                        {(isAnswered || isAccepted) && q.proforma && (
                          <>
                            <button
                              type="button"
                              onClick={() => setViewingQuote(q)}
                              className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 hover:text-white font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Ver Proforma (${q.proforma.total.toLocaleString('es-AR')})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setRespondingQuote(q)}
                              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-medium text-xs transition-colors cursor-pointer"
                            >
                              Modificar Proforma
                            </button>
                          </>
                        )}
                      </>
                    )}

                    {activeSubTab === 'sent' && q.proforma && (
                      <button
                        type="button"
                        onClick={() => setViewingQuote(q)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Presupuesto Recibido (${q.proforma.total.toLocaleString('es-AR')})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Reject Form */}
                {rejectingQuoteId === q.id && (
                  <div className="p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 space-y-2.5 text-xs">
                    <label className="block text-red-200 font-semibold">
                      Motivo de rechazo o no disponibilidad:
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Ej: Sin disponibilidad en la fecha requerida, zona fuera de cobertura..."
                      className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs placeholder-white/30 focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingQuoteId(null);
                          setRejectionReason('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/5 text-white/70 hover:text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmReject(q.id)}
                        className="px-4 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-bold"
                      >
                        Confirmar Rechazo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Proforma Response Modal */}
      {respondingQuote && (
        <ProformaResponseModal
          isOpen={true}
          onClose={() => setRespondingQuote(null)}
          quoteRequest={respondingQuote}
          onSuccess={() => setRespondingQuote(null)}
        />
      )}

      {/* Proforma View Modal */}
      {viewingQuote && (
        <ProformaViewModal
          isOpen={true}
          onClose={() => setViewingQuote(null)}
          quoteRequest={viewingQuote}
          onAccept={() => setViewingQuote(null)}
        />
      )}
    </div>
  );
};
