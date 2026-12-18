/**
 * Header enhancements (the nav works fully without them):
 * - The "hop" dot: a red record light that drops in on the first hovered or focused link, hops between links, and
 *   hops into the Book a call button's own dot. Desktop only; the dot is aria-hidden decoration.
 * - The phone menu (a popover, which closes itself on Escape or a tap outside) also closes on a link tap.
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
  // CSS places the dot on whichever element carries .ndot-at (anchor positioning); without it, there is no dot.
  if (!dot || !links.length || !CSS.supports('anchor-name', '--a')) return;

  let on = false;
  let current: Element | null = null;
  let flip = false;

  const anchorTo = (el: Element) => {
    current?.classList.remove('ndot-at');
    el.classList.add('ndot-at');
    current = el;
  };
  const hop = () => {
    flip = !flip;
    dot.classList.remove('is-entering', 'is-hop-a', 'is-hop-b');
    dot.classList.add('is-moving', flip ? 'is-hop-a' : 'is-hop-b');
  };

  const toLink = (a: HTMLAnchorElement) => {
    if (on && current === a) return;
    nav.removeAttribute('data-dot');
    if (on) {
      hop();
      anchorTo(a);
    } else {
      // First arrival: jump there unseen, then drop in.
      dot.classList.remove('is-moving', 'is-hop-a', 'is-hop-b');
      anchorTo(a);
      void dot.offsetWidth;
      dot.classList.add('is-entering');
    }
    on = true;
    dot.classList.add('is-on');
  };

  const toCta = () => {
    // Only hop into the button when arriving from a link; straight onto the button, its own dot drops in.
    if (!cta || !on || current === cta) return;
    hop();
    anchorTo(cta);
    nav.dataset.dot = 'cta';
  };

  const off = () => {
    if (!on) return;
    on = false;
    current?.classList.remove('ndot-at');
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
  // The popover closes itself on Esc or a tap outside; an in-page link keeps the page, so it closes the menu too.
  const panel = nav.querySelector<HTMLElement>('.menu__panel');
  panel?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) panel.hidePopover();
  });
}
