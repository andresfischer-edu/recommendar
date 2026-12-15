/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Headless DocumentExtractor State Machine Types
 */

import React from 'react';
import { DocumentExtractionResult, ExtractionProgress, DocumentType } from '../../../lib/document-extraction';

export type ExtractorMachineState =
  | 'idle'
  | 'loading'
  | 'processing'
  | 'review'
  | 'confirmed'
  | 'error';

export interface DocumentExtractorSlots {
  state: ExtractorMachineState;
  file: File | null;
  progress: ExtractionProgress;
  result: DocumentExtractionResult | null;
  error: string | null;
  isProcessing: boolean;
  processFile: (file: File) => Promise<void>;
  reset: () => void;
  confirmResult: () => void;
  retry: () => void;
}

export interface DocumentExtractorRootProps {
  expectedType?: DocumentType;
  declaredDni?: string;
  declaredFullName?: string;
  onExtractionComplete?: (result: DocumentExtractionResult) => void;
  onExtractionConfirmed?: (result: DocumentExtractionResult) => void;
  children: (slots: DocumentExtractorSlots) => React.ReactNode;
}
