import { breakpoints, saveData } from '../styles/tokens/breakpoints';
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
      if (!look) continue;
      // Each mesh takes a GPU context and a full-size buffer, so it only mounts once its section is within a screen
      // of view (the CTA sits at the very bottom). Until it draws, the CSS orbs show, as they would anyway.
      new IntersectionObserver(
        (entries, io) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          mountMesh(c, look);
        },
        { rootMargin: '100% 0px' },
      ).observe(c);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2000 });
  else setTimeout(start, 200);
}

/**
 * Swaps the hero's flat Play-P for the 3D one. Three.js (about 130 KB) is fetched after the page has loaded on
 * desktop, and only after the first scroll, tap or key on phones, and never with reduced motion or Save-Data (the
 * still mark stays for both).
 */
export function initPlayMark(): void {
  const host = document.querySelector<HTMLElement>('.hero .mark');
  if (!host || saveData() || !matchMedia(breakpoints.motionOk).matches) return;
  // On desktop it loads by itself once the page has finished loading and the main thread is free (so it never slows
  // the first paint), or sooner if the visitor starts interacting. On phones it waits for that first interaction.
  const events = ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'] as const;
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    events.forEach((ev) => removeEventListener(ev, go));
    // The WebGL check opens a GPU context, which can block for 100 ms to a second while the GPU process starts. It
    // runs here, after the triggering event has painted, never while the page is parsing or the visitor is waiting.
    requestAnimationFrame(() =>
      setTimeout(() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe || softwareGl(probe)) return;
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        void import('./gl/playmark').then((m) => m.mountPlayMark(host));
      }, 0),
    );
  };
  events.forEach((ev) => addEventListener(ev, go, { once: true, passive: true }));
  // Phones (the same test that skips the hero shader) wait for that first interaction, so the 137 KB never loads
  // on a visit that doesn't scroll or tap.
  if (matchMedia(breakpoints.phone).matches) return;
  const idle = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 });
    else setTimeout(go, 300);
  };
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
