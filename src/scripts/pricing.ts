/**
 * Pricing enhancements (every price is already on the page without them):
 * - The motion graphics switch: shows the switch, flips data-mg on the section (CSS crossfades each price to its
 *   built-in "with motion graphics" value) and announces the new prices in a polite live region.
 * - The phone plan carousel: position dots, and a tab stop only while the row actually scrolls.
 */
export function initPricing(): void {
  const sec = document.querySelector<HTMLElement>('[data-pricing]');
  if (!sec) return;
  initSwitch(sec);
  initCarousel(sec);
}

function initSwitch(sec: HTMLElement): void {
  const sw = sec.querySelector<HTMLButtonElement>('[data-mg-switch]');
  const live = sec.querySelector<HTMLElement>('[data-mg-live]');
  const note = sec.querySelector<HTMLElement>('[data-mg-note]');
  const staticLine = sec.querySelector<HTMLElement>('[data-mg-static]');
  if (!sw || !live) return;
  sw.hidden = false;
  if (note) note.hidden = false;
  if (staticLine) staticLine.hidden = true;

  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    sec.dataset.mg = on ? 'on' : 'off';
    live.textContent = (on ? live.dataset.on : live.dataset.off) ?? '';
  });
}

function initCarousel(sec: HTMLElement): void {
  const row = sec.querySelector<HTMLElement>('[data-plans]');
  const dotsWrap = sec.querySelector<HTMLElement>('[data-plan-dots]');
  if (!row) return;
  const dots = dotsWrap ? Array.from(dotsWrap.children) : [];
  if (dotsWrap) dotsWrap.hidden = false;

  const update = () => {
    const scrolls = row.scrollWidth > row.clientWidth + 1;
    if (scrolls) row.setAttribute('tabindex', '0');
    else row.removeAttribute('tabindex');
    // Which card is in front: the visible order, not the DOM order (Monthly is first on phones).
    const cards = Array.from(row.children) as HTMLElement[];
    const left = row.getBoundingClientRect().left;
    const ordered = cards
      .filter((c) => c.offsetWidth > 0)
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    let at = 0;
    let best = Infinity;
    ordered.forEach((c, i) => {
      const d = Math.abs(c.getBoundingClientRect().left - left);
      if (d < best) {
        best = d;
        at = i;
      }
    });
    dots.forEach((d, i) => d.classList.toggle('is-on', i === at));
  };

  let ticking = false;
  row.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    },
    { passive: true },
  );
  new ResizeObserver(update).observe(row);
  update();
}
