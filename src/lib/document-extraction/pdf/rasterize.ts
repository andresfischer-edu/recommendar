/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Client-Side PDF Page Rasterizer
 * Renders scanned PDF pages to HTMLCanvasElement for OCR fallback.
 * Explicitly releases canvas memory and viewports after processing.
 */

import * as pdfjsLib from 'pdfjs-dist';

export interface RasterizedPDFPage {
  pageNumber: number;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dispose: () => void;
}

/**
 * Rasterizes a specific PDF page to canvas at ~200-300 DPI scale for OCR
 */
export async function rasterizePDFPage(
  fileOrBuffer: Blob | ArrayBuffer,
  pageNumber: number,
  targetDpiScale = 2.0 // Scale factor (2.0 = ~144-200 DPI suitable for OCR)
): Promise<RasterizedPDFPage> {
  let arrayBuffer: ArrayBuffer;
  if (fileOrBuffer instanceof Blob) {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  } else {
    arrayBuffer = fileOrBuffer;
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    disableRange: true,
  } as any);

  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(pageNumber);

  try {
    const viewport = page.getViewport({ scale: targetDpiScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo inicializar el contexto 2D para rasterizar la página PDF.');
    }

    const renderContext: any = {
      canvasContext: context,
      viewport,
      canvas,
    };

    await page.render(renderContext).promise;

    return {
      pageNumber,
      canvas,
      width: canvas.width,
      height: canvas.height,
      dispose: () => {
        canvas.width = 1;
        canvas.height = 1;
      },
    };
  } finally {
    page.cleanup();
  }
}
