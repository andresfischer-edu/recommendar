/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Headless DocumentExtractor Root
 * Manages extraction lifecycle state machine (idle -> loading -> processing -> review -> confirmed -> error)
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  DocumentExtractorRootProps,
  DocumentExtractorSlots,
  ExtractorMachineState,
} from './types';
import {
  DocumentExtractionResult,
  ExtractionProgress,
  processDocumentClientSide,
} from '../../../lib/document-extraction';

export const DocumentExtractorRoot: React.FC<DocumentExtractorRootProps> = ({
  expectedType,
  declaredDni,
  declaredFullName,
  onExtractionComplete,
  onExtractionConfirmed,
  children,
}) => {
  const [state, setState] = useState<ExtractorMachineState>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<ExtractionProgress>({
    stage: 'idle',
    progressPercent: 0,
  });
  const [result, setResult] = useState<DocumentExtractionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lastFileRef = useRef<File | null>(null);

  const processFile = useCallback(
    async (selectedFile: File) => {
      setFile(selectedFile);
      lastFileRef.current = selectedFile;
      setError(null);
      setState('loading');
      setProgress({
        stage: 'loading',
        progressPercent: 5,
        statusMessage: 'Iniciando análisis...',
      });

      try {
        setState('processing');
        const extractionResult = await processDocumentClientSide(selectedFile, {
          expectedType,
          declaredDni,
          declaredFullName,
          onProgress: (prog) => {
            setProgress(prog);
          },
        });

        setResult(extractionResult);
        setState('review');
        onExtractionComplete?.(extractionResult);
      } catch (err: any) {
        console.error('[DocumentExtractorRoot] Processing failure:', err);
        setError(err?.message || 'Error al procesar el documento');
        setState('error');
      }
    },
    [expectedType, declaredDni, declaredFullName, onExtractionComplete]
  );

  const confirmResult = useCallback(() => {
    if (result) {
      setState('confirmed');
      onExtractionConfirmed?.(result);
    }
  }, [result, onExtractionConfirmed]);

  const reset = useCallback(() => {
    setState('idle');
    setFile(null);
    setResult(null);
    setError(null);
    setProgress({ stage: 'idle', progressPercent: 0 });
    lastFileRef.current = null;
  }, []);

  const retry = useCallback(() => {
    if (lastFileRef.current) {
      processFile(lastFileRef.current);
    } else {
      reset();
    }
  }, [processFile, reset]);

  const slots: DocumentExtractorSlots = {
    state,
    file,
    progress,
    result,
    error,
    isProcessing: state === 'loading' || state === 'processing',
    processFile,
    reset,
    confirmResult,
    retry,
  };

  return <>{children(slots)}</>;
};
