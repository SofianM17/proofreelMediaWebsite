import { breakpoints } from '../styles/tokens/breakpoints';

/**
 * Section headings rise into view once as they scroll in (CSS in src/styles/layout.css).
 * Only headings still below the fold at load are marked, so nothing in view ever blinks out. A heading shows at once,
 * with no animation, when someone jumps to its section from an in-page link or moves keyboard focus into it.
 */
export function initReveal(): void {
  if (!matchMedia(breakpoints.motionOk).matches || !('IntersectionObserver' in window)) return;
  const heads = Array.from(document.querySelectorAll<HTMLElement>('main .t-h2')).filter(
    (h) => h.getBoundingClientRect().top > window.innerHeight,
  );
  if (!heads.length) return;

  const show = (h: HTMLElement, instant = false) => {
    if (h.classList.contains('is-in')) return;
    if (instant) h.dataset.reveal = 'instant';
    h.classList.add('is-in');
    io.unobserve(h);
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) show(e.target as HTMLElement);
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  // Each heading arrives from a random side: below (rising), above, left or right, never the same side twice running.
  const sides = ['up', 'down', 'left', 'right'];
  let last = '';
  for (const h of heads) {
    const options = sides.filter((s) => s !== last);
    last = options[Math.floor(Math.random() * options.length)];
    h.dataset.revealFrom = last;
    // One inner span carries the movement; the heading itself is the mask. Same text, same accessible name.
    const inner = document.createElement('span');
    inner.className = 'reveal__in';
    inner.append(...Array.from(h.childNodes));
    h.append(inner);
    h.dataset.reveal = '';
    io.observe(h);
  }

  const showIn = (root: Element | null) => {
    const section = root?.closest('section') ?? root;
    if (!section) return;
    for (const h of heads) if (section.contains(h)) show(h, true);
  };
  // In-page jumps (nav links, "See the work") land on a finished heading.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    const id = a && a.pathname === location.pathname ? a.hash.slice(1) : '';
    if (id) showIn(document.getElementById(id));
  });
  window.addEventListener('hashchange', () => showIn(document.getElementById(location.hash.slice(1))));
  document.addEventListener('focusin', (e) => showIn(e.target as Element));
}
