/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side Barcode & 2D Code Scanner
 * Scans PDF417 (Argentine DNI), QR codes, and Code 128.
 * Prioritizes native BarcodeDetector API if available, with robust ZXing fallback.
 */

import {
  BrowserMultiFormatReader,
  BarcodeFormat,
  DecodeHintType,
  BinaryBitmap,
  HybridBinarizer,
  RGBLuminanceSource,
  PDF417Reader,
} from '@zxing/library';
import { BarcodeResult } from '../types';

/**
 * Scans an image source (Canvas, ImageBitmap, or HTMLImageElement) for barcodes
 */
export async function scanBarcodesFromCanvas(
  canvas: HTMLCanvasElement | OffscreenCanvas
): Promise<BarcodeResult[]> {
  const results: BarcodeResult[] = [];

  // 1. Try Native BarcodeDetector API first if available
  if (typeof window !== 'undefined' && (window as any).BarcodeDetector) {
    try {
      const formats = ['pdf417', 'qr_code', 'code_128', 'data_matrix', 'code_39'];
      const detector = new (window as any).BarcodeDetector({ formats });
      const detected = await detector.detect(canvas as any);

      if (detected && detected.length > 0) {
        for (const item of detected) {
          results.push({
            format: (item.format || 'BARCODE').toUpperCase(),
            rawValue: item.rawValue || '',
            boundingBox: item.boundingBox
              ? {
                  x: item.boundingBox.x,
                  y: item.boundingBox.y,
                  width: item.boundingBox.width,
                  height: item.boundingBox.height,
                }
              : undefined,
          });
        }
        return results;
      }
    } catch {
      // Fall through to ZXing
    }
  }

  // 2. ZXing Fallback
  try {
    let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
    if ('getContext' in canvas) {
      ctx = canvas.getContext('2d') as any;
    }

    if (!ctx) return results;

    const width = canvas.width;
    const height = canvas.height;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Convert RGBA to grayscale luminance array
    const luminances = new Uint8ClampedArray(width * height);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      luminances[j] = (data[i] * 306 + data[i + 1] * 601 + data[i + 2] * 117) >> 10;
    }

    const lumSource = new RGBLuminanceSource(luminances, width, height);
    const binarizer = new HybridBinarizer(lumSource);
    const binaryBitmap = new BinaryBitmap(binarizer);

    // Hints
    const hints = new Map<DecodeHintType, any>();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.PDF_417,
      BarcodeFormat.QR_CODE,
      BarcodeFormat.CODE_128,
    ]);
    hints.set(DecodeHintType.TRY_HARDER, true);

    // Try PDF417 specific reader first (most common for Argentine DNI)
    try {
      const pdfReader = new PDF417Reader();
      const pdfResult = pdfReader.decode(binaryBitmap, hints);
      if (pdfResult && pdfResult.getText()) {
        results.push({
          format: 'PDF_417',
          rawValue: pdfResult.getText(),
        });
      }
    } catch {
      // no PDF417 found
    }

    // Try multi-format reader if no PDF417 or to find QR
    if (results.length === 0) {
      try {
        const reader = new BrowserMultiFormatReader(hints);
        const zResult = reader.decodeBitmap(binaryBitmap);
        if (zResult && zResult.getText()) {
          const fmt = zResult.getBarcodeFormat();
          let formatName = 'BARCODE';
          if (fmt === BarcodeFormat.QR_CODE) formatName = 'QR_CODE';
          else if (fmt === BarcodeFormat.PDF_417) formatName = 'PDF_417';
          else if (fmt === BarcodeFormat.CODE_128) formatName = 'CODE_128';

          results.push({
            format: formatName,
            rawValue: zResult.getText(),
          });
        }
      } catch {
        // no barcodes detected
      }
    }
  } catch (err: any) {
    console.debug('[RECOMMEND.AR Barcode] Scan non-fatal message:', err?.message || err);
  }

  return results;
}
