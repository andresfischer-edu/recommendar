/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../../context/AppContext';
import { QuoteRequest } from '../../types';
import {
  X,
  Printer,
  CheckCircle2,
  Calendar,
  Clock,
  DollarSign,
  ShieldCheck,
  FileSpreadsheet,
  Phone,
  Mail,
  User,
  MessageCircle,
} from 'lucide-react';

interface ProformaViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  quoteRequest: QuoteRequest;
  onAccept?: () => void;
}

export const ProformaViewModal: React.FC<ProformaViewModalProps> = ({
  isOpen,
  onClose,
  quoteRequest,
  onAccept,
}) => {
  const { currentUser, persons, acceptQuoteProforma } = useApp();

  if (!isOpen || !quoteRequest.proforma) return null;

  const proforma = quoteRequest.proforma;
  const professional = persons.find((p) => p.id === quoteRequest.professional_person_id);
  const isClient = currentUser.person_id === quoteRequest.requester_person_id;

  const handlePrint = () => {
    window.print();
  };

  const handleAcceptProforma = () => {
    const res = acceptQuoteProforma(quoteRequest.id);
    if (res.success) {
      if (onAccept) onAccept();
      onClose();
    }
  };

  const whatsappPhone = professional?.phones[0]?.number?.replace(/[^0-9]/g, '');
  const whatsappUrl = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
        `Hola ${professional?.first_name}, te escribo respecto al presupuesto por "${quoteRequest.title}" (Total: $${proforma.total.toLocaleString('es-AR')} ${proforma.currency}).`
      )}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto print:p-0 print:bg-white">
      <div
        className="relative w-full max-w-2xl rounded-3xl bg-[#0D1020] border border-white/10 p-6 sm:p-8 shadow-2xl text-white space-y-6 my-6 max-h-[92vh] overflow-y-auto print:border-0 print:bg-white print:text-black print:max-w-none print:shadow-none print:p-8 print:max-h-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button - hidden on print */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer print:hidden"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10 print:border-neutral-300">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-purple-400 print:text-neutral-600">
                PROFORMA COMERCIAL • PRE-SUPUESTO
              </div>
              <div className="text-xs font-mono text-white/50 print:text-neutral-500">
                ID: {proforma.id}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border ${
                quoteRequest.status === 'accepted'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 print:text-emerald-700'
                  : quoteRequest.status === 'answered'
                  ? 'bg-purple-500/15 border-purple-500/30 text-purple-300 print:text-purple-700'
                  : 'bg-white/10 border-white/15 text-white/70'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {quoteRequest.status === 'accepted' ? 'Presupuesto Aceptado' : 'Proforma Emitida'}
            </span>
          </div>
        </div>

        {/* Parties Header (Emisor & Cliente) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs print:border-neutral-300 print:bg-neutral-50">
          {/* Professional */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-purple-400 font-mono print:text-purple-700">
              Emitido por:
            </div>
            <div className="font-bold text-white text-sm print:text-black">
              {professional ? `${professional.first_name} ${professional.last_name}` : 'Profesional'}
            </div>
            <div className="text-white/70 print:text-neutral-600">
              {professional?.declared_professions.join(', ') || 'Especialista'}
            </div>
            {professional?.phones[0]?.number && (
              <div className="text-white/60 flex items-center gap-1.5 print:text-neutral-600 pt-0.5">
                <Phone className="w-3 h-3 text-white/40 print:text-neutral-400" />
                <span>{professional.phones[0].number}</span>
              </div>
            )}
            {professional?.emails[0]?.email && (
              <div className="text-white/60 flex items-center gap-1.5 print:text-neutral-600">
                <Mail className="w-3 h-3 text-white/40 print:text-neutral-400" />
                <span>{professional.emails[0].email}</span>
              </div>
            )}
          </div>

          {/* Client */}
          <div className="space-y-1 border-t sm:border-t-0 sm:border-l border-white/10 pt-3 sm:pt-0 sm:pl-4 print:border-neutral-300">
            <div className="text-[10px] uppercase font-bold text-white/40 font-mono print:text-neutral-500">
              Destinado a (Cliente):
            </div>
            <div className="font-bold text-white text-sm print:text-black">
              {quoteRequest.requester_name}
            </div>
            <div className="text-white/70 print:text-neutral-600">
              {quoteRequest.requester_email}
            </div>
            {quoteRequest.requester_phone && (
              <div className="text-white/60 flex items-center gap-1.5 print:text-neutral-600 pt-0.5">
                <Phone className="w-3 h-3 text-white/40 print:text-neutral-400" />
                <span>{quoteRequest.requester_phone}</span>
              </div>
            )}
            <div className="text-white/40 text-[10px] pt-1">
              Fecha de emisión: {new Date(proforma.created_at).toLocaleDateString('es-AR')}
            </div>
          </div>
        </div>

        {/* Project Title & Client description */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-white/80 print:text-neutral-700">
            Objeto / Requerimiento:
          </div>
          <div className="text-base font-bold text-white print:text-black">
            {quoteRequest.title}
          </div>
          <div className="text-xs text-white/70 print:text-neutral-600 bg-white/[0.02] p-3 rounded-xl border border-white/5 print:border-neutral-200">
            {quoteRequest.description}
          </div>
        </div>

        {/* Items Table */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-white/80 print:text-neutral-800 flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-purple-400" />
            Desglose de Conceptos y Precios
          </div>
          <div className="rounded-2xl border border-white/10 overflow-hidden bg-white/[0.02] print:border-neutral-300">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-white/60 uppercase text-[10px] font-mono border-b border-white/10 print:bg-neutral-100 print:text-neutral-600">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Concepto / Descripción</th>
                  <th className="p-3 text-center">Cant.</th>
                  <th className="p-3 text-right">P. Unitario</th>
                  <th className="p-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 print:divide-neutral-200">
                {proforma.items.map((it, idx) => (
                  <tr key={it.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-mono text-white/40 text-[11px] print:text-neutral-400">{idx + 1}</td>
                    <td className="p-3 text-white font-medium print:text-black">{it.concept}</td>
                    <td className="p-3 text-center font-mono text-white/80 print:text-neutral-700">{it.quantity}</td>
                    <td className="p-3 text-right font-mono text-white/80 print:text-neutral-700">
                      ${it.unit_price.toLocaleString('es-AR')}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-white print:text-black">
                      ${it.subtotal.toLocaleString('es-AR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="flex flex-col sm:flex-row justify-end items-end pt-2">
          <div className="w-full sm:w-72 space-y-2 text-xs border-t border-white/10 pt-3 print:border-neutral-300">
            <div className="flex items-center justify-between text-white/60 print:text-neutral-600">
              <span>Subtotal:</span>
              <span className="font-mono">${proforma.subtotal.toLocaleString('es-AR')}</span>
            </div>
            {proforma.discount_amount && proforma.discount_amount > 0 && (
              <div className="flex items-center justify-between text-emerald-400 print:text-emerald-700">
                <span>Descuento ({proforma.discount_percentage}%):</span>
                <span className="font-mono">-${proforma.discount_amount.toLocaleString('es-AR')}</span>
              </div>
            )}
            {proforma.tax_amount && proforma.tax_amount > 0 && (
              <div className="flex items-center justify-between text-white/60 print:text-neutral-600">
                <span>IVA ({proforma.tax_percentage}%):</span>
                <span className="font-mono">+${proforma.tax_amount.toLocaleString('es-AR')}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-base font-bold text-white print:text-black print:border-neutral-400">
              <span>TOTAL ({proforma.currency}):</span>
              <span className="text-lg font-mono font-extrabold text-purple-300 print:text-black">
                ${proforma.total.toLocaleString('es-AR')} {proforma.currency}
              </span>
            </div>
          </div>
        </div>

        {/* Conditions & Notes */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5 text-xs print:border-neutral-300 print:bg-neutral-50">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2 border-b border-white/5 print:border-neutral-200">
            {proforma.estimated_duration && (
              <div className="flex items-center gap-2 text-white/80 print:text-neutral-700">
                <Clock className="w-4 h-4 text-purple-400 shrink-0" />
                <span>
                  <strong>Plazo estimado:</strong> {proforma.estimated_duration}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-white/80 print:text-neutral-700">
              <Calendar className="w-4 h-4 text-purple-400 shrink-0" />
              <span>
                <strong>Validez:</strong> {proforma.validity_days} días corridos
              </span>
            </div>
          </div>

          {proforma.payment_terms && (
            <div className="text-white/80 print:text-neutral-700">
              <strong>Condiciones de pago:</strong> {proforma.payment_terms}
            </div>
          )}

          {proforma.notes && (
            <div className="text-white/70 print:text-neutral-600 italic pt-1">
              <strong>Observaciones:</strong> {proforma.notes}
            </div>
          )}
        </div>

        {/* Action Buttons - Hidden on print */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-400 font-medium text-xs flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Contactar WhatsApp</span>
              </a>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isClient && quoteRequest.status === 'answered' && (
              <button
                type="button"
                onClick={handleAcceptProforma}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white font-bold text-xs tracking-wide shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aceptar este Presupuesto</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
