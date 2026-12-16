/**
 * Hover previews (desktop): resting the pointer on a reel tile for a moment plays the reel in the tile. Its time
 * label counts the live time and the play badge turns to a pause. Leaving pauses it where it is, and hovering again
 * carries on. Clicking opens the player (player.ts), which starts from that same moment (data-resume-at).
 * The preview is always muted; the sound comes in when the player opens.
 * Only with a mouse or trackpad that hovers, with motion allowed and without Save-Data. The video starts loading
 * after a short rest on the tile and plays after a longer one, so sweeping the pointer across the page does nothing.
 */
import { clock } from '../lib/format';
import { breakpoints, saveData } from '../styles/tokens/breakpoints';

const PLAY = 'M3 1.5L12 7L3 12.5Z';
const PAUSE = 'M3 1.5h3v11H3zM8 1.5h3v11H8z';
const LOAD_MS = 300;
const PLAY_MS = 1000;

export function initPreviews(): void {
  if (
    !matchMedia('(hover: hover) and (pointer: fine)').matches ||
    !matchMedia(breakpoints.motionOk).matches ||
    saveData()
  ) {
    return;
  }
  for (const tile of document.querySelectorAll<HTMLAnchorElement>('a.reel[data-reel-sources]')) setUp(tile);
}

function setUp(tile: HTMLAnchorElement): void {
  const poster = tile.querySelector<HTMLElement>('.reel__poster');
  const len = tile.querySelector<HTMLElement>('.reel__len');
  const icon = tile.querySelector<SVGPathElement>('.reel__play path');
  if (!poster || !len || !icon) return;
  const length = len.textContent ?? '';
  let video: HTMLVideoElement | null = null;
  let loadTimer = 0;
  let timer = 0;

  const make = () => {
    const list = JSON.parse(tile.dataset.reelSources ?? '[]') as { src: string }[];
    const v = document.createElement('video');
    v.className = 'reel__preview';
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    // The 1080p file: plenty for a tile, and quick to start.
    v.src = list[list.length - 1]?.src ?? '';
    v.addEventListener('timeupdate', () => {
      if (tile.classList.contains('is-previewing')) len.textContent = clock(v.currentTime);
    });
    v.addEventListener('playing', () => {
      if (tile.matches(':hover')) tile.classList.add('is-previewing');
    });
    poster.querySelector('.reel__img')?.after(v);
    return v;
  };

  // Whether start() has touched the tile since the last stop(). A tile that never previewed still shows its play
  // badge and length, so stop() leaves its DOM alone (every carousel turn stops all the side reels).
  let active = false;
  const start = () => {
    const v = (video ??= make());
    active = true;
    icon.setAttribute('d', PAUSE);
    void v.play().catch(() => stop());
  };
  const stop = () => {
    window.clearTimeout(loadTimer);
    window.clearTimeout(timer);
    if (!active) return;
    active = false;
    tile.classList.remove('is-previewing');
    icon.setAttribute('d', PLAY);
    len.textContent = length;
    video?.pause();
  };

  tile.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(loadTimer);
    window.clearTimeout(timer);
    loadTimer = window.setTimeout(() => {
      video ??= make();
    }, LOAD_MS);
    timer = window.setTimeout(start, PLAY_MS);
  });
  tile.addEventListener('pointerleave', stop);
  // Capture phase, so the player (listening on this same link) sees where the preview got to.
  tile.addEventListener(
    'click',
    () => {
      if (video && video.currentTime > 0) tile.dataset.resumeAt = String(video.currentTime);
      else delete tile.dataset.resumeAt;
      stop();
    },
    true,
  );
  // The carousel stops a preview when its reel turns away from the front.
  tile.addEventListener('reel:stop', stop);
}
