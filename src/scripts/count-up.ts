import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Work stats count up once (from data-count: 0, or 1 for a multiple like 5x), when 40% of the row is in view (1.4 s, ease-out). The numbers are aria-hidden
 * (screen readers get the sr-only spoken value), and without JS or with reduced motion the final numbers just show.
 * The server renders the final numbers (the no-JS view). With JS and motion, CSS (src/styles/layout.css) keeps them
 * hidden until the row is .is-ready, so the first number anyone sees is the starting one, never the final one first.
 */
export function initCountUp(): void {
  // Each section that shows stats calls this; a row already set up is left alone.
  const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-stats]:not(.is-ready)'));
  if (!matchMedia(breakpoints.motionOk).matches || !('IntersectionObserver' in window)) {
    for (const row of rows) row.classList.add('is-ready');
    return;
  }
  // Each [data-stats] group (the studio numbers, then each case row) counts when it comes into view.
  for (const row of rows) countRow(row);
}

function countRow(row: HTMLElement): void {
  const els = Array.from(row.querySelectorAll<HTMLElement>('[data-count]'));
  const targets = els.map((el) => {
    const text = (el.textContent ?? '').trim();
    const to = parseInt(text, 10);
    const suffix = text.slice(String(to).length);
    return { el, from: Number(el.dataset.count) || 0, to, suffix };
  });

  const render = (k: number) => {
    for (const t of targets) t.el.textContent = `${Math.round(t.from + (t.to - t.from) * k)}${t.suffix}`;
  };

  // Swap in the starting value, then let the row show. If the row is already on screen, as on tall monitors or when
  // the browser restores a scroll position, the observer fires at once and the count plays then.
  render(0);
  row.classList.add('is-ready');

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const dur = 1400;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        render(1 - Math.pow(1 - t, 3));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { threshold: 0.4 },
  );
  io.observe(row);
}
