# Extracción Documental, CV (LinkedIn) y vCard

> Estado: **IMPLEMENTADO**. La extracción de documentos corre **100% en el navegador** (sin LLMs
> ni APIs de OCR de terceros), el CV de LinkedIn se importa desde el PDF exportado, y los contactos
> se exportan como vCard 3.0. Migración asociada: `supabase/migrations/0009_document_extraction.sql`.

---

## 1. Librería de Extracción Documental (`src/lib/document-extraction/`)

Vive bajo `src/lib/document-extraction/`, con **tests propios** en
`__tests__/extractors.test.ts` (corridos por `npm test`). Estructura:

```
document-extraction/
├── index.ts                    # Entry point: re-exporta todo
├── pipeline.ts                 # Orquestador processDocumentClientSide()
├── types.ts                    # Resultados, FieldEvaluation, progreso, capabilities
├── capabilities.ts             # detectBrowserCapabilities()
├── classify.ts                 # Clasificación determinista (regex + códigos de barra)
├── normalize.ts                # Normalización de nombres + umbrales de confianza
├── pdf/
│   ├── textLayer.ts            # Capa de texto nativa del PDF (+ firma digital)
│   └── rasterize.ts            # Render de páginas a canvas (PDF escaneados)
├── image/
│   ├── preprocess.ts           # Escala, contraste, grises
│   └── ocr.ts                  # OCR en el navegador
├── barcode/scan.ts             # QR / PDF417 / CODE_128, etc.
├── extractors/
│   ├── dni-argentina.ts        # DNI AR (frente/dorso, cross-check PDF417)
│   ├── academic-document.ts    # Título universitario / certificado académico
│   ├── training-certificate.ts # Capacitaciones
│   └── signatures.ts           # Detección de firmas
└── workers/extraction.worker.ts
```

### 1.1 Pipeline principal — `processDocumentClientSide(file, options)`

Firma:
```ts
processDocumentClientSide(file: File | Blob, options?: {
  expectedType?: DocumentType;     // fuerza el tipo si el autor ya sabe qué sube
  declaredDni?: string;            // para cross-check contra el documento
  declaredFullName?: string;       // para comparar titular en DNI/boleta
  onProgress?: (p: ExtractionProgress) => void;
  timeoutMs?: number;              // default 30_000
}): Promise<DocumentExtractionResult>
```

Etapas (notificadas por `onProgress`): `loading` (5%) → `detectingFormat` (15%) →
`extractingText` (25–85%) → `searchingCodes` → `analyzingSignatures` (88%) → `completed` (100%).

1. **Chequeo de capacidades** (`detectBrowserCapabilities`): Web Workers, WebAssembly,
   OffscreenCanvas, BarcodeDetector, Canvas, `createImageBitmap`. Si falta alguna →
   `requiresManualReview = true` con warning.
2. **Detección de formato**: por `file.type` y extensión `.pdf` → ruta PDF o imagen.
3. **PDF**:
   - `extractPDFTextLayer` intenta leer la **capa de texto nativa**; si es un PDF digital con
     ≥50 caracteres, se usa directo con confianza base 90 (sin OCR) y se captura la
     **firma digital** (`digitalSignature`).
   - Si es un PDF escaneado: se rasterizan **hasta 2 páginas** (escala 2.0), escaneando
     códigos de barra y corriendo OCR por página.
4. **Imagen** (JPEG/PNG/WebP): `preprocessImageForOCR({ enhanceContrast })` → escaneo de
   **barras/QR** → `runClientOCR` (Web Worker) con progreso.
5. **Clasificación determinista** (`classifyDocument`, sin LLM): usa códigos de barra
   (PDF417 característico del DNI argentino) y patrones léxicos. Tipos soportados:
   `dni_argentina`, `university_degree`, `academic_certificate`, `training_certificate`,
   `utility_bill`, `unknown`.
6. **Dispatch al extractor**: `extractArgentineDNI` (con cross-check contra `declaredDni` y
   `declaredFullName`), `extractAcademicDocument`, `extractTrainingCertificate`. `utility_bill` usa
   una heurística de titular/dirección (si el titular difiere del solicitante emite warning),
   para soportar la **disputa de identidad**. `unknown` → `rawSummary` y revisión manual.
7. **Evaluación de confianza**: si >50% de los campos están `discarded`, o la confianza global
   es menor a `FIELD_CONFIDENCE_THRESHOLD_LOW`, se fuerza `requiresManualReview`.

Resultado (`DocumentExtractionResult`): `documentType`, `source {type, pageCount}`, `extractedText`,
`fields`, `evaluatedFields` (por campo con `reliable | doubtful | discarded`), `barcodes`,
`signatures`, `digitalSignature`, `confidence`, `warnings[]` y `requiresManualReview`.

### 1.2 Persistencia (migración 0009)

Los metadatos extraídos se guardan en columnas JSONB (para auditoría del admin, no como fuente de
verdad):
- `credentials.extracted_metadata` — institución, título, horas, firmantes, confianza.
- `person_verification_docs.extracted_metadata` — campos del DNI, fechas, cross-check PDF417.
- `profile_disputes.extraction_warnings` — warnings no bloqueantes (discrepancias OCR/PDF417).

### 1.3 Dónde se usa

- `components/views/DashboardView.tsx` (líneas ~1218, 1246, 1393): carga de documentación para
  solicitar/reforzar **Nivel 2**.
- `components/views/IdentityDisputeView.tsx` (líneas ~83, 117, 145): adjuntos de la **disputa de
  identidad** (DNI, boleta o constancia).
