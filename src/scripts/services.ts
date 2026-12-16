import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Services D1. CSS does the pinning (position: sticky) and decides whether this view shows at all; this script only
 * reads the scroll position (passive listener, one rAF per frame) and sets:
 * - the active step: rolling counter, step list and phone tabs (aria-current="step" on the active button);
 * - each step's fill (--f) and the phone progress line (--pp);
 * - the covered card's depth: it shrinks to 94% and darkens while the next card travels up to the pin line;
 * - a short eased lock and release around the pin, so the block slows to a stop instead of snapping.
 * Clicking a step scrolls its card to its pinned spot. Nothing here runs under reduced motion.
 */
export function initServices(): void {
  const sec = document.querySelector<HTMLElement>('[data-svc]');
  if (!sec) return;
  // The script ran (data-enhance, Base.astro): D1 can stay.
  sec.classList.add('is-ready');
  if (!matchMedia(breakpoints.motionOk).matches) return;

  const stack = sec.querySelector<HTMLElement>('[data-svc-stack]')!;
  const split = sec.querySelector<HTMLElement>('[data-svc-split]')!;
  const pin = sec.querySelector<HTMLElement>('[data-svc-pin]')!;
  const tabs = sec.querySelector<HTMLElement>('[data-svc-tabs]')!;
  const cards = Array.from(sec.querySelectorAll<HTMLElement>('[data-svc-card]'));
  const shades = cards.map((c) => c.querySelector<HTMLElement>('.svc-card__shade'));
  const fills = Array.from(sec.querySelectorAll<HTMLElement>('[data-svc-fill]'));
  const marks = Array.from(sec.querySelectorAll<HTMLElement>('[data-svc-step]'));
  const buttons = Array.from(sec.querySelectorAll<HTMLButtonElement>('[data-svc-go]'));
  const rolls = Array.from(sec.querySelectorAll<HTMLElement>('[data-svc-roll]'));
  const last = cards.length - 1;
  let step = -1;
  let off = 0;

  const setStep = (i: number) => {
    if (i === step) return;
    step = i;
    for (const r of rolls) r.style.transform = `translateY(${-i * 0.85}em)`;
    for (const el of marks) {
      const s = Number(el.dataset.svcStep);
      el.classList.toggle('is-on', s === i);
      el.classList.toggle('is-done', s < i);
    }
    for (const b of buttons) {
      if (Number(b.dataset.svcGo) === i) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    }
  };

  // The left side is taller than a card: CSS pads the split by the difference so both pin and unpin together.
  const pinx = () => sec.style.setProperty('--pinx', `${Math.max(0, pin.offsetHeight - cards[0].offsetHeight)}px`);

  // Shared geometry, from layout positions (not transformed ones): where each card's natural top is and where it pins.
  // Measured only when the layout can have changed (resize, fonts, content above growing), never per scroll frame:
  // reading styles and boxes right after the frame's style writes would force a layout on every frame.
  const measure = () => {
    const c = cards[0];
    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    return {
      h: c.offsetHeight,
      step: c.offsetHeight + gap,
      top: parseFloat(getComputedStyle(c).top) || 0,
      s0: stack.getBoundingClientRect().top + window.scrollY - off,
      stackH: stack.offsetHeight,
      vh: window.innerHeight,
    };
  };
  let g = measure();
  // How much scroll the eased lock and release take: desktop only, since on phones the tab bar pins on its own.
  const easeD = () => (matchMedia(breakpoints.phone).matches ? 0 : Math.min(140, g.vh * 0.14));
  // The quadratic bump around one pin edge: 0 outside it, rising to D/4 at the edge itself, signed for lock or release.
  const bump = (y: number, at: number, D: number, sign: number) => {
    if (!D || y <= at - D || y >= at + D) return 0;
    const u = (y - (at - D)) / (2 * D);
    return sign * D * (u <= 0.5 ? u * u : (1 - u) ** 2);
  };

  let ticking = false;
  // Whether the section is within a screen of the viewport. Off screen the scroll handler does nothing at all.
  let near = false;
  const frame = () => {
    ticking = false;
    const y = window.scrollY;
    const endLast = g.s0 + last * g.step - g.top + Math.max(1, g.stackH - last * g.step - g.h);

    // A step starts filling when its card's top reaches 55% of the viewport (the counter flips there too) and is
    // full once the next card is fully in view.
    let total = 0;
    let active = 0;
    for (const el of fills) {
      const i = Number(el.dataset.svcFill);
      const start = g.s0 + i * g.step - g.vh * 0.55;
      const end = i === last ? endLast : g.s0 + (i + 1) * g.step + g.h - g.vh;
      const f = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)));
      el.style.setProperty('--f', f.toFixed(4));
      total += f;
      if (y >= start) active = i;
    }
    tabs.style.setProperty('--pp', (total / cards.length).toFixed(4));
    setStep(active);

    // Card depth: card i shrinks and darkens as card i + 1 travels from the bottom of the screen to the pin line.
    cards.forEach((card, i) => {
      if (i === last) return;
      const nextTop = g.s0 + (i + 1) * g.step - y;
      const p = Math.max(0, Math.min(1, (g.vh - nextTop) / Math.max(1, g.vh - g.top)));
      card.style.transform = p > 0 ? `scale(${(1 - 0.06 * p).toFixed(4)})` : '';
      const shade = shades[i];
      if (shade) shade.style.opacity = (0.45 * p).toFixed(3);
    });

    // Ease into and out of the pin: around the lock (y0) and release (y1) the block follows a quadratic curve over
    // 2 * D of scroll.
    const D = easeD();
    const o = bump(y, g.s0 - g.top, D, 1) || bump(y, endLast, D, -1);
    if (o !== off) {
      off = o;
      split.style.transform = o ? `translateY(${o.toFixed(2)}px)` : '';
    }
  };
  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  };

  // A step button scrolls so its card sits in its pinned spot (step 1 lands just past the ease-in).
  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.svcGo);
      window.scrollTo({ top: g.s0 + i * g.step - g.top + (i === 0 ? easeD() : 2), behavior: 'smooth' });
      setStep(i);
    });
  }

  const relayout = () => {
    pinx();
    g = measure();
    request();
  };
  relayout();
  window.addEventListener(
    'scroll',
    () => {
      if (near) request();
    },
    { passive: true },
  );
  // One more frame on the way out too, so fills and card depth settle on their end state before the section rests.
  new IntersectionObserver(
    (entries) => {
      near = entries.some((e) => e.isIntersecting);
      request();
    },
    { rootMargin: '100% 0px' },
  ).observe(sec);
  window.addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);
  // Content above growing or shrinking (images, an opened FAQ above a page's Services) moves where the stack starts.
  let queued = false;
  new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      relayout();
    });
  }).observe(document.body);
}
