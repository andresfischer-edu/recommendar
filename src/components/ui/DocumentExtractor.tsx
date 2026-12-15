/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — DocumentExtractor Visual Component
 * Provides Drag & Drop, animated stages progress, structured fields review,
 * confidence badges, cross-check warning alerts, and non-blocking continuation.
 */

import React, { useRef } from 'react';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  Check,
  ShieldCheck,
  QrCode,
  PenTool,
  Info,
  X,
  FileCheck,
} from 'lucide-react';
import { DocumentExtractorRoot } from '../headless/DocumentExtractor';
import {
  DocumentExtractionResult,
  DocumentType,
  ExtractionProgressStage,
  FieldEvaluation,
} from '../../lib/document-extraction';

export interface DocumentExtractorProps {
  label?: string;
  description?: string;
  expectedType?: DocumentType;
  declaredDni?: string;
  declaredFullName?: string;
  accept?: string;
  maxSizeBytes?: number; // default 5MB
  onConfirmed?: (result: DocumentExtractionResult, file: File) => void;
  onSkip?: () => void;
  className?: string;
}

export const DocumentExtractor: React.FC<DocumentExtractorProps> = ({
  label = 'Subir y Analizar Documento',
  description = 'Autocompleta los datos automáticamente en tu dispositivo sin enviar información a servidores externos.',
  expectedType,
  declaredDni,
  declaredFullName,
  accept = 'image/jpeg,image/png,image/webp,application/pdf',
  maxSizeBytes = 5 * 1024 * 1024,
  onConfirmed,
  onSkip,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getStageLabel = (stage: ExtractionProgressStage): string => {
    switch (stage) {
      case 'loading':
        return 'Iniciando entorno de análisis...';
      case 'detectingFormat':
        return 'Detectando formato del documento...';
      case 'extractingText':
        return 'Extrayendo texto (OCR y capas nativas)...';
      case 'searchingCodes':
        return 'Buscando códigos QR y PDF417...';
      case 'analyzingSignatures':
        return 'Analizando firmas y estructura...';
      case 'completed':
        return 'Análisis completado.';
      case 'error':
        return 'Error en el procesamiento.';
      default:
        return 'Procesando...';
    }
  };

  return (
    <DocumentExtractorRoot
      expectedType={expectedType}
      declaredDni={declaredDni}
      declaredFullName={declaredFullName}
      onExtractionConfirmed={(res) => {
        if (fileInputRef.current?.files?.[0]) {
          onConfirmed?.(res, fileInputRef.current.files[0]);
        }
      }}
    >
      {({
        state,
        file,
        progress,
        result,
        error,
        isProcessing,
        processFile,
        reset,
        confirmResult,
        retry,
      }) => {
        const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          const selected = e.target.files?.[0];
          if (selected) {
            if (selected.size > maxSizeBytes) {
              alert(`El archivo excede el tamaño máximo permitido (${Math.round(maxSizeBytes / (1024 * 1024))}MB).`);
              return;
            }
            processFile(selected);
          }
        };

        const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          e.stopPropagation();
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) {
            if (dropped.size > maxSizeBytes) {
              alert(`El archivo excede el tamaño máximo (${Math.round(maxSizeBytes / (1024 * 1024))}MB).`);
              return;
            }
            processFile(dropped);
          }
        };

        const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          e.stopPropagation();
        };

        return (
          <div className={`p-5 rounded-3xl bg-[#131726]/80 border border-white/10 backdrop-blur-md space-y-4 ${className}`}>
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-purple-500/10 text-[#7C3AED] border border-purple-500/20">
                    <FileCheck className="w-4 h-4" />
                  </span>
                  <h4 className="text-sm font-bold text-white">{label}</h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    100% Client-Side
                  </span>
                </div>
                <p className="text-xs text-white/50">{description}</p>
              </div>

              {state !== 'idle' && (
                <button
                  type="button"
                  onClick={reset}
                  className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  title="Reiniciar y subir otro"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Hidden Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="hidden"
            />

            {/* IDLE STATE: DROPZONE */}
            {state === 'idle' && (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className="group border-2 border-dashed border-white/15 hover:border-[#7C3AED]/50 hover:bg-white/[0.02] p-6 rounded-2xl flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 group-hover:text-[#7C3AED] group-hover:scale-110 transition-all">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-white">
                    Arrastrá tu archivo acá o <span className="text-[#7C3AED] underline">explorá en tu equipo</span>
                  </p>
                  <p className="text-[11px] text-white/40">
                    PDF, JPG, PNG o WebP (hasta {Math.round(maxSizeBytes / (1024 * 1024))}MB)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-white/40 font-mono pt-1">
                  <span>• Autocompletado inteligente</span>
                  <span>• Extracción sin servidores</span>
                  <span>• Datos privados</span>
                </div>
              </div>
            )}

            {/* PROCESSING STATE: PROGRESS BAR */}
            {isProcessing && (
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4 animate-in fade-in">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-white/80">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#7C3AED]" />
                    <span className="font-semibold">{getStageLabel(progress.stage)}</span>
                  </div>
                  <span className="font-mono text-white/60 font-semibold">{progress.progressPercent}%</span>
                </div>

                {/* Progress bar track */}
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] transition-all duration-300 ease-out"
                    style={{ width: `${Math.max(5, progress.progressPercent)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-white/40">
                  <span>{progress.statusMessage || 'Procesando en tu navegador...'}</span>
                  <span>{file?.name}</span>
                </div>
              </div>
            )}

            {/* REVIEW STATE: EXTRACTED FIELDS PREVIEW */}
            {state === 'review' && result && (
              <div className="space-y-4 animate-in fade-in">
                {/* Status and warnings alert */}
                {result.warnings && result.warnings.length > 0 ? (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-amber-400">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Atención para revisión</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-300/80">
                      {result.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Datos extraídos con alta confianza. Verificá los campos a continuación.</span>
                  </div>
                )}

                {/* Document details box */}
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white/90">Tipo Detectado:</span>
                      <span className="font-mono text-purple-300 px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30">
                        {result.documentType}
                      </span>
                    </div>
                    <span className="text-[11px] text-white/40 font-mono">
                      Confianza: {result.confidence || 0}%
                    </span>
                  </div>

                  {/* Evaluated Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {result.evaluatedFields &&
                      Object.entries(result.evaluatedFields).map(([key, f]) => {
                        const field = f as FieldEvaluation;
                        if (!field.value && field.status === 'discarded') return null;

                        const isHigh = field.status === 'reliable';
                        const isDoubtful = field.status === 'doubtful';

                        return (
                          <div
                            key={key}
                            className={`p-2.5 rounded-xl border ${
                              isHigh
                                ? 'bg-white/[0.02] border-white/10'
                                : 'bg-amber-500/[0.04] border-amber-500/30'
                            } space-y-0.5`}
                          >
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-white/50 uppercase font-mono tracking-wider">{key}</span>
                              <span
                                className={`font-mono text-[9px] px-1.5 py-0.2 rounded ${
                                  isHigh
                                    ? 'text-emerald-400 bg-emerald-500/10'
                                    : 'text-amber-400 bg-amber-500/10'
                                }`}
                              >
                                {field.confidence}%
                              </span>
                            </div>
                            <p className="font-semibold text-white truncate">
                              {String(field.value || '(vacío)')}
                            </p>
                            {field.warning && (
                              <p className="text-[10px] text-amber-400/80">{field.warning}</p>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {/* Barcodes / QR badges if found */}
                  {result.barcodes && result.barcodes.length > 0 && (
                    <div className="pt-2 border-t border-white/10 flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] text-white/50 flex items-center gap-1">
                        <QrCode className="w-3.5 h-3.5" /> Códigos detectados:
                      </span>
                      {result.barcodes.map((b, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/70"
                        >
                          {b.format}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Digital Signature info */}
                  {result.digitalSignature?.detected && (
                    <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-[11px] text-cyan-300">
                      <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>
                        Firma digital embebida detectada{' '}
                        {result.digitalSignature.visibleSignerName &&
                          `(${result.digitalSignature.visibleSignerName})`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current?.files?.[0]) {
                        onConfirmed?.(result, fileInputRef.current.files[0]);
                      }
                      confirmResult();
                    }}
                    className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirmar y Autocompletar Formulario</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSkip?.();
                    }}
                    className="py-2.5 px-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    Continuar sin autocompletar
                  </button>
                </div>
              </div>
            )}

            {/* ERROR STATE */}
            {state === 'error' && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-3">
                <div className="flex items-center gap-2 font-semibold text-rose-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>No se pudo procesar el documento automáticamente</span>
                </div>
                <p className="text-[11px] text-rose-300/80">
                  {error || 'El archivo no contiene texto legible o el navegador no cuenta con soporte completo.'}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={retry}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Intentar nuevamente
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSkip?.();
                      reset();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    Continuar sin autocompletar
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      }}
    </DocumentExtractorRoot>
  );
};
