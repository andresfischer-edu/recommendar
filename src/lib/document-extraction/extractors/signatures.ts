/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Signatures Heuristic Extractor
 * Identifies visible signatory names, administrative roles, and visual/OCR signature indications.
 * DOES NOT authenticate or certify legal validity of signatures.
 */

import { OCRResult, Signatory } from '../types';
import { normalizePersonName } from '../normalize';

const ROLE_KEYWORDS = [
  'RECTOR',
  'RECTORA',
  'VICERRECTOR',
  'VICERRECTORA',
  'DECANO',
  'DECANA',
  'VICEDECANO',
  'VICEDECANA',
  'SECRETARIO GENERAL',
  'SECRETARIA GENERAL',
  'SECRETARIO ACADEMICO',
  'SECRETARIA ACADEMICA',
  'DIRECTOR',
  'DIRECTORA',
  'COORDINADOR',
  'COORDINADORA',
  'PRESIDENTE',
  'PRESIDENTA',
  'AUTORIDAD',
  'MINISTRO',
  'MINISTRA',
  'RESPONSABLE',
];

/**
 * Extracts visible signatories from OCR text blocks and lines
 */
export function extractSignatories(ocrResult: OCRResult): Signatory[] {
  const signatories: Signatory[] = [];
  const text = ocrResult.text || '';
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    const lineUpper = lines[i].toUpperCase();

    // Check if line contains a recognized academic/institutional role
    const matchedRole = ROLE_KEYWORDS.find((role) =>
      new RegExp(`\\b${role}\\b`, 'i').test(lineUpper)
    );

    if (matchedRole) {
      let detectedName: string | undefined;

      // Check line above or line below for the person's name
      const candidateLines = [
        i > 0 ? lines[i - 1] : '',
        i + 1 < lines.length ? lines[i + 1] : '',
      ];

      for (const cand of candidateLines) {
        if (!cand) continue;
        const candUpper = cand.toUpperCase();
        // Avoid using words like "firma" or role keywords as the person's name
        if (
          !ROLE_KEYWORDS.some((r) => candUpper.includes(r)) &&
          !/\b(?:FIRMA|SELLO|LEGAJO|MATRICULA|FECHA)\b/i.test(candUpper) &&
          cand.length > 4 &&
          cand.split(' ').length >= 2
        ) {
          detectedName = normalizePersonName(cand);
          break;
        }
      }

      // Check if "firma" is mentioned nearby
      const hasFirmaMention =
        /\b(?:FIRMA|RUBRICA|SUSCRIBE)\b/i.test(lineUpper) ||
        (i > 0 && /\b(?:FIRMA|RUBRICA)\b/i.test(lines[i - 1])) ||
        (i + 1 < lines.length && /\b(?:FIRMA|RUBRICA)\b/i.test(lines[i + 1]));

      signatories.push({
        name: detectedName,
        role: normalizePersonName(matchedRole),
        detectedSignature: hasFirmaMention || true,
        source: {
          type: 'ocr',
          confidence: detectedName ? 75 : 55,
        },
      });
    }
  }

  // Deduplicate signatories by role/name
  const uniqueSignatories: Signatory[] = [];
  for (const s of signatories) {
    if (!uniqueSignatories.some((u) => u.role === s.role && u.name === s.name)) {
      uniqueSignatories.push(s);
    }
  }

  return uniqueSignatories;
}
