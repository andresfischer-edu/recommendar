/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — Background Extraction Web Worker
 * Handles off-main-thread text parsing and normalization computations.
 */

self.onmessage = async (e: MessageEvent) => {
  const { type, payload, id } = e.data;

  if (type === 'PING') {
    self.postMessage({ id, type: 'PONG', result: 'ready' });
    return;
  }

  if (type === 'CLEAN_TEXT') {
    const text = payload?.text || '';
    const cleaned = text.replace(/\s+/g, ' ').trim();
    self.postMessage({ id, type: 'CLEAN_TEXT_SUCCESS', result: cleaned });
    return;
  }
};
