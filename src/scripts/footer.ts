import { pad2 } from '../lib/format';
import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Footer:
 * - The record light: when the footer first scrolls into view the "Proof." period hops across the word to its
 *   place, and the REC dot starts blinking once a second.
 *   It only blinks while the footer is on screen, so it costs nothing elsewhere on the page.
 * - The REC counter: the seconds this page has really been visible (paused while the tab is hidden). The digits are
 *   aria-hidden; the sentence around them carries the meaning. Not shown under reduced motion, where a ticking
 *   clock is exactly the kind of movement people asked to avoid.
 */
export function initFooter(): void {
  const footer = document.querySelector<HTMLElement>('.site-footer--full');
  if (!footer || !matchMedia(breakpoints.motionOk).matches) return;

  const tallies = Array.from(footer.querySelectorAll<HTMLElement>('[data-tally]'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries.some((e) => e.isIntersecting);
        for (const t of tallies) t.classList.toggle('is-tally', on);
        if (on) footer.querySelector('[data-hop]')?.classList.add('is-hop');
      },
      { threshold: 0.3 },
    );
    io.observe(footer);
  }

  const tc = footer.querySelector<HTMLElement>('[data-tc]');
  const out = footer.querySelector<HTMLElement>('[data-tc-out]');
  if (!tc || !out) return;
  tc.hidden = false;
  let sec = 0;
  // The count keeps going all visit, but the digits are only rewritten while the counter is on screen.
  let seen = !('IntersectionObserver' in window);
  const render = () => {
    out.textContent = `REC ${pad2(Math.floor(sec / 3600))}:${pad2(Math.floor(sec / 60) % 60)}:${pad2(sec % 60)}`;
  };
  if (!seen) {
    new IntersectionObserver((entries) => {
      seen = entries.some((e) => e.isIntersecting);
      if (seen) render();
    }).observe(tc);
  }
  window.setInterval(() => {
    if (document.hidden) return;
    sec += 1;
    if (seen) render();
  }, 1000);
}
