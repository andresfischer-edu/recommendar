/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types';
import {
  X,
  FileSpreadsheet,
  Calendar,
  Clock,
  Phone,
  Send,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Sparkles,
  Info,
  ShieldCheck,
} from 'lucide-react';

interface QuoteRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  professional: Person;
  onSuccess?: () => void;
}

export const QuoteRequestModal: React.FC<QuoteRequestModalProps> = ({
  isOpen,
  onClose,
  professional,
  onSuccess,
}) => {
  const { currentUser, createQuoteRequest, openAuthModal } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [preferredDeadline, setPreferredDeadline] = useState('');
  const [estimatedBudgetRange, setEstimatedBudgetRange] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [createdQuoteId, setCreatedQuoteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const isGuest = currentUser.role === 'guest' || !currentUser.person_id;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isGuest) {
      openAuthModal({
        title: 'Iniciar sesión para solicitar presupuesto',
        subtitle: 'Debes tener una cuenta registrada en Recommend.ar para enviar solicitudes de cotización.',
      });
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Por favor especifica el servicio o trabajo requerido.');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('Por favor incluye una descripción detallada de lo que necesitas.');
      return;
    }

    const result = createQuoteRequest({
      professional_person_id: professional.id,
      title: title.trim(),
      description: description.trim(),
      urgency,
      preferred_deadline: preferredDeadline || undefined,
      estimated_budget_range: estimatedBudgetRange.trim() || undefined,
      requester_phone: phone.trim() || undefined,
    });

    if (!result.success) {
      setErrorMsg(result.error || 'No se pudo enviar la solicitud de presupuesto.');
      return;
    }

    setCreatedQuoteId(result.quoteRequestId || null);
    setIsSubmitted(true);
    if (onSuccess) {
      onSuccess();
    }
  };

  const resetFormAndClose = () => {
    setTitle('');
    setDescription('');
    setUrgency('normal');
    setPreferredDeadline('');
    setEstimatedBudgetRange('');
    setPhone('');
    setErrorMsg(null);
    setIsSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div
        className="relative w-full max-w-xl rounded-3xl bg-[#131726] border border-white/10 p-6 sm:p-7 shadow-2xl text-white space-y-5 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={resetFormAndClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-white">¡Solicitud de Presupuesto Enviada!</h3>
              <p className="text-xs text-white/70 max-w-md mx-auto leading-relaxed">
                Tu solicitud fue recibida por{' '}
                <strong className="text-white">
                  {professional.first_name} {professional.last_name}
                </strong>
                . Te notificará y enviará una proforma detallada con el presupuesto formal a través de la plataforma.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 max-w-sm mx-auto text-left text-xs space-y-2">
              <div className="flex items-center justify-between text-white/60">
                <span>Servicio solicitado:</span>
                <span className="font-semibold text-white truncate max-w-[180px]">{title}</span>
              </div>
              <div className="flex items-center justify-between text-white/60">
                <span>Prioridad:</span>
                <span className="font-semibold text-purple-300 capitalize">
                  {urgency === 'urgent' ? 'Urgente' : urgency === 'high' ? 'Alta' : urgency === 'low' ? 'Baja' : 'Normal'}
                </span>
              </div>
              {createdQuoteId && (
                <div className="flex items-center justify-between text-white/40 font-mono text-[10px] pt-1 border-t border-white/5">
                  <span>ID Solicitud:</span>
                  <span>{createdQuoteId}</span>
                </div>
              )}
            </div>

            <div className="pt-3">
              <button
                type="button"
                onClick={resetFormAndClose}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-bold text-xs tracking-wide shadow-lg shadow-[#7C3AED]/20 hover:opacity-95 transition-opacity cursor-pointer"
              >
                Entendido, cerrar
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start gap-3.5 pr-8 pb-3 border-b border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-[#7C3AED]/30 border border-[#7C3AED]/40 flex items-center justify-center shrink-0 text-[#7C3AED]">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 font-mono">
                    Cotización Personalizada
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-semibold flex items-center gap-1 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" /> Sin compromiso
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white leading-tight">
                  Solicitar Presupuesto a {professional.first_name} {professional.last_name}
                </h3>
                <p className="text-[11px] text-white/60">
                  {professional.declared_professions[0] || 'Profesional'} • Recibirás una proforma con el desglose de conceptos y valores.
                </p>
              </div>
            </div>

            {/* Guest Alert if not registered */}
            {isGuest && (
              <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Debes iniciar sesión como usuario registrado para solicitar presupuesto.</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal({
                      title: 'Ingresar a Recommend.ar',
                      subtitle: 'Accede a tu cuenta para solicitar presupuestos y gestionar tus recomendaciones.',
                    })
                  }
                  className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                >
                  Ingresar
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Service Title */}
              <div className="space-y-1.5">
                <label className="block text-white font-semibold">
                  Servicio o trabajo requerido <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Reforma integral de baño, Chequeo cardiológico particular, Asesoría societaria..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 transition-colors"
                  required
                />
              </div>

              {/* Detailed Description */}
              <div className="space-y-1.5">
                <label className="block text-white font-semibold">
                  Descripción detallada y alcance <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalla lo que necesitas: dimensiones aproximadas, estado actual, plazos o especificaciones que el profesional deba contemplar para elaborar la proforma..."
                  rows={4}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 transition-colors leading-relaxed"
                  required
                />
              </div>

              {/* Urgency selection */}
              <div className="space-y-1.5">
                <label className="block text-white font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-400" />
                  Urgencia o plazo estimado
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'low', label: 'Sin apuro', desc: 'Flexible' },
                    { id: 'normal', label: 'Normal', desc: '1-2 semanas' },
                    { id: 'high', label: 'Alta', desc: 'En 7 días' },
                    { id: 'urgent', label: 'Urgente', desc: 'Inmediato' },
                  ].map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUrgency(u.id as any)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                        urgency === u.id
                          ? 'bg-purple-500/20 border-purple-400 text-white font-bold shadow-sm'
                          : 'bg-white/[0.02] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="text-[11px] leading-tight">{u.label}</div>
                      <div className="text-[9.5px] opacity-60 font-normal">{u.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Deadline & Budget Range */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-white font-medium flex items-center gap-1 text-[11.5px]">
                    <Calendar className="w-3.5 h-3.5 text-white/50" />
                    Fecha límite preferida (opcional)
                  </label>
                  <input
                    type="date"
                    value={preferredDeadline}
                    onChange={(e) => setPreferredDeadline(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-white font-medium flex items-center gap-1 text-[11.5px]">
                    <DollarSign className="w-3.5 h-3.5 text-white/50" />
                    Presupuesto estimativo cliente (opcional)
                  </label>
                  <input
                    type="text"
                    value={estimatedBudgetRange}
                    onChange={(e) => setEstimatedBudgetRange(e.target.value)}
                    placeholder="Ej: $50.000 a $90.000"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              </div>

              {/* Phone / Contact */}
              <div className="space-y-1.5">
                <label className="block text-white font-medium flex items-center gap-1 text-[11.5px]">
                  <Phone className="w-3.5 h-3.5 text-white/50" />
                  Teléfono / WhatsApp de contacto (opcional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej: +54 9 11 2345-6789"
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={resetFormAndClose}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold tracking-wide shadow-lg shadow-[#7C3AED]/20 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar Solicitud de Presupuesto</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
