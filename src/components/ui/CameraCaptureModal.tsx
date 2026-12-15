import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { dbg } from '../../lib/debugLog';

interface CameraCaptureModalProps {
  title?: string;
  onCapture: (file: File) => void;
  onClose: () => void;
}

/**
 * In-page camera capture. Opening the native camera app from an <input
 * capture> sends the tab to the background; Android Chrome often kills the
 * tab there and restores it with a full reload, losing the picked file.
 * Capturing from getUserMedia keeps the tab in the foreground, so the upload
 * always completes.
 */
export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({ title, onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (alive) setError('No se pudo acceder a la cámara. Revisá los permisos del navegador o usá Galería.');
      }
    };
    start();
    return () => {
      alive = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setError('La cámara todavía no está lista. Esperá un segundo e intentá de nuevo.');
      return;
    }
    setBusy(true);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setBusy(false);
      setError('No se pudo procesar la foto.');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setBusy(false);
        setError('No se pudo procesar la foto. Intentá de nuevo.');
        return;
      }
      const file = new File([blob], 'dni_capture.jpg', { type: 'image/jpeg' });
      dbg('capture:ok');
      onCapture(file);
      onClose();
    }, 'image/jpeg', 0.9);
  };

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#131726] border border-[#7C3AED]/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#7C3AED]" />
            <span className="text-white font-bold text-xs">{title || 'Sacar foto'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/50 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative aspect-[3/4] max-h-[55vh] rounded-2xl bg-black overflow-hidden">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            {busy && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-3">
            <p className="text-[11px] text-white/60 text-center">
              Encuadrá el documento adentro de la cámara y tocá Capturar.
            </p>
            {error && (
              <div className="w-full p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-[11px] text-center">
                {error}
              </div>
            )}
            <div className="flex items-center gap-3 w-full">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="flex-1 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white/80 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCapture}
                disabled={busy}
                className="flex-1 py-3 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Procesando...' : 'Capturar'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};