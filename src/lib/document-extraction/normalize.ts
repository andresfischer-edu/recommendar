/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Document Normalization & Confidence Evaluation
 * Centralizes thresholds and data cleaning rules.
 */

import { FieldEvaluation } from './types';

// ==============================================================================
// CONFIDENCE THRESHOLDS — CENTRALIZED SPECIFICATION
// ==============================================================================
export const FIELD_CONFIDENCE_THRESHOLD_HIGH = 65;
export const FIELD_CONFIDENCE_THRESHOLD_LOW = 50;

/**
 * Evaluates field confidence against strict system rules:
 * - >= 65: Reliable (prefilled, no warning)
 * - 50..64: Doubtful (prefilled, marked visually, warning added)
 * - < 50: Discarded (not prefilled, left empty for manual typing)
 */
export function evaluateFieldConfidence<T>(
  value: T,
  confidence: number,
  fieldName: string
): FieldEvaluation<T> {
  const normalizedConf = Math.min(100, Math.max(0, Math.round(confidence)));

  if (normalizedConf >= FIELD_CONFIDENCE_THRESHOLD_HIGH) {
    return {
      value,
      confidence: normalizedConf,
      status: 'reliable',
    };
  }

  if (normalizedConf >= FIELD_CONFIDENCE_THRESHOLD_LOW) {
    return {
      value,
      confidence: normalizedConf,
      status: 'doubtful',
      warning: `Campo '${fieldName}' con baja confianza (${normalizedConf}%). Se sugiere revisar.`,
    };
  }

  return {
    value: '' as unknown as T,
    confidence: normalizedConf,
    status: 'discarded',
    warning: `Campo '${fieldName}' descartado por baja legibilidad (${normalizedConf}%).`,
  };
}

/**
 * Normalizes document numbers (DNI / CUIT / LC / LE):
 * - Fixes typical OCR ambiguities in digit sequences (O->0, I/l->1, S->5, B->8)
 * - Removes periods, commas, spaces, dashes
 */
export function normalizeDocumentNumber(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.trim();

  // Strip label prefixes if present (e.g. "DNI N°", "DNI:", "DOCUMENTO:")
  cleaned = cleaned.replace(/^(?:DNI|DOCUMENTO|DOC|N|NO|N°|NUMERO)[:\s.]*/i, '');

  // Replace common OCR number confusions
  cleaned = cleaned
    .replace(/[oO]/g, '0')
    .replace(/[iIl|]/g, '1')
    .replace(/[sS]/g, '5')
    .replace(/[bB]/g, '8');

  // Keep only digits
  const digits = cleaned.replace(/\D/g, '');

  // Argentine DNI is usually 7 or 8 digits (older IDs may be 6, CUILs are 11)
  if (digits.length >= 7 && digits.length <= 8) {
    return digits;
  }
  if (digits.length === 11) {
    // CUIL/CUIT: extract the inner 8 digits if formatted as 20-XXXXXXXX-X
    return digits.slice(2, 10);
  }

  return digits;
}

/**
 * Normalizes Argentine personal names:
 * - Removes honorifics, titles (Dr., Lic., Abog., Prof.)
 * - Cleans spurious punctuation from OCR noise
 * - Normalizes spacing and capitalization to Title Case
 */
