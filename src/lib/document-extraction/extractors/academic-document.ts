/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — University Degree & Academic Document Extractor
 * Extracts degrees, faculties, institutions, graduate names, and issue dates without LLMs.
 * Cross-checks extracted graduate name against profile owner name with non-blocking warnings.
 */

import { OCRResult, AcademicDocumentData, FieldEvaluation } from '../types';
import {
  normalizePersonName,
  normalizeInstitutionName,
  normalizeDocumentNumber,
  normalizeDate,
  normalizeYear,
  evaluateFieldConfidence,
} from '../normalize';
import { extractSignatories } from './signatures';

export interface AcademicExtractionOptions {
  declaredFullName?: string;
}

export interface AcademicExtractionOutput {
  data: AcademicDocumentData;
  evaluatedFields: Record<string, FieldEvaluation>;
  confidence: number;
  warnings: string[];
  requiresManualReview: boolean;
}

export function extractAcademicDocument(
  ocrResult: OCRResult,
  options: AcademicExtractionOptions = {}
): AcademicExtractionOutput {
  const text = ocrResult.text || '';
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const warnings: string[] = [];

  let institution = '';
  let faculty = '';
  let holderName = '';
  let holderDocument = '';
  let degree = '';
  let career = '';
  let issueDate = '';
  let year: number | undefined;

  // 1. Institution Pattern (Universidad / Instituto)
  for (const line of lines) {
    if (/\b(?:UNIVERSIDAD|INSTITUTO\s+UNIVERSITARIO|FACULTAD\s+REGIONAL)\b/i.test(line)) {
      institution = normalizeInstitutionName(line);
      break;
    }
  }

  // 2. Faculty Pattern
  for (const line of lines) {
    if (/\b(?:FACULTAD\s+DE|DEPARTAMENTO\s+DE|ESCUELA\s+DE)\b/i.test(line)) {
      faculty = line.trim();
      break;
    }
  }

  // 3. Degree / Title Pattern ("confiere el título de...", "otorga a ... el grado de...")
  const degreeRegexes = [
    /(?:CONFIERE\s+EL\s+T[IÍ]TULO\s+DE|OTORGA\s+EL\s+T[IÍ]TULO\s+DE|T[IÍ]TULO\s+DE|GRADO\s+ACAD[EÉ]MICO\s+DE)[:\s]+([^.,\n]+)/i,
    /(?:EL\s+T[IÍ]TULO\s+DE|DIPLOMA\s+DE)[:\s]+([^.,\n]+)/i,
    /\b(LICENCIAD[OA]\s+EN\s+[^.,\n]+)/i,
    /\b(M[EÉ]DIC[OA]\b[^.,\n]*)/i,
    /\b(ABOGAD[OA]\b[^.,\n]*)/i,
    /\b(INGENIER[OA]\s+[^.,\n]+)/i,
    /\b(ARQUITECT[OA]\b[^.,\n]*)/i,
    /\b(ODONT[OÓ]LOG[OA]\b[^.,\n]*)/i,
    /\b(FARMAC[EÉ]UTIC[OA]\b[^.,\n]*)/i,
    /\b(PSIC[OÓ]LOG[OA]\b[^.,\n]*)/i,
  ];

  for (const regex of degreeRegexes) {
    const match = text.match(regex);
    if (match) {
      degree = match[1]?.trim() || match[0]?.trim();
      degree = degree.replace(/\s+/g, ' ').replace(/[.;:]$/, '');
      break;
    }
  }

  // 4. Holder Name Pattern ("por cuanto Don/Doña...", "a favor de...", "acreditó haber cursado...")
  const holderRegexes = [
    /(?:A\s+FAVOR\s+DE|OTORGA\s+A|CONFIERE\s+A|POR\s+CUANTO)\s+(?:DON|DO[ÑN]A|EL|LA|SR\.?|SRA\.?)?[:\s]*([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,40})(?:HA\s+APROBADO|CUMPLI[OÓ]|D\.?N\.?I|HABIENDO)/i,
    /(?:ALUMNO|GRADUADO|EGRESADO|TITULAR)[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,40})/i,
  ];

  for (const regex of holderRegexes) {
    const match = text.match(regex);
    if (match && match[1]) {
      holderName = normalizePersonName(match[1]);
      break;
    }
  }

  // If no label matched holder name, attempt to look for isolated prominent uppercase name
  if (!holderName) {
    for (const line of lines) {
      if (
        /^[A-ZÁÉÍÓÚÑ\s]{4,35}$/.test(line) &&
        !/\b(?:UNIVERSIDAD|FACULTAD|REPUBLICA|ARGENTINA|RECTOR|DECANO|TITULO|DIPLOMA|LEGAJO|MATRICULA)\b/.test(
          line
        ) &&
        line.split(' ').length >= 2
      ) {
        holderName = normalizePersonName(line);
        break;
      }
    }
  }

  // Holder Document (DNI cited in the diploma: "D.N.I. 34.567.890" or "DNI: 34567890")
  const docMatch = text.match(
    /\b(?:D\.?N\.?I\.?|DOCUMENTO(?:\s+NACIONAL\s+DE\s+IDENTIDAD)?|PASAPORTE|C\.?I\.?)[:\s\.]*([0-9]{1,2}[.\s]?[0-9]{3}[.\s]?[0-9]{3})/i
  );
  if (docMatch) {
    holderDocument = normalizeDocumentNumber(docMatch[1]);
  }

  // 5. Issue Date and Year
  const dateMatch = text.match(
    /(?:DADO\s+EN|EXPEDIDO\s+EN|EMITIDO|FECHA)?[:\s]*(\d{1,2}\s+(?:de\s+)?[a-zA-ZáéíóúÁÉÍÓÚ]+\s+(?:del?|de)\s+\d{4})/i
  );
  if (dateMatch) {
    issueDate = normalizeDate(dateMatch[1]);
  } else {
    const numDateMatch = text.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
    if (numDateMatch) {
      issueDate = normalizeDate(numDateMatch[1]);
    }
  }

  // Extract year from issueDate or scan text
  if (issueDate) {
    const yMatch = issueDate.match(/^(\d{4})/);
    if (yMatch) year = normalizeYear(yMatch[1]);
  }
  if (!year) {
    const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
    if (yearMatch) {
      year = normalizeYear(yearMatch[1]);
    }
  }

  // 6. Signatories
  const signatories = extractSignatories(ocrResult);

  // 7. Cross-check against declared profile name
  if (options.declaredFullName && holderName) {
    const cleanDeclared = options.declaredFullName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const cleanHolder = holderName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const declaredWords = cleanDeclared.split(' ').filter((w) => w.length > 2);
    const holderWords = cleanHolder.split(' ').filter((w) => w.length > 2);

    const matchCount = declaredWords.filter((w) => holderWords.includes(w)).length;
    if (matchCount < Math.min(2, declaredWords.length)) {
      warnings.push(
        `El nombre en el certificado ("${holderName}") no coincide con tu nombre de perfil ("${options.declaredFullName}").`
      );
    }
  }

  // Confidence calculations
  const baseConf = ocrResult.confidence || 75;
  const instConf = institution ? Math.min(95, baseConf + 10) : 30;
  const degreeConf = degree ? Math.min(95, baseConf + 10) : 35;
  const nameConf = holderName ? baseConf : 30;
  const yearConf = year ? 85 : 40;

  const evaluatedFields: Record<string, FieldEvaluation> = {
    institution: evaluateFieldConfidence(institution, instConf, 'Institución'),
    degree: evaluateFieldConfidence(degree, degreeConf, 'Título Obtenido'),
    holderName: evaluateFieldConfidence(holderName, nameConf, 'Titular'),
    holderDocument: evaluateFieldConfidence(holderDocument, holderDocument ? 85 : 30, 'Documento del Titular'),
    year: evaluateFieldConfidence(year, yearConf, 'Año de Egreso'),
    issueDate: evaluateFieldConfidence(issueDate, issueDate ? 80 : 35, 'Fecha de Emisión'),
  };

  let requiresManualReview = false;
  if (!institution || !degree) {
    requiresManualReview = true;
    warnings.push('No se pudieron identificar con certeza la institución o el título otorgado.');
  }

  const data: AcademicDocumentData = {
    documentType: 'university_degree',
    institution: evaluatedFields.institution.status !== 'discarded' ? institution : '',
    faculty,
    holderName: evaluatedFields.holderName.status !== 'discarded' ? holderName : '',
    holderDocument: evaluatedFields.holderDocument.status !== 'discarded' ? holderDocument : '',
    degree: evaluatedFields.degree.status !== 'discarded' ? degree : '',
    career: career || degree,
    issueDate: evaluatedFields.issueDate.status !== 'discarded' ? issueDate : '',
    certificateNumber: undefined,
    signatories,
  };

  return {
    data,
    evaluatedFields,
    confidence: Math.round((instConf + degreeConf + nameConf + yearConf) / 4),
    warnings,
    requiresManualReview,
  };
}
