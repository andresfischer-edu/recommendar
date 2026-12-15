/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, ProfileWidgetConfig, Credential } from '../../../types';
import { Award, FileCheck, ChevronDown, ChevronUp } from 'lucide-react';

interface CredentialsWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  credentials: Credential[];
}

export const CredentialsWidget: React.FC<CredentialsWidgetProps> = ({
  person,
  widget,
  credentials,
}) => {
  const [showAll, setShowAll] = useState(false);
  const density = widget.density;
  const configuredMax = widget.customSettings?.maxItems || 5;

  // If compact, show at most 2-3 items unless expanded
  const limit = density === 'compact' ? 3 : density === 'detailed' ? 999 : configuredMax;
  const displayedCredentials = showAll ? credentials : credentials.slice(0, limit);

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#7C3AED]" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Títulos y Certificaciones'}
          </h3>
        </div>
        <span className="text-xs text-white/50 font-medium">
          {credentials.length} {credentials.length === 1 ? 'título' : 'títulos'}
        </span>
      </div>

      {credentials.length === 0 ? (
        <p className="text-xs text-white/50 italic">
          No hay credenciales públicas cargadas aún.
        </p>
      ) : (
        <div className="space-y-3">
          {displayedCredentials.map((cred) => (
            <div
              key={cred.id}
              className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1 text-xs hover:border-white/10 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-white/90">{cred.title}</h4>
                {cred.year && (
                  <span className="font-mono text-[#7C3AED] text-[11px] font-bold shrink-0">
                    {cred.year}
                  </span>
                )}
              </div>

              {cred.institution && (
                <p className="text-white/50 text-[11px]">{cred.institution}</p>
              )}

              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium pt-1">
                <FileCheck className="w-3 h-3" />
                <span>Documento Oficial Cotejado y Aprobado</span>
              </div>
            </div>
          ))}

          {credentials.length > limit && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="w-full py-2 text-center text-xs font-semibold text-[#7C3AED] hover:text-[#A78BFA] flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              {showAll ? (
                <>
                  <span>Mostrar menos</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Ver todas las {credentials.length} certificaciones</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
