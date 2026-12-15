/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side Image Preprocessing
 * Uses Native Canvas API and OffscreenCanvas (when available) for fast, zero-dependency processing.
 */

export interface PreprocessedImageResult {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  dataUrl?: string;
  blob?: Blob;
  dispose: () => void;
}

const MAX_DIMENSION = 2000; // Limit longest dimension for OCR speed and memory safety

/**
 * Loads a File or Blob into an HTMLImageElement or ImageBitmap
 */
export async function loadImageSource(
  fileOrBlob: Blob | File
): Promise<{ source: CanvasImageSource; width: number; height: number; dispose: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(fileOrBlob);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => {
          try {
            bitmap.close();
          } catch {
            // ignore
          }
        },
      };
    } catch {
      // fallback to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        dispose: () => {
          URL.revokeObjectURL(url);
          img.src = '';
        },
      });
    };

    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo cargar la imagen para pre-procesamiento: ' + e));
    };

    img.src = url;
  });
}

/**
 * Preprocesses an image for optimal OCR:
 * 1. Downscales if exceeding MAX_DIMENSION
 * 2. Grayscale conversion
 * 3. Contrast stretching & thresholding (Otsu-style heuristic)
 */
export async function preprocessImageForOCR(
  fileOrBlob: Blob | File,
  options: {
    enhanceContrast?: boolean;
    binarize?: boolean;
    rotationDegrees?: number;
  } = {}
): Promise<PreprocessedImageResult> {
  const { enhanceContrast = true, binarize = false, rotationDegrees = 0 } = options;

  const { source, width: origW, height: origH, dispose: disposeSource } =
    await loadImageSource(fileOrBlob);

  // Compute scaled dimensions
  let targetW = origW;
  let targetH = origH;
  if (targetW > MAX_DIMENSION || targetH > MAX_DIMENSION) {
    if (targetW > targetH) {
      targetH = Math.round((targetH * MAX_DIMENSION) / targetW);
      targetW = MAX_DIMENSION;
    } else {
      targetW = Math.round((targetW * MAX_DIMENSION) / targetH);
      targetH = MAX_DIMENSION;
    }
  }

  // Handle rotation swap
  const isRotated90or270 = rotationDegrees % 180 !== 0;
  const canvasW = isRotated90or270 ? targetH : targetW;
  const canvasH = isRotated90or270 ? targetW : targetH;

  // Create canvas
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;

  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      canvas = new OffscreenCanvas(canvasW, canvasH);
      ctx = canvas.getContext('2d') as any;
    } catch {
      canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      ctx = canvas.getContext('2d');
    }
  } else {
    canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    ctx = canvas.getContext('2d');
  }

  if (!ctx) {
    disposeSource();
    throw new Error('No se pudo obtener el contexto Canvas 2D en el navegador.');
  }

  // Draw with rotation if requested
  if (rotationDegrees !== 0) {
    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate((rotationDegrees * Math.PI) / 180);
    ctx.drawImage(source, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();
  } else {
    ctx.drawImage(source, 0, 0, targetW, targetH);
  }

  // Pixel manipulation: Grayscale & Contrast
  if (enhanceContrast || binarize) {
    const imgData = ctx.getImageData(0, 0, canvasW, canvasH);
    const data = imgData.data;
    const len = data.length;

    // First pass: grayscale luminance & find min/max for contrast stretching
    let minLum = 255;
    let maxLum = 0;
    const lums = new Uint8Array(len / 4);

    for (let i = 0, j = 0; i < len; i += 4, j++) {
      // Rec 709 luminance weights
      const lum = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      lums[j] = lum;
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
    }

    const range = maxLum - minLum || 1;
    // Heuristic threshold: roughly mid-point of distribution
    const threshold = (minLum + maxLum) / 2;

    for (let i = 0, j = 0; i < len; i += 4, j++) {
      let val = lums[j];

      if (enhanceContrast) {
        // Stretch histogram across 0-255
        val = Math.round(((val - minLum) / range) * 255);
      }

      if (binarize) {
        // High contrast binarization for crisp text
        val = val > threshold ? 255 : 0;
      }

      data[i] = val;     // R
      data[i + 1] = val; // G
      data[i + 2] = val; // B
    }

    ctx.putImageData(imgData, 0, 0);
  }

  disposeSource();

  return {
    canvas,
    width: canvasW,
    height: canvasH,
    originalWidth: origW,
    originalHeight: origH,
    dispose: () => {
      if ('width' in canvas && 'height' in canvas) {
        // shrink canvas memory
        canvas.width = 1;
        canvas.height = 1;
      }
    },
  };
}
