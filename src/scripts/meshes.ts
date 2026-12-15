import { breakpoints } from '../styles/tokens/breakpoints';
import { meshAllowed, mountMesh, softwareGl, type MeshOptions } from './gl/mesh';

/** Mesh settings per section: near-black base, a record-red and a cornflower light, as on the brand board. */
const looks: Record<string, MeshOptions> = {
  hero: { colors: ['#0d0d0e', '#7a3025', '#0d0d0e', '#2b4170', '#0d0d0e'], pan: [-1, 0.08] },
  cta: { colors: ['#161618', '#7a3025', '#161618', '#2b4170', '#161618'], pan: [0, 0], offset: 40, seed: 7 },
};

/** Starts each section's mesh once the page is idle, so it never competes with first paint. */
export function initMeshes(): void {
  if (!meshAllowed()) return;
  const start = () => {
    for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas[data-mesh]')) {
      const look = looks[c.dataset.mesh ?? ''];
      if (look) mountMesh(c, look);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2000 });
  else setTimeout(start, 200);
}

/**
 * Swaps the hero's flat Play-P for the 3D one. Three.js (about 130 KB) is fetched only after the visitor first
 * moves, scrolls, taps or types, so it never weighs on the first load, and never with reduced motion or Save-Data
 * (the still mark stays for both).
 */
export function initPlayMark(): void {
  const host = document.querySelector<HTMLElement>('.hero .mark');
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!host || conn?.saveData || !matchMedia(breakpoints.motionOk).matches) return;
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe || softwareGl(probe)) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const events = ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'] as const;
  const go = () => {
    events.forEach((ev) => removeEventListener(ev, go));
    void import('./gl/playmark').then((m) => m.mountPlayMark(host));
  };
  events.forEach((ev) => addEventListener(ev, go, { once: true, passive: true }));
}
