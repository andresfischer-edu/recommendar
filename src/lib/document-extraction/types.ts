/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side Document Extraction Types
 * Strict browser-only shared interfaces.
 */

export interface OCRBlock {
  text: string;
  confidence?: number;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface OCRResult {
  text: string;
  confidence?: number;
  blocks?: OCRBlock[];
}

export interface BarcodeResult {
  format: string; // 'QR_CODE' | 'PDF_417' | 'CODE_128' | etc.
  rawValue: string;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface Signatory {
  name?: string;
  role?: string;
  detectedSignature: boolean;
  source?: { type: 'ocr' | 'visual'; confidence?: number };
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface DigitalSignatureInfo {
  detected: boolean;
  visibleSignerName?: string;
  visibleSignerRole?: string;
}

export interface DNIData {
  documentType: 'dni_argentina';
  documentNumber?: string;
  surname?: string;
  givenNames?: string;
  fullName?: string;
  birthDate?: string;
  sex?: string;
  nationality?: string;
  taxId?: string;
  issueDate?: string;
  expiryDate?: string;
  otherFields?: Record<string, string>;
  crossCheckStatus?: 'match' | 'mismatch' | 'not_available';
}

export interface AcademicDocumentData {
  documentType: 'university_degree' | 'academic_certificate' | 'training_certificate' | 'unknown';
  institution?: string;
  faculty?: string;
  holderName?: string;
  holderDocument?: string;
  degree?: string;
  career?: string;
  issueDate?: string;
  location?: string;
  certificateNumber?: string;
  signatories?: Signatory[];
  additionalFields?: Record<string, string>;
}

export interface TrainingCertificateData {
  documentType: 'training_certificate';
  institution?: string;
  participantName?: string;
  participantDocument?: string;
  courseName?: string;
  durationHours?: number;
  issueDate?: string;
  certificateNumber?: string;
  signatories?: Signatory[];
  additionalFields?: Record<string, string>;
}

export type DocumentType =
  | 'dni_argentina'
  | 'university_degree'
  | 'academic_certificate'
  | 'training_certificate'
  | 'utility_bill'
  | 'other'
  | 'unknown';

export interface FieldEvaluation<T = any> {
  value: T;
  confidence: number;
  status: 'reliable' | 'doubtful' | 'discarded';
  warning?: string;
}

export interface DocumentExtractionResult {
  success: boolean;
  documentType: DocumentType;
  source: { type: 'image' | 'pdf'; pageCount?: number };
  extractedText: string;
  fields: Record<string, unknown>;
  evaluatedFields?: Record<string, FieldEvaluation>;
  barcodes?: BarcodeResult[];
  signatures?: Signatory[];
  digitalSignature?: DigitalSignatureInfo;
  confidence?: number;
  warnings?: string[];
  requiresManualReview: boolean;
}

export interface BrowserCapabilities {
  webWorkers: boolean;
  webAssembly: boolean;
  offscreenCanvas: boolean;
  barcodeDetector: boolean;
  canvasRenderingContext2D: boolean;
  createImageBitmap: boolean;
  isFullyCapable: boolean;
  unsupportedFeatures: string[];
}

export type ExtractionProgressStage =
  | 'idle'
  | 'loading'
  | 'detectingFormat'
  | 'extractingText'
  | 'searchingCodes'
  | 'analyzingSignatures'
  | 'completed'
  | 'error';

export interface ExtractionProgress {
  stage: ExtractionProgressStage;
  progressPercent: number; // 0 - 100
  statusMessage?: string;
}