- `components/headless/DocumentExtractor/Root.tsx`: componente headless para probar el pipeline.

---

## 2. Parser de CV / LinkedIn (`src/lib/cvParser.ts`)

Importa texto de un **PDF exportado de LinkedIn** o de un **CV genérico** y lo convierte en datos
estructurados. Sin dependencias externas; solo regex y normalización de texto:

- `parseLinkedInPDFText(fullText): ParsedLinkedInData` → `{ headline, summary, experience[],
  skills[], detectedProfessions[], rawTextPreview }`.
  - Detecta secciones en **español e inglés** (`extracto|resumen|summary|acerca de|about`,
    `experiencia|experience`, `aptitudes|skills`).
  - Filtra pies de página ("Página 1 de 2") y ruido como `linkedin.com`.
  - `headline`: primera línea descriptiva (se usa como la línea 2-3 del export).
  - `detectedProfessions`: barrido de vocabulario de profesiones (salud, derecho, contaduría,
    arquitectura, ingeniería, oficios, docencia, etc.).
  - Si no hay sección de resumen explícita, toma el primer párrafo largo de las líneas 1-6.
  - Límites: `experience` (10 ítems), `skills` (12), `rawTextPreview` (300 chars).
- `parseGeneralCVPDFText(fullText): ParsedCVData` → `{ summary, name?, headline?, email?,
  phone?, linkedinUrl?, skills[], languages[], experience[], education[], certifications[],
  experienceSnippet?, detectedKeywords[], rawTextPreview }` para CVs comunes y exports de
  LinkedIn. El parser compartido `parseCVText` trabaja línea a línea (requiere que la capa de
  texto nativa conserve los saltos de línea) y detecta secciones en **español e inglés**
  (`extracto|resumen|perfil|objetivo|summary|about`, `aptitudes|habilidades|skills`,
  `experiencia|experience`, `educación|education`, `certificaciones|certifications`,
  `idiomas|languages`, `contactar|contacto`).
  - Soporta el interleave de columnas de los exports de LinkedIn: los headers se detectan como
    línea propia y los contenidos del sidebar (aptitudes, idiomas, certificaciones) se deduplican
    y filtran (p.ej. solo líneas con nivel de idioma real, no acrónimos entre paréntesis).
  - `summary`: párrafo bajo el header de perfil, sin líneas de idiomas/contacto; si no hay
    sección explícita, toma el primer párrafo largo de las líneas iniciales.
  - `languages`: se detectan en todo el documento y no por sección (los exports de LinkedIn los
    dividen entre "Languages" y el final del extracto).
  - `rejoinContinuationLines`: rejunta nombres de certificaciones cortados por el salto de línea
    del PDF (continuaciones cortas o entre paréntesis).

Uso: `components/views/DashboardView.tsx` (~línea 934) para el import "Cargar mi perfil desde
LinkedIn PDF" / CV. Documenta el flujo en [`DATA_IMPORT_OAUTH_SPEC.md`](DATA_IMPORT_OAUTH_SPEC.md) (parcialmente cubierto:
OAuth + esta importación de PDF).

**Precarga de credenciales desde el CV:** al subir/importar el CV, las certificaciones y títulos
detectados se agregan como credenciales `unverified` (sin documento, `is_visible: false`, con
`extracted_metadata.cv_source: true` en la pestaña "Credenciales"). El usuario solo adjunta la foto
o PDF desde la lista de credenciales (botón de subida en cada credencial sin documento), lo que
llama a `attachCredentialDocument()` en AppContext: pasa la credencial a `pending` y crea un
`PersonVerificationDoc` `license_or_degree` que ingresa a la cola de verificación del admin.

> Nota: el texto del PDF puede venir del rasterizador de `document-extraction` si el export de
> LinkedIn es escaneado, o de la capa de texto si es digital.

---

## 3. Exportación vCard (`src/lib/vcard.ts`)

Genera una tarjeta de contacto **vCard 3.0** (`\r\n`) compatible con iOS, Android, Outlook y macOS:

- `generateVCardData({ person, professions, cities, roles }): string`
- `downloadVCardFile(options): boolean` — crea un `.vcf` descargable llamado
  `{PrimerNombre}_{Apellido}_Recommend.vcf`.

Campos emitidos:
| Campo | Fuente |
| --- | --- |
| `N:` / `FN:` | apellido / primer nombre |
| `ORG:` | `Recommend.ar` |
| `TITLE:` | profesión principal declarada (`declared_professions[0]` → `name_es`) |
| `TEL;TYPE=CELL,VOICE` (pref) | primer teléfono público; `whatsapp` → `CELL,VOICE`, resto `WORK,VOICE` |
| `EMAIL;TYPE=INTERNET,WORK` | `person.email` o fallback `slug@recommend.ar` |
| `ADR;TYPE=WORK` | `work_address.street` + ciudad, o la dirección del primer `role.place` |
| `URL;TYPE=WORK` | URL pública del perfil `/es/p/{slug}` |
| `X-SOCIALPROFILE` | Instagram y LinkedIn de `social_links` |
| `NOTE:` | bio limpia + enlace oficial |

Uso: el botón "Guardar contacto" de `PublicProfileView.tsx` (~líneas 312/319) y en
`components/dashboard/ConnectionsManager.tsx` (~línea 115) para guardar contactos de la libreta.

---

## 4. Cobertura de pruebas

`npm test` ejecuta `src/lib/document-extraction/__tests__/extractors.test.ts` (y
`src/__tests__/security.test.ts`). Se validan la **clasificación determinista** y los **extractores**
(DNI, académico, capacitación) contra documentos de ejemplo.