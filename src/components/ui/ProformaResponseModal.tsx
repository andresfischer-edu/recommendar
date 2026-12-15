/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { QuoteRequest, QuoteProformaItem, QuoteProforma } from '../../types';
import {
  X,
  FileSpreadsheet,
  Plus,
  Trash2,
  Send,
  Calendar,
  Clock,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  FileText,
  User,
  Phone,
  Mail,
  Receipt,
  Percent,
} from 'lucide-react';

interface ProformaResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  quoteRequest: QuoteRequest;
  onSuccess?: () => void;
}

export const ProformaResponseModal: React.FC<ProformaResponseModalProps> = ({
  isOpen,
  onClose,
  quoteRequest,
  onSuccess,
}) => {
  const { answerQuoteRequestWithProforma } = useApp();

  // Initial items from existing proforma if editing, or default 1 empty item
  const existingProforma = quoteRequest.proforma;

  const [items, setItems] = useState<QuoteProformaItem[]>(() => {
    if (existingProforma && existingProforma.items.length > 0) {
      return existingProforma.items;
    }
    return [
      {
        id: `item_${Date.now()}_1`,
        concept: quoteRequest.title,
        quantity: 1,
        unit_price: 0,
        subtotal: 0,
      },
    ];
  });

  const [currency, setCurrency] = useState<'ARS' | 'USD'>(existingProforma?.currency as any || 'ARS');
  const [discountPct, setDiscountPct] = useState<number>(existingProforma?.discount_percentage || 0);
  const [taxPct, setTaxPct] = useState<number>(existingProforma?.tax_percentage || 0);
  const [estimatedDuration, setEstimatedDuration] = useState(
    existingProforma?.estimated_duration || '3 a 5 días hábiles'
  );
  const [validityDays, setValidityDays] = useState<number>(existingProforma?.validity_days || 30);
  const [paymentTerms, setPaymentTerms] = useState(
    existingProforma?.payment_terms || '50% anticipo al iniciar y 50% contra entrega. Transferencia bancaria o efectivo.'
  );
  const [notes, setNotes] = useState(
    existingProforma?.notes || 'Los valores expresados contemplan materiales de primera calidad y mano de obra especializada con garantía.'
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  // Calculation helpers
  const handleItemChange = (
    index: number,
    field: keyof QuoteProformaItem,
    value: string | number
  ) => {
    setItems((prev) => {
      const updated = [...prev];
      const target = { ...updated[index] };

      if (field === 'quantity') {
        const qty = Math.max(1, Number(value) || 1);
        target.quantity = qty;
        target.subtotal = qty * (target.unit_price || 0);
      } else if (field === 'unit_price') {
        const price = Math.max(0, Number(value) || 0);
        target.unit_price = price;
        target.subtotal = (target.quantity || 1) * price;
      } else if (field === 'concept') {
        target.concept = String(value);
      }

      updated[index] = target;
      return updated;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item_${Date.now()}_${prev.length + 1}`,
        concept: '',
        quantity: 1,
        unit_price: 0,
        subtotal: 0,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Financial calculations
  const subtotal = items.reduce((acc, it) => acc + (it.subtotal || 0), 0);
  const discountAmount = Math.round((subtotal * (discountPct || 0)) / 100);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableBase * (taxPct || 0)) / 100);
  const total = taxableBase + taxAmount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validate items
    const invalidItem = items.find((it) => !it.concept.trim());
    if (invalidItem) {
      setErrorMsg('Todos los ítems de la proforma deben tener un concepto o detalle descriptivo.');
      return;
    }

    if (total <= 0) {
      setErrorMsg('El monto total de la proforma debe ser mayor a cero.');
      return;
    }

    setIsSubmitting(true);

    const proformaPayload: Omit<QuoteProforma, 'id' | 'quote_request_id' | 'created_at'> = {
      items,
      subtotal,
      discount_percentage: discountPct > 0 ? discountPct : undefined,
      discount_amount: discountAmount > 0 ? discountAmount : undefined,
      tax_percentage: taxPct > 0 ? taxPct : undefined,
      tax_amount: taxAmount > 0 ? taxAmount : undefined,
      total,
      currency,
      estimated_duration: estimatedDuration.trim() || undefined,
      validity_days: validityDays || 30,
      payment_terms: paymentTerms.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    const res = answerQuoteRequestWithProforma(quoteRequest.id, proformaPayload);

    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Error al guardar y enviar la proforma.');
      return;
    }

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div
        className="relative w-full max-w-3xl rounded-3xl bg-[#0D1020] border border-white/10 p-5 sm:p-7 shadow-2xl text-white space-y-5 my-8 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pr-8 pb-3 border-b border-white/10">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6366F1]/20 via-[#7C3AED]/20 to-[#06B6D4]/20 border border-[#7C3AED]/40 flex items-center justify-center shrink-0 text-[#7C3AED]">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 font-mono">
              Emisión de Presupuesto Formal
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-white leading-tight">
              Responder con Proforma Oficial de Presupuesto
            </h3>
            <p className="text-xs text-white/60">
              Solicitud de <strong className="text-white">{quoteRequest.requester_name}</strong> • Servicio: {quoteRequest.title}
            </p>
          </div>
        </div>

        {/* Client Request Context Card */}
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
          <div className="flex items-center justify-between text-[11px] text-white/60">
            <span className="font-semibold text-white/80">Detalle del requerimiento del cliente:</span>
            <span className="font-mono text-purple-300">
              Prioridad: {quoteRequest.urgency === 'urgent' ? 'Urgente' : quoteRequest.urgency === 'high' ? 'Alta' : 'Normal'}
            </span>
          </div>
          <p className="text-white/80 leading-relaxed bg-black/30 p-2.5 rounded-xl border border-white/5 italic">
            "{quoteRequest.description}"
          </p>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-white/60 pt-1">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3 text-white/40" />
              <span>{quoteRequest.requester_name}</span>
            </div>
            <div className="flex items-center gap-1">
              <Mail className="w-3 h-3 text-white/40" />
              <span>{quoteRequest.requester_email}</span>
            </div>
            {quoteRequest.requester_phone && (
              <div className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-white/40" />
                <span>{quoteRequest.requester_phone}</span>
              </div>
            )}
            {quoteRequest.preferred_deadline && (
              <div className="flex items-center gap-1 text-amber-300">
                <Calendar className="w-3 h-3" />
                <span>Plazo deseado: {quoteRequest.preferred_deadline}</span>
              </div>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Proforma Form */}
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Section: Items Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-white font-bold flex items-center gap-1.5 text-xs">
                <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                Desglose de Ítems / Conceptos del Presupuesto
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-white/50">Moneda:</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as any)}
                  className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/15 text-white text-xs font-semibold focus:outline-none"
                >
                  <option value="ARS">ARS ($ Pesos Argentinos)</option>
                  <option value="USD">USD ($ Dólares)</option>
                </select>
              </div>
            </div>

            {/* Items Table */}
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-white/[0.02]">
              <div className="grid grid-cols-12 gap-2 p-3 bg-white/5 text-[11px] font-bold text-white/60 border-b border-white/10">
                <div className="col-span-6">Concepto / Descripción del servicio o material</div>
                <div className="col-span-2 text-center">Cant.</div>
                <div className="col-span-2 text-right">Unitario ({currency})</div>
                <div className="col-span-2 text-right">Subtotal</div>
              </div>

              <div className="divide-y divide-white/5">
                {items.map((it, idx) => (
                  <div key={it.id} className="grid grid-cols-12 gap-2 p-2.5 items-center hover:bg-white/[0.02] transition-colors">
                    {/* Concept */}
                    <div className="col-span-6 flex items-center gap-2">
                      <span className="text-white/30 text-[10px] font-mono">{idx + 1}.</span>
                      <input
                        type="text"
                        value={it.concept}
                        onChange={(e) => handleItemChange(idx, 'concept', e.target.value)}
                        placeholder="Ej: Mano de obra especializada, Mano de pintura látex, Honorarios..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-purple-400"
                        required
                      />
                    </div>

                    {/* Quantity */}
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={it.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                        className="w-full text-center px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-purple-400 font-mono"
                        required
                      />
                    </div>

                    {/* Unit Price */}
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={it.unit_price || ''}
                        onChange={(e) => handleItemChange(idx, 'unit_price', e.target.value)}
                        placeholder="0"
                        className="w-full text-right px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-purple-400 font-mono font-medium"
                        required
                      />
                    </div>

                    {/* Subtotal & Delete */}
                    <div className="col-span-2 flex items-center justify-end gap-2">
                      <span className="font-mono font-bold text-white text-xs">
                        ${it.subtotal.toLocaleString('es-AR')}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="p-1 rounded-md text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Eliminar concepto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add item button */}
              <div className="p-2.5 bg-white/[0.01] border-t border-white/5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={addItemRow}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Ítem o Concepto</span>
                </button>
                <span className="text-[11px] text-white/40">
                  {items.length} {items.length === 1 ? 'concepto' : 'conceptos'} en proforma
                </span>
              </div>
            </div>
          </div>

          {/* Financial Totals & Discounts Breakdown */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Discounts and Tax options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11.5px] text-white/70 flex items-center gap-1">
                    <Percent className="w-3 h-3 text-purple-400" />
                    Descuento Comercial (%):
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPct || ''}
                    onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                    placeholder="0%"
                    className="w-20 px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-right text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11.5px] text-white/70">
                    IVA / Impuestos (%):
                  </label>
                  <select
                    value={taxPct}
                    onChange={(e) => setTaxPct(Number(e.target.value))}
                    className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-right text-xs text-white focus:outline-none"
                  >
                    <option value={0}>0% (Exento / Consumidor Final)</option>
                    <option value={10.5}>10.5% (Tasa reducida)</option>
                    <option value={21}>21% (IVA General)</option>
                  </select>
                </div>
              </div>

              {/* Summary Table */}
              <div className="space-y-1.5 text-xs text-right border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-4">
                <div className="flex items-center justify-between text-white/60">
                  <span>Subtotal bruto:</span>
                  <span className="font-mono">${subtotal.toLocaleString('es-AR')}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>Descuento ({discountPct}%):</span>
                    <span className="font-mono">-${discountAmount.toLocaleString('es-AR')}</span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div className="flex items-center justify-between text-white/60">
                    <span>IVA ({taxPct}%):</span>
                    <span className="font-mono">+${taxAmount.toLocaleString('es-AR')}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-sm font-bold text-white">
                  <span>Total Proforma ({currency}):</span>
                  <span className="text-base text-purple-300 font-mono font-extrabold">
                    ${total.toLocaleString('es-AR')} {currency}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Execution Time, Validity and Payment Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-white font-semibold flex items-center gap-1.5 text-[11.5px]">
                <Clock className="w-3.5 h-3.5 text-purple-400" />
                Tiempo de ejecución estimado
              </label>
              <input
                type="text"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="Ej: 3 a 5 días hábiles, 2 semanas..."
                className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-purple-400"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-white font-semibold flex items-center gap-1.5 text-[11.5px]">
                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                Validez de esta cotización
              </label>
              <select
                value={validityDays}
                onChange={(e) => setValidityDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-purple-400"
              >
                <option value={7}>7 días corridos</option>
                <option value={15}>15 días corridos</option>
                <option value={30}>30 días corridos</option>
                <option value={45}>45 días corridos</option>
                <option value={60}>60 días corridos</option>
              </select>
            </div>
          </div>

          {/* Payment Terms */}
          <div className="space-y-1.5">
            <label className="block text-white font-semibold flex items-center gap-1.5 text-[11.5px]">
              <DollarSign className="w-3.5 h-3.5 text-purple-400" />
              Condiciones y formas de pago
            </label>
            <input
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="Ej: 50% anticipo al iniciar y 50% contra entrega. Acepta transferencia o efectivo."
              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-purple-400"
            />
          </div>

          {/* Technical Notes / Warranties */}
          <div className="space-y-1.5">
            <label className="block text-white font-semibold flex items-center gap-1.5 text-[11.5px]">
              <FileText className="w-3.5 h-3.5 text-purple-400" />
              Observaciones técnicas, alcance y garantías
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Aclaraciones sobre qué incluye y qué no incluye este presupuesto, condiciones del lugar, garantías ofrecidas..."
              rows={3}
              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-purple-400 leading-relaxed"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-medium transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold tracking-wide shadow-lg shadow-[#7C3AED]/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{existingProforma ? 'Actualizar Proforma' : 'Enviar Proforma al Cliente'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
