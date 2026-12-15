/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Argentine National Identity Card (DNI) Extractor
 * Parses front & back images, PDF417 2D barcodes, and OCR text.
 * Performs deterministic cross-checks (PDF417 vs OCR and Extracted DNI vs Declared DNI).
 * NEVER compares or touches professional license numbers (matrícula).
 */

import { DNIData, OCRResult, BarcodeResult, FieldEvaluation } from '../types';
import {
  normalizeDocumentNumber,
  normalizePersonName,
  normalizeDate,
  evaluateFieldConfidence,
} from '../normalize';

export interface DNIExtractionOptions {
  declaredDni?: string;
  declaredFullName?: string;
}

export interface DNIExtractionOutput {
  data: DNIData;
  evaluatedFields: Record<string, FieldEvaluation>;
  confidence: number;
  warnings: string[];
  requiresManualReview: boolean;
}

/**
 * Parses raw text from Argentine DNI PDF417 2D Barcode.
 * Standard format separated by '@':
 * [0] Tramite/Control: 00000000000
 * [1] Apellido: PEREZ
 * [2] Nombres: JUAN CARLOS
 * [3] Sexo: M / F / X
 * [4] DNI: 30123456
 * [5] Ejemplar: A / B
 * [6] Fecha Nacimiento: DD/MM/YYYY or YYYYMMDD
 * [7] Fecha Emisión: DD/MM/YYYY or YYYYMMDD
 * [8] Cuil/Vencimiento/etc.
 */

// The CUIT/CUIL is an 11-digit number whose prefix identifies the holder type:
// 20/23/24 (physical persons) or 27 (legal entities). It usually appears on the
// back of the DNI, either in the PDF417 payload or printed next to "CUIL".
function findCuil(rawParts: string[]): string {
  for (const part of rawParts) {
    const digits = part.replace(/[\s.-]+/g, '');
    if (/^(20|23|24|27)\d{9}$/.test(digits)) {
      return digits;
    }
  }
  return '';
}
export function parseArgentineDniPdf417(raw: string): Partial<DNIData> | null {
  if (!raw || !raw.includes('@')) {
    return null;
  }

  const parts = raw.split('@').map((p) => p.trim());
  if (parts.length < 5) {
    return null;
  }

  let surname = '';
  let givenNames = '';
  let sex = '';
  let documentNumber = '';
  let birthDate = '';
  let issueDate = '';

  // Format A: Modern DNI (tramite @ apellido @ nombres @ sexo @ dni @ ejemplar @ f_nac @ f_emision)
  if (/^\d{7,8}$/.test(normalizeDocumentNumber(parts[4]))) {
    surname = parts[1];
    givenNames = parts[2];
    sex = parts[3].toUpperCase();
    documentNumber = normalizeDocumentNumber(parts[4]);
    birthDate = parts[6] ? normalizeDate(parts[6]) : '';
    issueDate = parts[7] ? normalizeDate(parts[7]) : '';
  }
  // Format B: Older format or variant (ejemplar @ apellido @ nombres @ dni @ sexo ...)
  else if (/^\d{7,8}$/.test(normalizeDocumentNumber(parts[3]))) {
    surname = parts[1];
    givenNames = parts[2];
    documentNumber = normalizeDocumentNumber(parts[3]);
    sex = parts[4]?.toUpperCase();
    birthDate = parts[5] ? normalizeDate(parts[5]) : '';
  } else {
    // Search any field containing a 7 or 8 digit number
    for (let i = 0; i < parts.length; i++) {
      const candidate = normalizeDocumentNumber(parts[i]);
      if (/^\d{7,8}$/.test(candidate)) {
        documentNumber = candidate;
        if (i >= 2) {
          surname = parts[i - 2];
          givenNames = parts[i - 1];
        }
        break;
      }
    }
  }

  if (!documentNumber && !surname) {
    return null;
  }

  const cleanSurname = normalizePersonName(surname);
  const cleanGivenNames = normalizePersonName(givenNames);
  const fullName = [cleanSurname, cleanGivenNames].filter(Boolean).join(', ');

  return {
    documentNumber,
    surname: cleanSurname,
    givenNames: cleanGivenNames,
    fullName,
    sex,
    birthDate,
    issueDate,
    taxId: findCuil(parts),
  };
}

/**
 * Extracts DNI information from OCR text and barcodes
 */
