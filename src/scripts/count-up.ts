import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Work stats count up once (from data-count: 0, or 1 for a multiple like 5x), when 40% of the row is in view (1.4 s, ease-out). The numbers are aria-hidden
 * (screen readers get the sr-only spoken value), and without JS or with reduced motion the final numbers just show.
 */
export function initCountUp(): void {
  if (!matchMedia(breakpoints.motionOk).matches || !('IntersectionObserver' in window)) return;
  // Each [data-stats] group (the studio numbers, then each case row) counts when it comes into view.
  for (const row of document.querySelectorAll<HTMLElement>('[data-stats]')) countRow(row);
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

  // Start from the first value straight away (this runs before the first paint in practice). If the row is already
  // on screen, as on tall monitors or when the browser restores a scroll position, the observer fires at once and
  // the count plays then.
  render(0);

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
