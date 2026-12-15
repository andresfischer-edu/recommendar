/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Training Certificate Extractor
 * Extracts course names, participant names, training institutions, duration hours, and dates.
 */

import { OCRResult, TrainingCertificateData, FieldEvaluation } from '../types';
import {
  normalizePersonName,
  normalizeInstitutionName,
  normalizeDate,
  evaluateFieldConfidence,
} from '../normalize';
import { extractSignatories } from './signatures';

export interface TrainingExtractionOptions {
  declaredFullName?: string;
}

export interface TrainingExtractionOutput {
  data: TrainingCertificateData;
  evaluatedFields: Record<string, FieldEvaluation>;
  confidence: number;
  warnings: string[];
  requiresManualReview: boolean;
}

export function extractTrainingCertificate(
  ocrResult: OCRResult,
  options: TrainingExtractionOptions = {}
): TrainingExtractionOutput {
  const text = ocrResult.text || '';
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const warnings: string[] = [];

  let courseName = '';
  let institution = '';
  let participantName = '';
  let durationHours: number | undefined;
  let issueDate = '';
  let certificateNumber = '';

  // 1. Institution
  for (const line of lines) {
    if (
      /\b(?:ASOCIACI[OÓ]N|SOCIEDAD|COLEGIO|FEDERACI[OÓ]N|FUNDACI[OÓ]N|INSTITUTO|ACADEMIA|UNIVERSIDAD)\b/i.test(
        line
      )
    ) {
      institution = normalizeInstitutionName(line);
      break;
    }
  }

  // 2. Participant Name ("certifica que...", "otorga a ... por haber participado...")
  const participantPatterns = [
    /(?:CERTIFICA\s+QUE|OTORGA\s+EL\s+PRESENTE\s+A|SE\s+OTORGA\s+A|A\s+FAVOR\s+DE)[:\s]+(?:DON|DO[ÑN]A|EL|LA|SR\.?|SRA\.?|DR\.?|DRA\.?)?[:\s]*([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,40})(?:HA\s+ASISTIDO|HA\s+COMPLETADO|HA\s+APROBADO|PARTICIP[OÓ]|D\.?N\.?I)/i,
    /(?:PARTICIPANTE|ASISTENTE)[:\s]+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,40})/i,
  ];

  for (const regex of participantPatterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      participantName = normalizePersonName(match[1]);
      break;
    }
  }

  // 3. Course Name ("curso de...", "taller de...", "diplomatura en...")
  const coursePatterns = [
    /(?:CURSO\s+(?:DE|EN)|TALLER\s+(?:DE|EN)|DIPLOMATURA\s+EN|PROGRAMA\s+(?:DE|EN)|SEMINARIO\s+(?:DE|EN)|WORKSHOP\s+(?:DE|EN)|CAPACITACI[OÓ]N\s+EN)[:\s]+([^.,\n]{5,80})/i,
    /(?:DENOMINADO|TITULADO)[:\s]+["“]?([^"”\n.]{5,80})["”]?/i,
  ];

  for (const regex of coursePatterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      courseName = match[1].trim().replace(/\s+/g, ' ');
      break;
    }
  }

  // 4. Duration Hours ("con una carga horaria de 40 horas cátedra")
  const hoursMatch = text.match(/(\d{1,4})\s*(?:HORAS?\s+(?:C[AÁ]TEDRA|RELOJ)|HS?\.?|HORAS?)\b/i);
  if (hoursMatch) {
    durationHours = parseInt(hoursMatch[1], 10);
  }

  // 5. Issue Date
  const dateMatch = text.match(
    /(?:FECHA|EMITIDO|DADO\s+EL)?[:\s]*(\d{1,2}\s+(?:de\s+)?[a-zA-ZáéíóúÁÉÍÓÚ]+\s+(?:del?|de)\s+\d{4})/i
  );
  if (dateMatch) {
    issueDate = normalizeDate(dateMatch[1]);
  } else {
    const numMatch = text.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
    if (numMatch) {
      issueDate = normalizeDate(numMatch[1]);
    }
  }

  // 6. Certificate Number / Folio
  const certNumMatch = text.match(
    /\b(?:CERTIFICADO|FOLIO|REGISTRO|DIPLOMA|ACTA|LIBRO)?\s*(?:N[°º\.]|NUMERO|NRO\.?|N°|Nº)[:\s]*([A-Z0-9\/-]+)/i
  );
  if (certNumMatch) {
    certificateNumber = certNumMatch[1].trim();
  }

  // 7. Signatories
  const signatories = extractSignatories(ocrResult);

  // Cross-check participant against user name
  if (options.declaredFullName && participantName) {
    const cleanDeclared = options.declaredFullName.toLowerCase().replace(/[^a-z]/g, '');
    const cleanPart = participantName.toLowerCase().replace(/[^a-z]/g, '');
    if (cleanDeclared && !cleanPart.includes(cleanDeclared.slice(0, 5))) {
      warnings.push(
        `El nombre del participante ("${participantName}") difiere del nombre en tu cuenta ("${options.declaredFullName}").`
      );
    }
  }

  const baseConf = ocrResult.confidence || 70;
  const evaluatedFields: Record<string, FieldEvaluation> = {
    courseName: evaluateFieldConfidence(courseName, courseName ? baseConf : 30, 'Nombre del Curso'),
    institution: evaluateFieldConfidence(institution, institution ? baseConf : 35, 'Institución Organizadora'),
    participantName: evaluateFieldConfidence(participantName, participantName ? baseConf : 30, 'Participante'),
    durationHours: evaluateFieldConfidence(durationHours, durationHours ? 85 : 40, 'Horas Cátedra'),
    issueDate: evaluateFieldConfidence(issueDate, issueDate ? 80 : 35, 'Fecha de Emisión'),
    certificateNumber: evaluateFieldConfidence(certificateNumber, certificateNumber ? 85 : 30, 'Número de Certificado'),
  };

  let requiresManualReview = false;
  if (!courseName && !institution) {
    requiresManualReview = true;
    warnings.push('No se pudieron extraer datos suficientes del certificado.');
  }

  const data: TrainingCertificateData = {
    documentType: 'training_certificate',
    institution: evaluatedFields.institution.status !== 'discarded' ? institution : '',
    participantName: evaluatedFields.participantName.status !== 'discarded' ? participantName : '',
    courseName: evaluatedFields.courseName.status !== 'discarded' ? courseName : '',
    durationHours: evaluatedFields.durationHours.status !== 'discarded' ? durationHours : undefined,
    issueDate: evaluatedFields.issueDate.status !== 'discarded' ? issueDate : '',
    certificateNumber: evaluatedFields.certificateNumber.status !== 'discarded' ? certificateNumber : '',
    signatories,
  };

  return {
    data,
    evaluatedFields,
    confidence: Math.round(((courseName ? 85 : 40) + (institution ? 80 : 40)) / 2),
    warnings,
    requiresManualReview,
  };
}
