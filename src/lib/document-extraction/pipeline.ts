/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side Document Extraction Pipeline Orchestrator
 * Coordinates format detection, digital PDF parsing, image preprocessing, Web Worker OCR,
 * barcode detection, deterministic classification, and domain extractors.
 */

import {
  DocumentExtractionResult,
  DocumentType,
  ExtractionProgress,
  ExtractionProgressStage,
  BarcodeResult,
  OCRResult,
  FieldEvaluation,
} from './types';
import { detectBrowserCapabilities } from './capabilities';
import { extractPDFTextLayer } from './pdf/textLayer';
import { rasterizePDFPage } from './pdf/rasterize';
import { preprocessImageForOCR } from './image/preprocess';
import { runClientOCR } from './image/ocr';
import { scanBarcodesFromCanvas } from './barcode/scan';
import { classifyDocument } from './classify';
import { extractArgentineDNI } from './extractors/dni-argentina';
import { extractAcademicDocument } from './extractors/academic-document';
import { extractTrainingCertificate } from './extractors/training-certificate';
import {
  FIELD_CONFIDENCE_THRESHOLD_LOW,
  FIELD_CONFIDENCE_THRESHOLD_HIGH,
  normalizePersonName,
} from './normalize';

export interface ExtractionPipelineOptions {
  expectedType?: DocumentType;
  declaredDni?: string;
  declaredFullName?: string;
  onProgress?: (progress: ExtractionProgress) => void;
  timeoutMs?: number;
}

