/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Copy,
  Check,
  QrCode,
  Download,
  Share2,
  ExternalLink,
  MessageCircle,
  Send,
  Linkedin,
  Twitter,
  Mail,
  Smartphone,
} from 'lucide-react';
import { Person } from '../../types';

interface ShareProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  person: Person;
}

export const ShareProfileModal: React.FC<ShareProfileModalProps> = ({
  isOpen,
  onClose,
  person,
}) => {
  const [activeTab, setActiveTab] = useState<'link_social' | 'qr'>('link_social');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const fullName = `${person.first_name} ${person.last_name}`;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://recommend.ar';
  const profileUrl = `${origin}/es/p/${person.slug}`;
  const shareText = `Te comparto el perfil profesional verificado de ${fullName} en Recommend.ar:`;

  // Draw QR code when on QR tab or when modal opens
  useEffect(() => {
    if (isOpen && canvasRef.current) {
      QRCode.toCanvas(
        canvasRef.current,
        profileUrl,
        {
          width: 240,
          margin: 2,
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        },
        (err) => {
          if (err) console.error('Error generating QR:', err);
        }
      );
    }
  }, [isOpen, profileUrl, activeTab]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      const textArea = document.createElement('textarea');
      textArea.value = profileUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Perfil de ${fullName}`,
          text: shareText,
          url: profileUrl,
        });
      } catch {
        // User cancelled or share failed
      }
    }
  };

  const handleDownloadQR = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `qr-perfil-${person.slug}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#131726] border border-white/15 rounded-3xl p-6 shadow-2xl space-y-5 text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-0.5 flex items-center justify-center">
              <div className="w-full h-full bg-[#131726] rounded-[10px] flex items-center justify-center">
                <Share2 className="w-4 h-4 text-[#7C3AED]" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Compartir Perfil</h3>
              <p className="text-[11px] text-white/50">{fullName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center p-1 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('link_social')}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'link_social'
                ? 'bg-gradient-to-r from-[#6366F1]/80 via-[#7C3AED]/80 to-[#06B6D4]/80 text-white shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Enlace y Redes</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'qr'
                ? 'bg-gradient-to-r from-[#6366F1]/80 via-[#7C3AED]/80 to-[#06B6D4]/80 text-white shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Código QR</span>
          </button>
        </div>

        {/* Tab 1: Link & Social Networks */}
        {activeTab === 'link_social' && (
          <div className="space-y-4">
            {/* Copy Link Input */}
            <div>
              <label className="text-xs font-medium text-white/70 block mb-1.5">
                Enlace Directo a tu Perfil
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={profileUrl}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-white text-xs font-mono truncate focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    copied
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            {/* Native Mobile Share if supported */}
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#7C3AED]" />
                <span>Compartir desde el menú de mi celular</span>
              </button>
            )}

            {/* Social Share Buttons */}
            <div>
              <label className="text-xs font-medium text-white/70 block mb-2">
                Enviar por Mensaje o Redes Sociales
              </label>
              <div className="grid grid-cols-2 gap-2">
                {/* WhatsApp */}
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `${shareText}\n${profileUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2 transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate">WhatsApp</span>
                </a>

                {/* Telegram */}
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(
                    profileUrl
                  )}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2.5 rounded-xl bg-sky-950/40 hover:bg-sky-900/50 border border-sky-500/30 text-sky-300 text-xs font-medium flex items-center gap-2 transition-all"
                >
                  <Send className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="truncate">Telegram</span>
                </a>

                {/* LinkedIn */}
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    profileUrl
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2.5 rounded-xl bg-blue-950/40 hover:bg-blue-900/50 border border-blue-500/30 text-blue-300 text-xs font-medium flex items-center gap-2 transition-all"
                >
                  <Linkedin className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="truncate">LinkedIn</span>
                </a>

                {/* Twitter / X */}
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                    profileUrl
                  )}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/15 text-white/90 text-xs font-medium flex items-center gap-2 transition-all"
                >
                  <Twitter className="w-4 h-4 text-white/80 shrink-0" />
                  <span className="truncate">X / Twitter</span>
                </a>
              </div>
            </div>

            {/* Email Share */}
            <div>
              <a
                href={`mailto:?subject=${encodeURIComponent(
                  `Perfil Profesional de ${fullName}`
                )}&body=${encodeURIComponent(`${shareText}\n\n${profileUrl}`)}`}
                className="w-full py-2 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 text-white/70 hover:text-white text-xs flex items-center justify-center gap-2 transition-all"
              >
                <Mail className="w-3.5 h-3.5 text-white/50" />
                <span>Enviar por Correo Electrónico</span>
              </a>
            </div>
          </div>
        )}

        {/* Tab 2: QR Code */}
        {activeTab === 'qr' && (
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-3 bg-white rounded-2xl shadow-xl">
              <canvas ref={canvasRef} className="rounded-lg" />
            </div>

            <p className="text-xs text-white/60 max-w-xs">
              Muestra este código para que colegas o clientes puedan escanearlo y acceder a tu perfil verificado al instante.
            </p>

            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={handleDownloadQR}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar Código QR (PNG)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10 cursor-pointer"
                title="Copiar enlace"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