export function extractArgentineDNI(
  ocrResult: OCRResult,
  barcodes: BarcodeResult[] = [],
  options: DNIExtractionOptions = {}
): DNIExtractionOutput {
  const text = ocrResult.text || '';
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const warnings: string[] = [];

  let ocrDni = '';
  let ocrSurname = '';
  let ocrGivenNames = '';
  let ocrBirthDate = '';
  let ocrSex = '';
  let ocrNationality = 'ARGENTINA';
  let ocrIssueDate = '';
  let ocrExpiryDate = '';
  let ocrTaxId = '';

  // 1. Check PDF417 barcode first (from back of DNI)
  let barcodeDniData: Partial<DNIData> | null = null;
  const pdf417 = barcodes.find(
    (b) => b.format === 'PDF_417' || b.rawValue.includes('@')
  );

  if (pdf417) {
    barcodeDniData = parseArgentineDniPdf417(pdf417.rawValue);
  }

  // 2. OCR Extraction
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toUpperCase();

    // Look for DNI number pattern (e.g. "DOCUMENTO / DOCUMENT: 32.123.456" or standalone 7-8 digits)
    if (/(?:DOCUMENTO|DNI|NUMERO|N[°º]|DOC)\b/i.test(line)) {
      const match = line.match(/\b(\d{1,2}[\s.]?\d{3}[\s.]?\d{3})\b/);
      if (match) {
        ocrDni = normalizeDocumentNumber(match[1]);
      } else if (i + 1 < lines.length) {
        // Number may be on next line
        const nextMatch = lines[i + 1].match(/\b(\d{1,2}[\s.]?\d{3}[\s.]?\d{3})\b/);
        if (nextMatch) {
          ocrDni = normalizeDocumentNumber(nextMatch[1]);
        }
      }
    }

    // Look for Surname (APELLIDO / SURNAME)
    if (/(?:APELLIDO|SURNAME)\b/i.test(line)) {
      const rawVal = line.replace(/.*(?:APELLIDO|SURNAME)[:\s]*/i, '').trim();
      if (rawVal.length > 1) {
        ocrSurname = normalizePersonName(rawVal);
      } else if (i + 1 < lines.length) {
        ocrSurname = normalizePersonName(lines[i + 1]);
      }
    }

    // Look for Given names (NOMBRE / GIVEN NAMES)
    if (/(?:NOMBRE[S]?|GIVEN\s+NAMES)\b/i.test(line)) {
      const rawVal = line.replace(/.*(?:NOMBRE[S]?|GIVEN\s+NAMES)[:\s]*/i, '').trim();
      if (rawVal.length > 1) {
        ocrGivenNames = normalizePersonName(rawVal);
      } else if (i + 1 < lines.length) {
        ocrGivenNames = normalizePersonName(lines[i + 1]);
      }
    }

    // Look for Birth date (FECHA DE NACIMIENTO)
    if (/(?:NACIMIENTO|BIRTH|FECHA\s+DE\s+NAC)\b/i.test(line)) {
      const match = line.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
      if (match) {
        ocrBirthDate = normalizeDate(match[1]);
      } else if (i + 1 < lines.length) {
        const nextMatch = lines[i + 1].match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
        if (nextMatch) {
          ocrBirthDate = normalizeDate(nextMatch[1]);
        }
      }
    }

    // Look for Sex (SEXO: M / F / X)
    if (/(?:SEXO|SEX)\b/i.test(line)) {
      const sexMatch = line.match(/\b([MFX])\b/i);
      if (sexMatch) {
        ocrSex = sexMatch[1].toUpperCase();
      }
    }

    // Look for Expiry date (VENCIMIENTO)
    if (/(?:VENCIMIENTO|EXPIRY|VENCE)\b/i.test(line)) {
      const match = line.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
      if (match) {
        ocrExpiryDate = normalizeDate(match[1]);
      }
    }

    // Look for Issue date (EMISION)
    if (/(?:EMISI[OÓ]N|ISSUE)\b/i.test(line)) {
      const match = line.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
      if (match) {
        ocrIssueDate = normalizeDate(match[1]);
      }
    }

    // Look for CUIT / CUIL (usually printed on the back of the DNI)
    if (/(?:CUIL|CUIT)\b/i.test(line)) {
      const match =
        line.match(/\b(\d{2}[\s.\-]?\d{8}[\s.\-]?\d)\b/) ||
        line.match(/\b(\d{11})\b/);
      if (match) {
        ocrTaxId = match[1].replace(/[\s.\-]/g, '');
      } else if (i + 1 < lines.length) {
        const nextMatch = lines[i + 1].match(/\b(\d{11})\b/);
        if (nextMatch) ocrTaxId = nextMatch[1];
      }
    }
  }

  // Fallback: If no label matched DNI, search any isolated 7-8 digit sequence
  if (!ocrDni) {
    const standaloneMatch = text.match(/\b(\d{2}\.?\d{3}\.?\d{3})\b/);
    if (standaloneMatch) {
      ocrDni = normalizeDocumentNumber(standaloneMatch[1]);
    }
  }

  // 3. Merging PDF417 and OCR (PDF417 prioritized for precision)
  let crossCheckStatus: 'match' | 'mismatch' | 'not_available' = 'not_available';
  let requiresManualReview = false;

  const finalDocumentNumber = barcodeDniData?.documentNumber || ocrDni;
  const finalSurname = barcodeDniData?.surname || ocrSurname;
  const finalGivenNames = barcodeDniData?.givenNames || ocrGivenNames;
  const finalBirthDate = barcodeDniData?.birthDate || ocrBirthDate;
  const finalSex = barcodeDniData?.sex || ocrSex;
  const finalIssueDate = barcodeDniData?.issueDate || ocrIssueDate;
  const finalTaxId = barcodeDniData?.taxId || ocrTaxId;

  // Cross-check: OCR vs PDF417
  if (barcodeDniData?.documentNumber && ocrDni) {
    if (barcodeDniData.documentNumber === ocrDni) {
      crossCheckStatus = 'match';
    } else {
      crossCheckStatus = 'mismatch';
      requiresManualReview = true;
      warnings.push(
        `Discrepancia entre el código de barras PDF417 (${barcodeDniData.documentNumber}) y el texto impreso en el DNI (${ocrDni}). Requiere revisión manual.`
      );
    }
  } else if (options.declaredDni && finalDocumentNumber) {
    const cleanDeclared = normalizeDocumentNumber(options.declaredDni);
    if (cleanDeclared === finalDocumentNumber) {
      crossCheckStatus = 'match';
    } else if (cleanDeclared) {
      crossCheckStatus = 'mismatch';
    }
  }

  // Cross-check: Extracted DNI vs User Declared DNI
  if (options.declaredDni && finalDocumentNumber) {
    const cleanDeclared = normalizeDocumentNumber(options.declaredDni);
    if (cleanDeclared && cleanDeclared !== finalDocumentNumber) {
      warnings.push(
        `El DNI que leímos del documento (${finalDocumentNumber}) no coincide con el número declarado (${cleanDeclared}). Revisá antes de confirmar.`
      );
      requiresManualReview = true;
    }
  }

  // Confidence calculation
  const baseConfidence = barcodeDniData ? 95 : ocrResult.confidence || 70;
  const dniConfidence = barcodeDniData?.documentNumber ? 98 : finalDocumentNumber ? (ocrResult.confidence || 75) : 30;
  const surnameConfidence = barcodeDniData?.surname ? 95 : finalSurname ? (ocrResult.confidence || 70) : 40;
  const nameConfidence = barcodeDniData?.givenNames ? 95 : finalGivenNames ? (ocrResult.confidence || 70) : 40;

  // Evaluate fields using centralized rules
  const evaluatedFields: Record<string, FieldEvaluation> = {
    documentNumber: evaluateFieldConfidence(finalDocumentNumber, dniConfidence, 'Número de DNI'),
    surname: evaluateFieldConfidence(finalSurname, surnameConfidence, 'Apellido'),
    givenNames: evaluateFieldConfidence(finalGivenNames, nameConfidence, 'Nombres'),
    birthDate: evaluateFieldConfidence(finalBirthDate, barcodeDniData?.birthDate ? 95 : 60, 'Fecha de Nacimiento'),
    sex: evaluateFieldConfidence(finalSex, barcodeDniData?.sex ? 95 : 65, 'Sexo'),
    taxId: evaluateFieldConfidence(finalTaxId, barcodeDniData?.taxId ? 95 : 70, 'CUIT / CUIL'),
    issueDate: evaluateFieldConfidence(finalIssueDate, barcodeDniData?.issueDate ? 90 : 55, 'Fecha de Emisión'),
    expiryDate: evaluateFieldConfidence(ocrExpiryDate, 60, 'Fecha de Vencimiento'),
  };

  // Check if average confidence or discarded count triggers manual review
  if (dniConfidence < 50 || !finalDocumentNumber) {
    requiresManualReview = true;
    warnings.push('No se pudo identificar con certeza el número de documento.');
  }

  const fullName = [finalSurname, finalGivenNames].filter(Boolean).join(', ');

  const data: DNIData = {
    documentType: 'dni_argentina',
    documentNumber: evaluatedFields.documentNumber.status !== 'discarded' ? finalDocumentNumber : '',
    surname: evaluatedFields.surname.status !== 'discarded' ? finalSurname : '',
    givenNames: evaluatedFields.givenNames.status !== 'discarded' ? finalGivenNames : '',
    fullName,
    birthDate: evaluatedFields.birthDate.status !== 'discarded' ? finalBirthDate : '',
    sex: evaluatedFields.sex.status !== 'discarded' ? finalSex : '',
    nationality: ocrNationality,
    taxId: evaluatedFields.taxId.status !== 'discarded' ? finalTaxId : '',
    issueDate: evaluatedFields.issueDate.status !== 'discarded' ? finalIssueDate : '',
    expiryDate: evaluatedFields.expiryDate.status !== 'discarded' ? ocrExpiryDate : '',
    crossCheckStatus,
  };

  return {
    data,
    evaluatedFields,
    confidence: baseConfidence,
    warnings,
    requiresManualReview,
  };
}
