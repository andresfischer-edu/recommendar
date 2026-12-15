/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side OCR Engine Wrapper (Tesseract.js)
 * Executes OCR in a Web Worker without blocking the main UI thread.
 */

import { createWorker } from 'tesseract.js';
import { OCRResult, OCRBlock } from '../types';

let sharedWorkerPromise: Promise<any> | null = null;

/**
 * Initializes or reuses a Tesseract Web Worker
 */
async function getWorker(
  language = 'spa+eng',
  onProgress?: (percent: number, status: string) => void
) {
  const worker = await createWorker(language, 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.round((m.progress || 0) * 100);
        onProgress?.(pct, `Reconociendo texto (${pct}%)...`);
      } else if (m.status === 'loading tesseract core') {
        onProgress?.(15, 'Cargando motor OCR WASM...');
      } else if (m.status === 'loading language traineddata') {
        onProgress?.(30, 'Cargando modelos lingüísticos...');
      } else if (m.status === 'initializing api') {
        onProgress?.(45, 'Inicializando motor OCR...');
      }
    },
  });

  return worker;
}

/**
 * Runs client-side OCR on an image source with progress callbacks and timeout protection
 */
export async function runClientOCR(
  imageSource: Blob | File | HTMLCanvasElement | OffscreenCanvas | string,
  onProgress?: (percent: number, status: string) => void,
  options: { language?: string; timeoutMs?: number } = {}
): Promise<OCRResult> {
  const { language = 'spa', timeoutMs = 30000 } = options;

  let worker: any = null;

  // Timeout guard to prevent hanging UI
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Timeout de OCR excedido (${timeoutMs / 1000}s)`));
    }, timeoutMs);
  });

  const executionPromise = (async (): Promise<OCRResult> => {
    try {
      worker = await getWorker(language, onProgress);
      onProgress?.(50, 'Analizando caracteres y bloques...');

      const ret = await worker.recognize(imageSource as any);
      const data = ret.data;

      const blocks: OCRBlock[] = [];

      // Extract bounding boxes and confidence per word / line
      if (data.words && Array.isArray(data.words)) {
        for (const word of data.words) {
          if (word.text && word.text.trim()) {
            blocks.push({
              text: word.text.trim(),
              confidence: word.confidence,
              boundingBox: word.bbox
                ? {
                    x: word.bbox.x0,
                    y: word.bbox.y0,
                    width: word.bbox.x1 - word.bbox.x0,
                    height: word.bbox.y1 - word.bbox.y0,
                  }
                : undefined,
            });
          }
        }
      }

      const overallConfidence = Math.round(data.confidence || 0);

      return {
        text: data.text || '',
        confidence: overallConfidence,
        blocks,
      };
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // Ignore termination errors
        }
      }
    }
  })();

  try {
    return await Promise.race([executionPromise, timeoutPromise]);
  } catch (err: any) {
    console.warn('[RECOMMEND.AR OCR] Warning during OCR processing:', err?.message || err);
    // Return empty OCRResult with zero confidence rather than crashing
    return {
      text: '',
      confidence: 0,
      blocks: [],
    };
  }
}
