/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Deterministic Document Classifier
 * Classifies documents using regex, structural keywords, and detected barcode formats without LLMs.
 */

import { BarcodeResult, DocumentType } from './types';

export function classifyDocument(
  text: string,
  barcodes: BarcodeResult[] = []
): { documentType: DocumentType; confidence: number; reasons: string[] } {
  const upper = text.toUpperCase();
  const reasons: string[] = [];

  // Check Barcodes first: PDF417 with '@' delimiters is almost certainly Argentine DNI
  const hasArgentineDniBarcode = barcodes.some(
    (b) =>
      b.format.includes('PDF_417') ||
      b.format.includes('PDF417') ||
      (b.rawValue.includes('@') && /\d{7,8}/.test(b.rawValue))
  );

  if (hasArgentineDniBarcode) {
    reasons.push('Código PDF417 característico de DNI argentino detectado');
    return {
      documentType: 'dni_argentina',
      confidence: 95,
      reasons,
    };
  }

  // 1. DNI Argentina Keywords
  const dniMatches = [
    /\bREPUBLICA\s+ARGENTINA\b/,
    /\bREGISTRO\s+NACIONAL\s+DE\s+LAS\s+PERSONAS\b/,
    /\bRENAPER\b/,
    /\bDOCUMENTO\s+NACIONAL\s+DE\s+IDENTIDAD\b/,
    /\bMERCOSUR\b/,
    /\bAPELLIDO\b/,
    /\bNOMBRE[S]?\b/,
    /\bNACIONALIDAD\b/,
    /\bFECHA\s+DE\s+NACIMIENTO\b/,
    /\bEJEMPLAR\b/,
  ].filter((regex) => regex.test(upper));

  if (dniMatches.length >= 2) {
    reasons.push(`Coincidencias léxicas de DNI argentino (${dniMatches.length} patrones)`);
    const conf = Math.min(95, 50 + dniMatches.length * 10);
    return {
      documentType: 'dni_argentina',
      confidence: conf,
      reasons,
    };
  }

  // 2. University Degree Keywords
  const degreeMatches = [
    /\bUNIVERSIDAD\b/,
    /\bFACULTAD\b/,
    /\bRECTOR(?:A)?\b/,
    /\bDECANO(?:A)?\b/,
    /\bCONFIERE\s+EL\s+T[IÍ]TULO\b/,
    /\bOTORGA\s+EL\s+T[IÍ]TULO\b/,
    /\bPOR\s+CUANTO\b/,
    /\bT[IÍ]TULO\s+DE\b/,
    /\bLICENCIAD[OA]\b/,
    /\bM[EÉ]DIC[OA]\b/,
    /\bABOGAD[OA]\b/,
    /\bINGENIER[OA]\b/,
    /\bARQUITECT[OA]\b/,
    /\bODONT[OÓ]LOG[OA]\b/,
    /\bGRADO\s+ACAD[EÉ]MICO\b/,
  ].filter((regex) => regex.test(upper));

  if (degreeMatches.length >= 3) {
    reasons.push(`Patrones universitarios oficiales detectados (${degreeMatches.length} términos)`);
    return {
      documentType: 'university_degree',
      confidence: Math.min(95, 60 + degreeMatches.length * 7),
      reasons,
    };
  }

  // 3. Training Certificate / Course / Workshop
  const trainingMatches = [
    /\bCERTIFICADO\s+DE\s+(?:ASISTENCIA|APROBACI[OÓ]N|PARTICIPACI[OÓ]N)\b/,
    /\bCERTIFICA\s+QUE\b/,
    /\bHA\s+CUMPLIDO\s+Y\s+APROBADO\b/,
    /\bCURSO\s+(?:DE|EN)\b/,
    /\bHORAS\s+(?:C[AÁ]TEDRA|RELOJ)\b/,
    /\bCAPACITACI[OÓ]N\b/,
    /\bTALLER\b/,
    /\bWORKSHOP\b/,
    /\bSEMINARIO\b/,
    /\bPROGRAMA\s+EJECUTIVO\b/,
  ].filter((regex) => regex.test(upper));

  if (trainingMatches.length >= 2) {
    reasons.push(`Patrones de curso o capacitación continua (${trainingMatches.length} términos)`);
    return {
      documentType: 'training_certificate',
      confidence: Math.min(90, 55 + trainingMatches.length * 10),
      reasons,
    };
  }

  // 4. Utility Bill (Dispute support)
  const utilityMatches = [
    /\bFACTURA\b/,
    /\bVENCIMIENTO\b/,
    /\bCONSUMO\b/,
    /\bTOTAL\s+A\s+PAGAR\b/,
    /\bSUMINISTRO\b/,
    /\bTITULAR\b/,
    /\bEDENOR\b/,
    /\bEDESUR\b/,
    /\bMETROGAS\b/,
    /\bAYSA\b/,
    /\bTELECOM\b/,
    /\bCLARO\b/,
    /\bMOVISTAR\b/,
    /\bMUNICIPALIDAD\b/,
    /\bEXPENSAS\b/,
  ].filter((regex) => regex.test(upper));

  if (utilityMatches.length >= 2) {
    reasons.push(`Patrones de factura o servicio público detectados (${utilityMatches.length} términos)`);
    return {
      documentType: 'utility_bill',
      confidence: Math.min(90, 50 + utilityMatches.length * 10),
      reasons,
    };
  }

  // 5. Academic Certificate (Analítico, constancia de materias)
  const academicCertMatches = [
    /\bCERTIFICADO\s+ANAL[IÍ]TICO\b/,
    /\bCONSTANCIA\s+DE\s+T[IÍ]TULO\s+EN\s+TR[AÁ]MITE\b/,
    /\bCERTIFICADO\s+DE\s+ESTUDIOS\b/,
    /\bASIGNATURAS\s+APROBADAS\b/,
  ].filter((regex) => regex.test(upper));

  if (academicCertMatches.length >= 1) {
    reasons.push('Patrones de certificado analítico o constancia académica');
    return {
      documentType: 'academic_certificate',
      confidence: 75,
      reasons,
    };
  }

  reasons.push('Texto extraído insuficiente o sin coincidencias léxicas estructuradas');
  return {
    documentType: 'unknown',
    confidence: 20,
    reasons,
  };
}
