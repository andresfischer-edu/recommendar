/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Browser Capabilities Detector
 * Evaluates available client-side extraction features (Workers, WASM, OffscreenCanvas, BarcodeDetector).
 */

import { BrowserCapabilities } from './types';

let cachedCapabilities: BrowserCapabilities | null = null;

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (cachedCapabilities) {
    return cachedCapabilities;
  }

  const isBrowser = typeof window !== 'undefined';
  const unsupportedFeatures: string[] = [];

  // 1. Web Workers
  const webWorkers = isBrowser && typeof window.Worker !== 'undefined';
  if (!webWorkers) {
    unsupportedFeatures.push('Web Workers (procesamiento en segundo plano)');
  }

  // 2. WebAssembly
  const webAssembly =
    typeof WebAssembly === 'object' &&
    typeof WebAssembly.instantiate === 'function';
  if (!webAssembly) {
    unsupportedFeatures.push('WebAssembly (motores de cómputo de alta velocidad)');
  }

  // 3. OffscreenCanvas
  const offscreenCanvas = isBrowser && typeof (window as any).OffscreenCanvas !== 'undefined';

  // 4. Native BarcodeDetector API (Chromium / Android / ChromeOS)
  const barcodeDetector =
    isBrowser &&
    typeof (window as any).BarcodeDetector !== 'undefined';

  // 5. Canvas 2D Context
  let canvasRenderingContext2D = false;
  if (isBrowser && typeof document !== 'undefined') {
    try {
      const testCanvas = document.createElement('canvas');
      canvasRenderingContext2D = !!testCanvas.getContext('2d');
    } catch {
      canvasRenderingContext2D = false;
    }
  }
  if (!canvasRenderingContext2D) {
    unsupportedFeatures.push('Canvas 2D (manipulación de píxeles en navegador)');
  }

  // 6. createImageBitmap
  const createImageBitmapSupported =
    isBrowser && typeof window.createImageBitmap === 'function';

  const isFullyCapable = webWorkers && webAssembly && canvasRenderingContext2D;

  cachedCapabilities = {
    webWorkers,
    webAssembly,
    offscreenCanvas,
    barcodeDetector,
    canvasRenderingContext2D,
    createImageBitmap: createImageBitmapSupported,
    isFullyCapable,
    unsupportedFeatures,
  };

  return cachedCapabilities;
}
