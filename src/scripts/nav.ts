/**
 * Header enhancements (the nav works fully without them):
 * - The "hop" dot: a red record light that drops in on the first hovered or focused link, hops between links, and
 *   hops into the Book a call button's own dot. Desktop only; the dot is aria-hidden decoration.
 * - The phone menu (<details>) closes on a link tap, a tap on the backdrop, or Escape (focus returns to the toggle).
 */
export function initNav(): void {
  const nav = document.querySelector<HTMLElement>('.site-header .nav');
  if (!nav) return;
  initDot(nav);
  initMenu(nav);
}

function initDot(nav: HTMLElement): void {
  const dot = nav.querySelector<HTMLElement>('.ndot');
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('.nav__link'));
  const cta = nav.querySelector<HTMLElement>('.nav__cta');
  if (!dot || !links.length) return;

  let on = false;
  let current: Element | null = null;
  let flip = false;

  const place = (x: number, y: number) => {
    dot.style.transform = `translate(${x}px, ${y}px)`;
  };
  const hop = () => {
    flip = !flip;
    dot.classList.remove('is-entering', 'is-hop-a', 'is-hop-b');
    dot.classList.add('is-moving', flip ? 'is-hop-a' : 'is-hop-b');
  };
  // Positions are relative to the nav, which is the dot's containing block.
  const navBox = () => nav.getBoundingClientRect();

  const toLink = (a: HTMLAnchorElement) => {
    if (on && current === a) return;
    const n = navBox();
    const r = a.getBoundingClientRect();
    const x = r.left - n.left + r.width / 2;
    const y = r.top - n.top + 6;
    nav.removeAttribute('data-dot');
    if (on) {
      hop();
      place(x, y);
    } else {
      // First arrival: jump there unseen, then drop in.
      dot.classList.remove('is-moving', 'is-hop-a', 'is-hop-b');
      place(x, y);
      void dot.offsetWidth;
      dot.classList.add('is-entering');
    }
    on = true;
    current = a;
    dot.classList.add('is-on');
  };

  const toCta = () => {
    // Only hop into the button when arriving from a link; straight onto the button, its own dot drops in.
    if (!cta || !on || current === cta) return;
    const n = navBox();
    const r = cta.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(cta).getPropertyValue('--pad')) || 26;
    hop();
    place(r.left - n.left + pad - 6.5, r.top - n.top + r.height / 2 - 3);
    nav.dataset.dot = 'cta';
    current = cta;
  };

  const off = () => {
    if (!on) return;
    on = false;
    current = null;
    dot.classList.remove('is-on');
    nav.removeAttribute('data-dot');
  };

  const onEnter = (e: Event) => {
    const t = e.target as Element | null;
    const a = t?.closest<HTMLAnchorElement>('.nav__link');
    if (a) return toLink(a);
    if (cta && t && cta.contains(t)) return toCta();
  };

  nav.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType === 'touch') return;
    onEnter(e);
  });
  nav.addEventListener('pointerleave', off);
  nav.addEventListener('focusin', onEnter);
  nav.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (!next || !nav.contains(next)) off();
  });
}

function initMenu(nav: HTMLElement): void {
  const menu = nav.querySelector<HTMLDetailsElement>('details.menu');
  if (!menu) return;
  const close = (refocus: boolean) => {
    menu.open = false;
    if (refocus) menu.querySelector('summary')?.focus();
  };
  menu.addEventListener('click', (e) => {
    const t = e.target as Element;
    // A link inside the panel, or the backdrop (the details element's own ::before, so the target is the details).
    if (t === menu || t.closest('.menu__panel a')) close(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) close(true);
  });
  // Close when focus or a tap leaves the menu.
  document.addEventListener('click', (e) => {
    if (menu.open && !menu.contains(e.target as Node)) close(false);
  });
}
