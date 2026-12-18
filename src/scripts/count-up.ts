import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Stat rows count up once, when 40% of the row is in view. CSS does the counting (src/styles/layout.css, 1.4 s,
 * ease-out); this only marks each row .is-ready (it shows, at its starting value) and then .is-in.
 */
export function initCountUp(): void {
  // Each section that shows stats calls this; a row already set up is left alone.
  const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-stats]:not(.is-ready)'));
  const io = matchMedia(breakpoints.motionOk).matches
    ? new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add('is-in');
            io?.unobserve(e.target);
          }
        },
        { threshold: 0.4 },
      )
    : null;
  for (const row of rows) {
    row.classList.add('is-ready');
    io?.observe(row);
  }
}
