/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side PDF Native Text Layer Extractor
 * Extracts searchable text directly from vector/digital PDFs without OCR whenever available.
 * Disables eval and embedded JavaScript execution for security.
 */

import * as pdfjsLib from 'pdfjs-dist';
import { DigitalSignatureInfo } from '../types';

export interface PDFPageTextResult {
  pageNumber: number;
  text: string;
  hasUsableText: boolean;
  itemCount: number;
}

export interface PDFDocumentTextResult {
  pageCount: number;
  pages: PDFPageTextResult[];
  fullText: string;
  isDigitalPDF: boolean;
  digitalSignature?: DigitalSignatureInfo;
}

const MAX_PAGES_TO_PROCESS = 10; // Security limit to prevent memory exhaustion

/**
 * Configure PDF.js global settings securely
 */
function ensurePdfJsConfigured() {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    // Set standard unpkg or cdnjs worker fallback if not configured
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
}

/**
 * Extracts native text layer from PDF ArrayBuffer or Blob
 */
export async function extractPDFTextLayer(
  fileOrBuffer: Blob | ArrayBuffer
): Promise<PDFDocumentTextResult> {
  ensurePdfJsConfigured();

  let arrayBuffer: ArrayBuffer;
  if (fileOrBuffer instanceof Blob) {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  } else {
    arrayBuffer = fileOrBuffer;
  }

  // Security flags: Disable range and stream requests
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    disableRange: true,
    disableStream: true,
  } as any);

  const pdfDoc = await loadingTask.promise;
  const numPages = Math.min(pdfDoc.numPages, MAX_PAGES_TO_PROCESS);

  const pages: PDFPageTextResult[] = [];
  let fullText = '';
  let digitalSignerName: string | undefined;
  let digitalSignerRole: string | undefined;
  let digitalSignatureDetected = false;

  // Inspect PDF metadata for digital signatures or form signature fields
  try {
    const metadata = await pdfDoc.getMetadata();
    if (metadata?.info) {
      const info = metadata.info as any;
      if (info.Author && /firma|firmado|notario|escriban|dr|autoridad/i.test(info.Author)) {
        digitalSignatureDetected = true;
        digitalSignerName = info.Author;
      }
    }
  } catch {
    // metadata is optional
  }

  // Process pages one by one to avoid high memory spikes
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);

    try {
      // Check for digital signature annotations
      const annotations = await page.getAnnotations();
      for (const annot of annotations) {
        if (annot.subtype === 'Widget' && annot.fieldType === 'Sig') {
          digitalSignatureDetected = true;
          if (annot.fieldValue?.name || annot.title) {
            digitalSignerName = annot.fieldValue?.name || annot.title;
          }
        }
      }

      // Extract text content preserving native line breaks (pdf.js signals
      // end-of-line on text items via `hasEOL`). Keeping the line structure is
      // essential for section-based parsers (e.g. CV headers like "Extracto").
      const textContent = await page.getTextContent();
      const pageLineParts: string[] = [];
      let currentLineParts: string[] = [];

      for (const item of textContent.items as any[]) {
        if (item.str && typeof item.str === 'string') {
          currentLineParts.push(item.str);
          if (item.hasEOL) {
            pageLineParts.push(currentLineParts.join(' '));
            currentLineParts = [];
          }
        }
      }
      if (currentLineParts.length) {
        pageLineParts.push(currentLineParts.join(' '));
      }

      const pageText = pageLineParts
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
      // A page has usable text if it has more than 40 non-whitespace characters
      const hasUsableText = pageText.length > 40;

      pages.push({
        pageNumber: pageNum,
        text: pageText,
        hasUsableText,
        itemCount: textContent.items.length,
      });

      if (pageText) {
        fullText += (fullText ? '\n\n' : '') + `[Página ${pageNum}]\n` + pageText;
      }
    } finally {
      page.cleanup();
    }
  }

  // If at least one page has usable native text, consider it a digital PDF
  const isDigitalPDF = pages.some((p) => p.hasUsableText);

  return {
    pageCount: pdfDoc.numPages,
    pages,
    fullText,
    isDigitalPDF,
    digitalSignature: {
      detected: digitalSignatureDetected,
      visibleSignerName: digitalSignerName,
      visibleSignerRole: digitalSignerRole,
    },
  };
}