export async function processDocumentClientSide(
  file: File | Blob,
  options: ExtractionPipelineOptions = {}
): Promise<DocumentExtractionResult> {
  const { expectedType, declaredDni, declaredFullName, onProgress, timeoutMs = 30000 } = options;

  const updateProgress = (stage: ExtractionProgressStage, pct: number, message?: string) => {
    onProgress?.({
      stage,
      progressPercent: pct,
      statusMessage: message,
    });
  };

  updateProgress('loading', 5, 'Comprobando capacidades del navegador...');

  // 1. Capabilities Check
  const capabilities = detectBrowserCapabilities();
  const warnings: string[] = [];
  let requiresManualReview = false;

  if (!capabilities.isFullyCapable) {
    requiresManualReview = true;
    warnings.push(
      `Navegador con soporte limitado (${capabilities.unsupportedFeatures.join(', ')}). Se requerirá revisión manual.`
    );
  }

  updateProgress('detectingFormat', 15, 'Detectando formato del archivo...');

  // 2. Format Detection
  const fileName = (file as File).name || '';
  const fileType = file.type || '';
  const isPDF = fileType.includes('pdf') || fileName.toLowerCase().endsWith('.pdf');

  let extractedText = '';
  let barcodes: BarcodeResult[] = [];
  let digitalSignature = undefined;
  let ocrResult: OCRResult = { text: '', confidence: 0, blocks: [] };
  let pageCount = 1;

  try {
    if (isPDF) {
      updateProgress('extractingText', 25, 'Analizando capa de texto nativo del PDF...');
      const pdfTextResult = await extractPDFTextLayer(file);
      pageCount = pdfTextResult.pageCount;
      digitalSignature = pdfTextResult.digitalSignature;

      if (pdfTextResult.isDigitalPDF && pdfTextResult.fullText.length > 50) {
        // Native digital PDF - no OCR needed!
        extractedText = pdfTextResult.fullText;
        ocrResult = {
          text: extractedText,
          confidence: 90, // Digital vector text has high baseline accuracy
          blocks: [],
        };
      } else {
        // Scanned PDF fallback - rasterize first page (and second page if available)
        updateProgress('extractingText', 35, 'PDF escaneado: renderizando páginas para OCR...');
        const pagesToRasterize = Math.min(pageCount, 2);

        for (let p = 1; p <= pagesToRasterize; p++) {
          const raster = await rasterizePDFPage(file, p, 2.0);
          try {
            // Scan barcodes on canvas
            const foundBarcodes = await scanBarcodesFromCanvas(raster.canvas);
            barcodes.push(...foundBarcodes);

            // Run OCR
            const ocr = await runClientOCR(
              raster.canvas,
              (pPct) => {
                const mapped = Math.round(35 + (pPct * 30) / 100);
                updateProgress('extractingText', mapped, `OCR página ${p} (${pPct}%)...`);
              },
              { timeoutMs }
            );

            extractedText += (extractedText ? '\n\n' : '') + ocr.text;
            if (!ocrResult.text) {
              ocrResult = ocr;
            }
          } finally {
            raster.dispose();
          }
        }
      }
    } else {
      // Image Flow (JPEG / PNG / WebP)
      updateProgress('extractingText', 25, 'Pre-procesando imagen (escala, contraste y grises)...');
      const preprocessed = await preprocessImageForOCR(file, { enhanceContrast: true });

      try {
        updateProgress('searchingCodes', 40, 'Buscando códigos de barra y QR...');
        barcodes = await scanBarcodesFromCanvas(preprocessed.canvas);

        updateProgress('extractingText', 55, 'Ejecutando reconocimiento de texto (OCR)...');
        ocrResult = await runClientOCR(
          preprocessed.canvas,
          (ocrPct) => {
            const mapped = Math.round(55 + (ocrPct * 30) / 100);
            updateProgress('extractingText', mapped, `Reconociendo caracteres (${ocrPct}%)...`);
          },
          { timeoutMs }
        );
        extractedText = ocrResult.text;
      } finally {
        preprocessed.dispose();
      }
    }
  } catch (err: any) {
    console.warn('[RECOMMEND.AR Pipeline] Extraction non-fatal error:', err?.message || err);
    warnings.push(`Fallo parcial durante extracción: ${err?.message || 'Error de procesamiento'}`);
    requiresManualReview = true;
  }

  updateProgress('analyzingSignatures', 88, 'Clasificando documento y evaluando campos...');

  // 3. Classification
  const classification = classifyDocument(extractedText, barcodes);
  const finalDocType = expectedType || classification.documentType;

  let fields: Record<string, any> = {};
  let evaluatedFields: Record<string, FieldEvaluation> = {};
  let signatures: any[] = [];
  let docConfidence = ocrResult.confidence || classification.confidence || 60;

  // 4. Dispatch to Specific Extractor
  if (finalDocType === 'dni_argentina') {
    const dniOut = extractArgentineDNI(ocrResult, barcodes, {
      declaredDni,
      declaredFullName,
    });
    fields = dniOut.data as any;
    evaluatedFields = dniOut.evaluatedFields;
    warnings.push(...dniOut.warnings);
    if (dniOut.requiresManualReview) requiresManualReview = true;
    docConfidence = dniOut.confidence;
  } else if (finalDocType === 'university_degree' || finalDocType === 'academic_certificate') {
    const acadOut = extractAcademicDocument(ocrResult, { declaredFullName });
    fields = acadOut.data as any;
    evaluatedFields = acadOut.evaluatedFields;
    signatures = acadOut.data.signatories || [];
    warnings.push(...acadOut.warnings);
    if (acadOut.requiresManualReview) requiresManualReview = true;
    docConfidence = acadOut.confidence;
  } else if (finalDocType === 'training_certificate') {
    const trainOut = extractTrainingCertificate(ocrResult, { declaredFullName });
    fields = trainOut.data as any;
    evaluatedFields = trainOut.evaluatedFields;
    signatures = trainOut.data.signatories || [];
    warnings.push(...trainOut.warnings);
    if (trainOut.requiresManualReview) requiresManualReview = true;
    docConfidence = trainOut.confidence;
  } else if (finalDocType === 'utility_bill') {
    // Basic utility bill heuristic: look for customer name and address
    let detectedName = '';
    const nameMatch = extractedText.match(/(?:TITULAR|CLIENTE|USUARIO|SR\.?|SRA\.?)[:\s]+([A-ZÁÉÍÓÚÑ\s]{4,35})/i);
    if (nameMatch) {
      detectedName = normalizePersonName(nameMatch[1]);
    }

    fields = {
      documentType: 'utility_bill',
      holderName: detectedName,
    };
    evaluatedFields = {
      holderName: {
        value: detectedName,
        confidence: detectedName ? 70 : 30,
        status: detectedName ? 'reliable' : 'doubtful',
      },
    };

    if (declaredFullName && detectedName) {
      const match = declaredFullName.toLowerCase().split(' ').some((w) =>
        detectedName.toLowerCase().includes(w)
      );
      if (!match) {
        warnings.push(
          `El titular de la factura ("${detectedName}") difiere del solicitante de la disputa.`
        );
      }
    }
  } else {
    fields = {
      rawSummary: extractedText.slice(0, 300),
    };
    requiresManualReview = true;
  }

  // 5. Confidence Evaluation at Document Level
  const evalList = Object.values(evaluatedFields);
  if (evalList.length > 0) {
    const discardedCount = evalList.filter((f) => f.status === 'discarded').length;
    if (discardedCount > evalList.length / 2) {
      requiresManualReview = true;
      warnings.push('Más del 50% de los campos del documento presentaron baja confianza.');
    }
  }

  if (docConfidence < FIELD_CONFIDENCE_THRESHOLD_LOW) {
    requiresManualReview = true;
    warnings.push(`Confianza promedio del documento baja (${docConfidence}%).`);
  }

  updateProgress('completed', 100, 'Procesamiento completado con éxito.');

  return {
    success: true,
    documentType: finalDocType,
    source: {
      type: isPDF ? 'pdf' : 'image',
      pageCount,
    },
    extractedText,
    fields,
    evaluatedFields,
    barcodes,
    signatures,
    digitalSignature,
    confidence: docConfidence,
    warnings: Array.from(new Set(warnings)),
    requiresManualReview,
  };
}