export function normalizePersonName(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.trim();

  // Remove common prefixes
  cleaned = cleaned.replace(
    /^(?:DR|DRA|LIC|PROF|ABOG|ING|SR|SRA|DON|DOÑA|ESTUDIANTE|ALUMNO|GRADUADO|TITULAR)[:.\s]+/i,
    ''
  );

  // Remove non-name characters (keep accents, ñ, ü, apostrophes, hyphens)
  cleaned = cleaned.replace(/[^\p{L}\s'-]/gu, ' ');

  // Collapse whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  // Title Case
  return cleaned
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Month names mapping for Spanish dates
 */
const MONTH_MAP: Record<string, string> = {
  enero: '01',
  feb: '02',
  febrero: '02',
  mar: '03',
  marzo: '03',
  abr: '04',
  abril: '04',
  may: '05',
  mayo: '05',
  jun: '06',
  junio: '06',
  jul: '07',
  julio: '07',
  ago: '08',
  agosto: '08',
  sep: '09',
  sept: '09',
  septiembre: '09',
  setiembre: '09',
  oct: '10',
  octubre: '10',
  nov: '11',
  noviembre: '11',
  dic: '12',
  diciembre: '12',
};

/**
 * Normalizes dates to ISO YYYY-MM-DD format:
 * Handles:
 * - DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
 * - "14 de Mayo de 2018"
 * - YYYYMMDD (typical in Argentine PDF417 codes)
 */
export function normalizeDate(raw: string): string {
  if (!raw) return '';
  const cleaned = raw.trim();

  // Pattern: Argentine PDF417 format (YYYYMMDD or DD/MM/YYYY)
  if (/^\d{8}$/.test(cleaned)) {
    // Check if YYYYMMDD
    const y = parseInt(cleaned.substring(0, 4), 10);
    const m = parseInt(cleaned.substring(4, 6), 10);
    const d = parseInt(cleaned.substring(6, 8), 10);
    if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    // Or DDMMYYYY
    const d2 = parseInt(cleaned.substring(0, 2), 10);
    const m2 = parseInt(cleaned.substring(2, 4), 10);
    const y2 = parseInt(cleaned.substring(4, 8), 10);
    if (y2 >= 1900 && y2 <= 2100 && m2 >= 1 && m2 <= 12 && d2 >= 1 && d2 <= 31) {
      return `${y2}-${String(m2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`;
    }
  }

  // Pattern: DD/MM/YYYY or DD-MM-YYYY
  const numMatch = cleaned.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (numMatch) {
    const day = String(parseInt(numMatch[1], 10)).padStart(2, '0');
    const month = String(parseInt(numMatch[2], 10)).padStart(2, '0');
    const year = numMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Pattern: "14 de Mayo de 2018" / "3 de Octubre del 2021"
  const textMatch = cleaned.match(
    /(\d{1,2})\s+(?:de\s+)?([a-zA-ZáéíóúÁÉÍÓÚ]+)\s+(?:del?|de)\s+(\d{4})/i
  );
  if (textMatch) {
    const day = String(parseInt(textMatch[1], 10)).padStart(2, '0');
    const monthKey = textMatch[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const month = MONTH_MAP[monthKey] || '01';
    const year = textMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Pattern: YYYY-MM-DD already
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return cleaned;
  }

  return cleaned;
}

/**
 * Normalizes year numbers:
 * - Enforces valid 4-digit years (1950 - currentYear + 2)
 */
export function normalizeYear(raw: string | number): number | undefined {
  if (!raw) return undefined;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 4) {
    const y = parseInt(digits, 10);
    const current = new Date().getFullYear();
    if (y >= 1950 && y <= current + 2) {
      return y;
    }
  }
  return undefined;
}

/**
 * Cleans institution names (Universities, Institutes, Colleges)
 */
export function normalizeInstitutionName(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.trim().replace(/\s+/g, ' ');

  // Standardize common Argentine universities acronyms if recognized
  if (/\b(?:U\.?B\.?A\.?|UNIVERSIDAD DE BUENOS AIRES)\b/i.test(cleaned)) {
    return 'Universidad de Buenos Aires (UBA)';
  }
  if (/\b(?:U\.?N\.?L\.?P\.?|UNIVERSIDAD NACIONAL DE LA PLATA)\b/i.test(cleaned)) {
    return 'Universidad Nacional de La Plata (UNLP)';
  }
  if (/\b(?:U\.?N\.?C\.?|UNIVERSIDAD NACIONAL DE CORDOBA)\b/i.test(cleaned)) {
    return 'Universidad Nacional de Córdoba (UNC)';
  }
  if (/\b(?:U\.?N\.?A\.?M\.?|UNIVERSIDAD NACIONAL DE MISIONES)\b/i.test(cleaned)) {
    return 'Universidad Nacional de Misiones (UNAM)';
  }
  if (/\b(?:U\.?T\.?N\.?|UNIVERSIDAD TECNOLOGICA NACIONAL)\b/i.test(cleaned)) {
    return 'Universidad Tecnológica Nacional (UTN)';
  }

  return cleaned;
}
