/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Document Extraction Module Unit Tests
 * Verifies classification, OCR parsing, PDF417 decoding, field evaluation & cross-checks.
 */

import { classifyDocument } from '../classify';
import { extractArgentineDNI, parseArgentineDniPdf417 } from '../extractors/dni-argentina';
import { extractAcademicDocument } from '../extractors/academic-document';
import { extractTrainingCertificate } from '../extractors/training-certificate';
import { extractSignatories } from '../extractors/signatures';
import { evaluateFieldConfidence } from '../normalize';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`[TEST FAILED] ${message}`);
  }
}

console.log('--- RUNNING RECOMMEND.AR DOCUMENT EXTRACTION TESTS ---');

// TEST 1: Classification
console.log('1. Testing Document Classifier...');
{
  const dniText = `
    REPUBLICA ARGENTINA
    REGISTRO NACIONAL DE LAS PERSONAS
    DOCUMENTO NACIONAL DE IDENTIDAD
    APELLIDO / SURNAME: GONZALEZ
    NOMBRE / GIVEN NAMES: JUAN PABLO
    SEXO: M  NACIONALIDAD: ARGENTINA
    FECHA DE NACIMIENTO: 12 MAY 1985
    NUMERO DE DOCUMENTO: 32.456.789
  `;
  assert(classifyDocument(dniText).documentType === 'dni_argentina', 'Should classify text as dni_argentina');

  const degreeText = `
    UNIVERSIDAD DE BUENOS AIRES
    FACULTAD DE MEDICINA
    Por cuanto Don Carlos Alberto Fernández ha cumplido con los requisitos...
    le otorga el título de MÉDICO CIRUJANO
    Dado en la Ciudad Autónoma de Buenos Aires a los 15 días del mes de Diciembre de 2018.
  `;
  assert(classifyDocument(degreeText).documentType === 'university_degree', 'Should classify text as university_degree');

  const courseText = `
    CERTIFICADO DE APROBACIÓN
    Por la presente se certifica que la Lic. María Gómez ha completado el
    CURSO DE ACTUALIZACIÓN EN URGENCIAS PEDIÁTRICAS
    con una carga horaria total de 60 horas reloj.
    Noviembre de 2023.
  `;
  assert(classifyDocument(courseText).documentType === 'training_certificate', 'Should classify text as training_certificate');

  const billText = `
    EDENOR S.A.
    FACTURA B - SUMINISTRO ELÉCTRICO
    TOTAL A PAGAR: $ 15.420,00
    VENCIMIENTO: 10/11/2024
  `;
  assert(classifyDocument(billText).documentType === 'utility_bill', 'Should classify text as utility_bill');
}

// TEST 2: DNI OCR Parsing & Cross-Check
console.log('2. Testing DNI OCR Field Extractor & Cross-Checks...');
{
  const ocrText = `
    REPUBLICA ARGENTINA
    DOCUMENTO NACIONAL DE IDENTIDAD
    APELLIDO
    PEREZ
    NOMBRE
    LUCAS EMANUEL
    SEXO M  NACIONALIDAD ARGENTINA
    FECHA DE NACIMIENTO
    14/08/1990
    DOCUMENTO
    35.123.456
    EJEMPLAR A
    FECHA DE EMISION 10/05/2015
    FECHA DE VENCIMIENTO 10/05/2030
  `;

  const parsed = extractArgentineDNI(
    {
      text: ocrText,
      confidence: 88,
      blocks: ocrText.split('\n').map((l) => ({ text: l.trim(), confidence: 88 })),
    },
    [],
    {
      declaredDni: '35123456',
      declaredFullName: 'Lucas Perez',
    }
  );

  assert(parsed.data.documentNumber === '35123456', `Expected documentNumber 35123456, got ${parsed.data.documentNumber}`);
  assert(parsed.data.surname?.toUpperCase() === 'PEREZ', `Expected surname PEREZ, got ${parsed.data.surname}`);
  assert(parsed.data.givenNames?.toUpperCase().includes('LUCAS') === true, `Expected givenNames to include LUCAS, got ${parsed.data.givenNames}`);
  assert(parsed.data.sex === 'M', `Expected sex M, got ${parsed.data.sex}`);
  assert(parsed.data.crossCheckStatus === 'match', `Expected crossCheckStatus match, got ${parsed.data.crossCheckStatus}`);
  assert(parsed.evaluatedFields.documentNumber.status === 'reliable', 'Document number should be reliable');
}

// TEST 3: DNI PDF417 Parsing
console.log('3. Testing DNI PDF417 Barcode Decoder...');
{
  // Typical Argentina DNI PDF417 raw text format:
  // Tramite@Apellido@Nombre@Sexo@DNI@Ejemplar@FechaNac@FechaEmision@...
  const rawBarcode = '0011223344@RODRIGUEZ@MATIAS EXEQUIEL@M@31889922@B@15/03/1986@20/01/2016@204';
  const dniFromBarcode = parseArgentineDniPdf417(rawBarcode);

  assert(dniFromBarcode !== null, 'Should successfully parse PDF417 payload');
  assert(dniFromBarcode?.documentNumber === '31889922', `Expected DNI 31889922, got ${dniFromBarcode?.documentNumber}`);
  assert(dniFromBarcode?.surname?.toUpperCase() === 'RODRIGUEZ', `Expected RODRIGUEZ, got ${dniFromBarcode?.surname}`);
  assert(dniFromBarcode?.givenNames?.toUpperCase() === 'MATIAS EXEQUIEL', `Expected MATIAS EXEQUIEL, got ${dniFromBarcode?.givenNames}`);
  assert(dniFromBarcode?.sex === 'M', `Expected sex M, got ${dniFromBarcode?.sex}`);
}

