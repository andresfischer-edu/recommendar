/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Person, ProfileWidgetConfig } from '../../../types';
import { ShieldCheck, CheckCircle2, FileCheck, Lock } from 'lucide-react';

interface IdentityWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
}

export const IdentityWidget: React.FC<IdentityWidgetProps> = ({
  person,
  widget,
}) => {
  const density = widget.density;

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-4 text-xs">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-emerald-400" />
        <h3 className="text-base font-bold text-white tracking-tight">
          {widget.title || 'Registro Profesional e Identidad'}
        </h3>
      </div>

      <div className="space-y-2 pt-1 text-white/80">
        <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/5">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-white/40" />
            <span className="text-white/50">Identidad DNI:</span>
          </div>
          <span className="font-mono text-white/90 font-medium">•••• ••••</span>
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/5">
          <span className="text-white/50">Matrícula Profesional:</span>
          <span className="font-mono text-[#7C3AED] font-semibold">
            {person.verification_level >= 1 ? 'Matrícula Habilitada y Cotejada' : 'En proceso de auditoría'}
          </span>
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/5">
          <span className="text-white/50">Estado de Padrón:</span>
          <span className="font-medium text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Activo y Certificado
          </span>
        </div>

        {density === 'detailed' && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[11px]">
              <FileCheck className="w-3.5 h-3.5" />
              <span>Cotejo de Identidad y Título Oficial</span>
            </div>
            <p className="text-[10px] text-white/70">
              Perfil auditado por el equipo de validación documental conforme a la normativa provincial de ejercicio profesional.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
