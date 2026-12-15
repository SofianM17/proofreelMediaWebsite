import { breakpoints } from '../styles/tokens/breakpoints';

/** Rolls the H1 phrase through each pair once, every 2.8 s, and stops back on the first. Skipped under reduced motion. */
export function initHero(): void {
  const rolls = Array.from(document.querySelectorAll<HTMLElement>('.hero [data-roll]'));
  if (!rolls.length || !matchMedia(breakpoints.motionOk).matches) return;
  const words = rolls.map((r) => Array.from(r.children) as HTMLElement[]);
  const n = words[0].length;
  let idx = 0;

  const show = (next: number) => {
    const prev = idx;
    for (const set of words) {
      set.forEach((w, i) => {
        w.classList.toggle('is-on', i === next);
        w.classList.toggle('is-out', i === prev && i !== next);
      });
    }
    idx = next;
  };

  const timer = window.setInterval(() => {
    if (document.hidden) return;
    const next = (idx + 1) % n;
    show(next);
    if (next === 0) window.clearInterval(timer);
  }, 2800);
}