// TEST 4: Confidence Thresholds (>=65 reliable, 50-64 doubtful, <50 discarded)
console.log('4. Testing Confidence Thresholds Specification...');
{
  const high = evaluateFieldConfidence('Test Value', 75, 'Campo Alto');
  assert(high.status === 'reliable', '>=65 must be reliable');
  assert(!high.warning, 'Reliable field should have no warning');
  assert(high.value === 'Test Value', 'Reliable field must preserve value');

  const med = evaluateFieldConfidence('Test Medium', 55, 'Campo Medio');
  assert(med.status === 'doubtful', '50-64 must be doubtful');
  assert(!!med.warning, 'Doubtful field must include warning');
  assert(med.value === 'Test Medium', 'Doubtful field must keep value prefilled');

  const low = evaluateFieldConfidence('Test Low', 40, 'Campo Bajo');
  assert(low.status === 'discarded', '<50 must be discarded');
  assert(!!low.warning, 'Discarded field must include warning');
  assert(!low.value, 'Discarded field must not be prefilled (value empty)');
}

// TEST 5: Academic Degree & Signatories Extraction
console.log('5. Testing Academic Degree and Signatures Extractor...');
{
  const degreeText = `
    REPÚBLICA ARGENTINA - MINISTERIO DE EDUCACIÓN
    UNIVERSIDAD NACIONAL DE CÓRDOBA
    FACULTAD DE CIENCIAS MÉDICAS
    Por cuanto Don ESTEBAN QUITO, D.N.I. 34.567.890
    ha aprobado todas las asignaturas correspondientes, se le expide el diploma de
    MÉDICO CIRUJANO
    Dado en Córdoba, a los 20 días del mes de Noviembre de 2017.
    
    Dr. Juan Carlos Rossi       Lic. Ana Laura Méndez
    Decano                      Secretaria Académica
  `;

  const academic = extractAcademicDocument({
    text: degreeText,
    confidence: 90,
    blocks: degreeText.split('\n').map((l) => ({ text: l.trim(), confidence: 90 })),
  });

  assert(academic.data.institution?.includes('Córdoba') === true || academic.data.institution?.includes('CÓRDOBA') === true, `Expected UNC institution, got ${academic.data.institution}`);
  assert(academic.data.degree?.toLowerCase().includes('médico') === true, `Expected Médico degree, got ${academic.data.degree}`);
  assert(academic.data.holderDocument === '34567890', `Expected DNI 34567890, got ${academic.data.holderDocument}`);

  const signatures = extractSignatories({
    text: degreeText,
    confidence: 90,
    blocks: degreeText.split('\n').map((l) => ({ text: l.trim(), confidence: 90 })),
  });

  assert(signatures.length >= 1, `Expected at least 1 signature, found ${signatures.length}`);
  const hasDecano = signatures.some((s) => s.role?.toLowerCase().includes('decano') || s.name?.toLowerCase().includes('rossi'));
  assert(hasDecano, 'Should detect Decano signatory');
}

// TEST 6: Training Certificate Extractor
console.log('6. Testing Training Certificate Extractor...');
{
  const certText = `
    SOCIEDAD ARGENTINA DE PEDIATRÍA
    Otorga el presente certificado a
    FLORENCIA BELÉN SOSA
    Por haber aprobado el programa de
    ESPECIALIZACIÓN EN NEONATOLOGÍA CLÍNICA
    con una duración total de 120 horas reloj.
    Emitido el 5 de Octubre de 2022.
    Certificado N° 98452/B
  `;

  const training = extractTrainingCertificate({
    text: certText,
    confidence: 88,
    blocks: certText.split('\n').map((l) => ({ text: l.trim(), confidence: 88 })),
  });

  assert(training.data.institution?.includes('PEDIATRÍA') === true, `Expected Sociedad Argentina de Pediatría, got ${training.data.institution}`);
  assert(training.data.courseName?.includes('NEONATOLOGÍA') === true, `Expected Neonatología, got ${training.data.courseName}`);
  assert(training.data.durationHours === 120, `Expected 120 hours, got ${training.data.durationHours}`);
  assert(training.data.certificateNumber === '98452/B', `Expected certificateNumber 98452/B, got ${training.data.certificateNumber}`);
}

console.log('--- ALL 6 TEST SUITES PASSED SUCCESSFULLY! ---');

if (typeof (globalThis as Record<string, unknown>).test === 'function') {
  ((globalThis as Record<string, unknown>).test as (name: string, fn: () => void) => void)(
    'document extraction suites pass',
    () => {}
  );
}
