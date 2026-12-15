/**
 * Lightweight diagnostic trail persisted in localStorage. Survives full page
 * reloads so we can inspect where a mobile session was interrupted (e.g. when
 * the browser restores a tab that was killed while the camera app was open).
 */

const KEY = 'recommend_ar_debug_trail';
const MAX = 80;

export interface DebugTrailEntry {
  t: string;
  ts: number;
}

export function dbg(tag: string): void {
  try {
    const raw = localStorage.getItem(KEY);
    const trail: DebugTrailEntry[] = raw ? JSON.parse(raw) : [];
    trail.push({ t: tag, ts: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(trail.slice(-MAX)));
  } catch {
    /* ignore storage failures */
  }
}

export function dbgTrail(): DebugTrailEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]') as DebugTrailEntry[];
  } catch {
    return [];
  }
}

export function dbgClear(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}