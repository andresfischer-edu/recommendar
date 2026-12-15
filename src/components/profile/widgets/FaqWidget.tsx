/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, ProfileWidgetConfig } from '../../../types';
import { HelpCircle, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';

interface FaqWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  isEditMode?: boolean;
  onUpdateSettings?: (settings: Record<string, any>) => void;
}

export const FaqWidget: React.FC<FaqWidgetProps> = ({
  person,
  widget,
  isEditMode,
  onUpdateSettings,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const defaultItems = [
    {
      q: '¿Cómo es la modalidad de la primera consulta?',
      a: 'Consiste en una evaluación inicial integral, análisis de antecedentes médicos y formulación de un plan de tratamiento adaptado a cada persona.',
    },
    {
      q: '¿Atiende por obras sociales o en forma particular?',
      a: 'Se atienden las obras sociales y convenios listados en cada consultorio. En modalidad particular se emite factura electrónica para reintegro.',
    },
    {
      q: '¿Realiza consultas online o por videollamada?',
      a: 'Sí, para consultas de seguimiento y orientación clínica previa coordinación de horario.',
    },
  ];

  const faqItems = widget.customSettings?.faqItems || defaultItems;

  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim() || !newA.trim()) return;
    const updated = [...faqItems, { q: newQ.trim(), a: newA.trim() }];
    onUpdateSettings?.({
      ...widget.customSettings,
      faqItems: updated,
    });
    setNewQ('');
    setNewA('');
    setIsAdding(false);
  };

  const handleDeleteFaq = (index: number) => {
    const updated = faqItems.filter((_, i) => i !== index);
    onUpdateSettings?.({
      ...widget.customSettings,
      faqItems: updated,
    });
  };

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#7C3AED]" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Preguntas Frecuentes'}
          </h3>
        </div>

        {isEditMode && !isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 border border-[#7C3AED]/40 text-[#A78BFA] text-xs font-semibold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar Pregunta</span>
          </button>
        )}
      </div>

      {/* Add New FAQ Form when in edit mode */}
      {isAdding && isEditMode && (
        <form
          onSubmit={handleAddFaq}
          className="p-4 rounded-2xl bg-white/[0.04] border border-[#7C3AED]/30 space-y-3 animate-fadeIn"
        >
          <span className="font-semibold text-white block">Nueva Pregunta Frecuente</span>
          <input
            type="text"
            placeholder="Pregunta (ej: ¿Cuáles son las vías para cancelar un turno?)"
            value={newQ}
            onChange={(e) => setNewQ(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-[#7C3AED]"
          />
          <textarea
            placeholder="Respuesta explicativa..."
            rows={2}
            value={newA}
            onChange={(e) => setNewA(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-[#7C3AED]"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-xs cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* FAQ Accordion List */}
      <div className="space-y-2">
        {faqItems.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl bg-white/[0.03] border border-white/5 overflow-hidden transition-colors"
            >
              <div className="flex items-center justify-between p-3.5 cursor-pointer select-none" onClick={() => handleToggle(idx)}>
                <span className="font-semibold text-white/90 text-xs pr-2">
                  {item.q}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFaq(idx);
                      }}
                      className="p-1 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                      title="Eliminar pregunta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#7C3AED]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/40" />
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 text-white/70 leading-relaxed border-t border-white/5 text-[11px] animate-fadeIn">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
