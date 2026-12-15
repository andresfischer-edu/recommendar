/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, QrCode, Download, ExternalLink } from 'lucide-react';
import { Person, Role, Place, RefProfession } from '../../types';

interface RoleQRCodeModalProps {
  person: Person;
  role?: Role & { place: Place; profession: RefProfession };
  isOpen: boolean;
  onClose: () => void;
  onNavigateToRecommend?: (url: string) => void;
}

export const RoleQRCodeModal: React.FC<RoleQRCodeModalProps> = ({
  person,
  role,
  isOpen,
  onClose,
  onNavigateToRecommend,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const recommendUrl = `${window.location.origin}/es/p/${person.slug}/recommend${
    role ? `?role=${role.id}` : ''
  }`;

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      QRCode.toCanvas(
        canvasRef.current,
        recommendUrl,
        {
          width: 260,
          margin: 2,
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        },
        (err) => {
          if (err) console.error(err);
        }
      );
    }
  }, [isOpen, recommendUrl]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(recommendUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleDownloadQR = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `qr-recomendar-${person.slug}${role ? `-${role.place.slug}` : ''}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in">
      <div className="relative w-full max-w-md p-6 rounded-3xl bg-[#131726]/90 border border-white/10 shadow-2xl backdrop-blur-2xl text-white">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED]">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">QR de Recomendación</h3>
            <p className="text-xs text-white/50">Escaneable por pacientes y clientes</p>
          </div>
        </div>

        {/* Professional Context Card */}
        <div className="p-3.5 mb-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
          <div className="font-semibold text-white">
            {person.first_name} {person.last_name}
          </div>
          {role && (
            <div className="text-white/50 mt-0.5">
              {role.profession.name_es} en <span className="text-[#7C3AED] font-medium">{role.place.name}</span>
            </div>
          )}
        </div>

        {/* QR Canvas */}
        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white shadow-inner mb-4">
          <canvas ref={canvasRef} className="rounded-lg" />
          <p className="text-[10px] text-slate-500 font-medium mt-2">
            Recommend.ar • Reputación Profesional Portátil
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-2 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-white/60 font-mono overflow-hidden">
            <span className="truncate flex-1 pl-1">{recommendUrl}</span>
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-sans text-xs font-semibold flex items-center gap-1 shrink-0 shadow-md"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={handleDownloadQR}
              className="w-full py-2.5 px-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar PNG
            </button>

            <button
              onClick={() => {
                onClose();
                if (onNavigateToRecommend) {
                  onNavigateToRecommend(recommendUrl);
                }
              }}
              className="w-full py-2.5 px-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir Formulario
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
