/**
 * The Work section's 3D reel carousels. Each one shows a reel in front with its neighbours turned in, dimmed and
 * blurred on each side; it wraps around. The reels sit on a ring: every card's place is worked out from how far it
 * is from the front (place()), whether it is resting, turning (the CSS transition) or following a finger, so a
 * drag travels the same 3D path as a turn. The CSS data-pos rules give the same resting look before this runs. A side reel comes forward
 * on click; the front one opens the player (player.ts). Arrow keys, the step buttons and a sideways swipe also turn
 * it. Only the front reel's link is in the Tab order; reels out of view are inert.
 */
import { counter } from '../lib/format';

/** How far a side reel sits from the front one, as a share of a card's width. */
const SIDE = 0.62;
/** How far round the ring one reel is, and how much a side reel turns inward (degrees). */
const ANGLE = (35 * Math.PI) / 180;
const TURN = 14;
/** How far past the next reel a drag can stretch, in reels. */
const PULL = 0.15;

export function initCovers(): void {
  for (const cover of document.querySelectorAll<HTMLElement>('[data-cover]')) setUp(cover);
}

function setUp(cover: HTMLElement): void {
  const stage = cover.querySelector<HTMLElement>('[data-cover-stage]');
  const items = Array.from(cover.querySelectorAll<HTMLElement>('[data-cover-item]'));
  const count = cover.querySelector<HTMLElement>('[data-cover-count]');
  const live = cover.querySelector<HTMLElement>('[data-cover-live]');
  const n = items.length;
  if (!stage || n < 2) return;
  let at = 0;
  // A card's width, read only when the layout changes (the ResizeObserver below), never per drag move.
  let w = items[0]?.offsetWidth || 270;
  // How far a side reel sits from the front one, in pixels, and card i's place on the ring (0 = front, 1..n-1 round).
  const step = () => w * SIDE;
  const ringPos = (i: number) => (((i - at) % n) + n) % n;

  // A card's resting look `k` places from the front (whole numbers): around the ring by ANGLE per place, back in
  // depth as it goes, turned inward, shrunk, dimmed and blurred toward the sides, gone past them.
  const rest = (k: number, r: number) => {
    const a = Math.min(Math.abs(k), 1);
    return {
      x: r * Math.sin(k * ANGLE),
      z: r * (Math.cos(k * ANGLE) - 1),
      turn: -TURN * Math.sign(k) * a,
      scale: 1 - 0.18 * a,
      opacity: Math.abs(k) > 1 ? 0 : 1 - 0.55 * a,
      blur: 4 * a,
    };
  };

  // Every card's place for the ring turned by `p` reels. Between whole turns (a finger mid-drag) each value is
  // blended straight between the two resting looks, which is exactly what the CSS transition does for an arrow
  // turn, so a drag and a click take the same path.
  const place = (p: number) => {
    const r = step() / Math.sin(ANGLE);
    items.forEach((item, i) => {
      let pos = ringPos(i);
      // With an even count one card sits exactly opposite the front. It waits on the side the drag is coming from,
      // so a drag to the right brings it in on the left (and a drag to the left on the right).
      if (pos > n / 2 || (pos === n / 2 && p > 0)) pos -= n;
      const q = pos + p;
      const lo = Math.floor(q);
      const f = q - lo;
      const A = rest(lo, r);
      const B = rest(lo + 1, r);
      const mix = (key: keyof typeof A) => A[key] + (B[key] - A[key]) * f;
      item.style.transform = `translate3d(${mix('x')}px, 0, ${mix('z')}px) rotateY(${mix('turn')}deg) scale(${mix('scale')})`;
      item.style.opacity = String(mix('opacity'));
      item.style.filter = `blur(${mix('blur')}px)`;
      item.style.visibility = Math.abs(lo) <= 1 || Math.abs(lo + 1) <= 1 ? 'visible' : 'hidden';
      item.style.zIndex = Math.abs(q) < 0.5 ? '2' : Math.abs(q) < 1.5 ? '1' : '0';
    });
  };

  const show = (next: number, announce = false) => {
    const hadFocus = items[at]?.contains(document.activeElement);
    at = ((next % n) + n) % n;
    items.forEach((item, i) => {
      let pos = ringPos(i);
      if (pos > Math.floor(n / 2)) pos -= n;
      item.dataset.pos = String(Math.abs(pos) <= 1 ? pos : 9);
      item.inert = Math.abs(pos) > 1;
      item.toggleAttribute('aria-hidden', pos !== 0);
      const link = item.querySelector('a');
      if (link) link.tabIndex = pos === 0 ? 0 : -1;
      if (pos !== 0) link?.dispatchEvent(new Event('reel:stop'));
    });
    if (count) count.textContent = counter(at + 1, n);
    if (announce && live) {
      const cap = items[at].querySelector<HTMLElement>('[data-reel-caption]')?.dataset.reelCaption ?? '';
      live.textContent = `Reel ${at + 1} of ${n}: ${cap}`;
    }
    place(0);
    if (hadFocus) items[at].querySelector('a')?.focus({ preventScroll: true });
  };

  show(0);
  cover.classList.add('is-ready'); // shows the arrows, and keeps the 3D layout (data-enhance, Base.astro)
  // Card widths change with the layout (phone and desktop sizes), and the ring is laid out in pixels.
  new ResizeObserver(() => {
    w = items[0]?.offsetWidth || 270;
    if (!cover.classList.contains('is-dragging')) place(0);
  }).observe(stage);

  for (const b of cover.querySelectorAll<HTMLButtonElement>('[data-cover-step]')) {
    b.addEventListener('click', () => show(at + Number(b.dataset.coverStep), true));
  }
  cover.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(at + (e.key === 'ArrowRight' ? 1 : -1), true);
    }
  });

  // Swipes. With a mouse, a quick sideways flick turns it. With touch or a pen the cards follow the finger while
  // it drags, then settle on the nearest reel when it lifts. Either way the click that ends a swipe is swallowed
  // so it doesn't also open the player.
  let start: { x: number; y: number; touch: boolean; dragging: boolean } | null = null;
  let progress = 0;
  let swipedAt = 0;

  const release = () => {
    cover.classList.remove('is-dragging');
    void cover.offsetWidth; // transitions back on before the cards move to their resting places
  };

  stage.addEventListener('pointerdown', (e) => {
    start = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', dragging: false };
    progress = 0;
  });
  stage.addEventListener('pointermove', (e) => {
    if (!start?.touch) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        start = null; // a page scroll, not a swipe
        return;
      }
      if (Math.abs(dx) < 8) return;
      start.dragging = true;
      cover.classList.add('is-dragging');
      stage.setPointerCapture(e.pointerId);
    }
    // One reel at a time: the drag follows the finger up to the next reel, then stretches like a rubber band, a
    // little more the further it's pulled but never past PULL, and springs back to that reel on release.
    const raw = dx / step();
    const d = Math.abs(raw);
    progress = Math.sign(raw) * (d <= 1 ? d : 1 + PULL * Math.tanh((d - 1) / (PULL * 4)));
    place(progress);
  });
  const end = (e: PointerEvent) => {
    if (!start) return;
    const s = start;
    start = null;
    if (s.dragging) {
      swipedAt = Date.now();
      // Past a quarter of the way, it goes on to the next reel; a short drag springs back.
      const k = Math.abs(progress) > 0.25 ? -Math.sign(progress) : 0;
      release();
      show(at + k, k !== 0);
      return;
    }
    const dx = e.clientX - s.x;
    if (!s.touch && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
      swipedAt = Date.now();
      show(at + (dx < 0 ? 1 : -1), true);
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', () => {
    if (start?.dragging) {
      release();
      show(at);
    }
    start = null;
  });

  // Capture phase, so it runs before the player's listener on the reel link.
  stage.addEventListener(
    'click',
    (e) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>('[data-cover-item]');
      const swiped = Date.now() - swipedAt < 300;
      if (!item || (item.dataset.pos === '0' && !swiped)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!swiped) show(items.indexOf(item), true);
    },
    true,
  );
}
