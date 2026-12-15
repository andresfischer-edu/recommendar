/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Person, ProfileWidgetConfig } from '../../../types';
import {
  Phone,
  MessageCircle,
  Download,
  ChevronRight,
  Lock,
  Linkedin,
  Instagram,
  Globe,
  Share2,
} from 'lucide-react';

interface ContactWidgetProps {
  person: Person;
  widget: ProfileWidgetConfig;
  isRegistered: boolean;
  onRevealPhone: () => void;
  onDownloadVCard: () => void;
}

export const ContactWidget: React.FC<ContactWidgetProps> = ({
  person,
  widget,
  isRegistered,
  onRevealPhone,
  onDownloadVCard,
}) => {
  const density = widget.density;
  const publicPhones = person.phones?.filter((p) => p.is_public) || [];

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-[#131726]/60 border border-white/10 shadow-xl backdrop-blur-md relative overflow-hidden space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Phone className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-white tracking-tight">
            {widget.title || 'Canales de Contacto'}
          </h3>
        </div>
      </div>

      {/* vCard download banner */}
      <button
        type="button"
        onClick={onDownloadVCard}
        className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-[#6366F1]/15 via-[#7C3AED]/15 to-[#06B6D4]/15 hover:from-[#6366F1]/25 hover:via-[#7C3AED]/25 hover:to-[#06B6D4]/25 border border-[#7C3AED]/30 text-white transition-all text-left cursor-pointer group shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#7C3AED]/20 text-[#7C3AED] border border-[#7C3AED]/30 group-hover:scale-105 transition-transform">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-xs text-white">
              <span>Guardar en el Teléfono</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono uppercase bg-[#7C3AED]/30 text-[#A78BFA]">
                .vcf
              </span>
            </div>
            <span className="text-[10px] text-white/60 block mt-0.5">
              Descarga la tarjeta para tu agenda de contactos
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#7C3AED] group-hover:translate-x-0.5 transition-transform shrink-0" />
      </button>

      {/* Phones List */}
      <div className="space-y-2 pt-1">
        {publicPhones.map((phone, idx) => {
          if (!isRegistered) {
            return (
              <button
                key={idx}
                type="button"
                onClick={onRevealPhone}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-amber-500/20 text-white transition-all text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-mono text-xs text-white/50 tracking-wider">
                      +54 9 376 ••••-••••
                    </span>
                    <span className="block text-[10px] text-amber-300 font-medium group-hover:underline">
                      Ver Teléfono / WhatsApp (Requiere Registro)
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-white/40 uppercase font-semibold">
                  {phone.type}
                </span>
              </button>
            );
          }

          return (
            <a
              key={idx}
              href={`https://wa.me/${phone.number.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-white transition-colors"
            >
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-mono text-xs">{phone.number}</span>
              </div>
              <span className="text-[10px] text-white/40 uppercase font-semibold">
                {phone.type}
              </span>
            </a>
          );
        })}

        {/* Social Links */}
        {person.social_links?.linkedin && (
          <a
            href={person.social_links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-white/80 transition-colors"
          >
            <Linkedin className="w-3.5 h-3.5 text-[#6366F1]" />
            <span>LinkedIn Profesional</span>
          </a>
        )}

        {person.social_links?.instagram && (
          <a
            href={person.social_links.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-white/80 transition-colors"
          >
            <Instagram className="w-3.5 h-3.5 text-[#06B6D4]" />
            <span>Instagram</span>
          </a>
        )}

        {person.social_links?.website && (
          <a
            href={person.social_links.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-white/80 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sitio Web Oficial</span>
          </a>
        )}
      </div>
    </div>
  );
};
