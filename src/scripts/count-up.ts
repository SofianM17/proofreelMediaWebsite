import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Work stats count up once, from 0, when 40% of the row is in view (1.4 s, ease-out). The numbers are aria-hidden
 * (screen readers get the sr-only spoken value), and without JS or with reduced motion the final numbers just show.
 */
export function initCountUp(): void {
  const row = document.querySelector<HTMLElement>('[data-stats]');
  if (!row || !matchMedia(breakpoints.motionOk).matches || !('IntersectionObserver' in window)) return;
  const els = Array.from(row.querySelectorAll<HTMLElement>('[data-count]'));
  const targets = els.map((el) => {
    const text = (el.textContent ?? '').trim();
    const to = parseInt(text, 10);
    const suffix = text.slice(String(to).length);
    return { el, to, suffix };
  });

  const render = (k: number) => {
    for (const t of targets) t.el.textContent = `${Math.round(t.to * k)}${t.suffix}`;
  };

  // Only zero the numbers if the row is still below the fold, so nobody sees a number drop to 0.
  if (row.getBoundingClientRect().top < window.innerHeight) return;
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
