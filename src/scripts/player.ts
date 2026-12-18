/**
 * Reel player: a vertical feed of reels, opened from their tiles ([data-reel-sources]).
 * - The feed holds the pressed tile's group ([data-reel-group], one per case study): on the landing page that is
 *   every reel of that case, including the ones the landing row leaves out (hidden [data-reel-sources] entries
 *   after its tiles). Without a group, every reel on the page is one feed (the case study pages).
 * - Pressing a tile opens the feed at that reel and plays it. A modified click (new tab, etc.) is left alone, so
 *   the tile still behaves as the link it is.
 * - Swipe up on a phone, or scroll, use ↑ ↓ (also Page Up/Down) or the buttons on a computer, to move between
 *   reels. Scroll snapping lands each move on one reel. When a reel ends, the next one comes up.
 * - Each reel has our own controls (play/pause, seek, mute, full screen), real buttons and a range input, so they
 *   take the site's focus ring and hover like everything else. Space or K plays and pauses; clicking the video too.
 * - Only the reel on screen can be reached with Tab (the others are inert), so Tab goes: its controls, the up and
 *   down buttons, Close. Each move is announced ("Reel 2 of 4: caption").
 * - Only the reel on screen plays. It and the reels just above and below it get a video source with preload="auto",
 *   so the browser buffers the next and previous reel while this one plays and a swipe starts at once. Reels
 *   further away drop theirs, and closing drops them all. With Save-Data the neighbours fetch only their metadata.
 *   (Not every reel of the case up front: at 4 to 7 MB a reel, a six-reel case would be ~35 MB of phone data.)
 * - Close, Esc, or a click on the background around the reel closes the feed.
 * Playback only ever starts from a press: nothing autoplays, with or without reduced motion.
 */
import { clock, counter } from '../lib/format';
import { breakpoints, saveData } from '../styles/tokens/breakpoints';

interface ReelSource {
  src: string;
  type: string;
  media?: string;
}

interface Reel {
  slide: HTMLElement;
  video: HTMLVideoElement;
  play: HTMLButtonElement;
  src: string;
  /** The full-size poster, set on the video only when the reel comes near the screen. */
  poster: string;
}

const ICON = {
  play: 'M5 3.5v13l11-6.5z',
  pause: 'M5 3h3.5v14H5zM11.5 3H15v14h-3.5z',
  volume: 'M3 7.5h3.5L11 3.5v13l-4.5-4H3zM13.5 6.5a5 5 0 0 1 0 7M15.5 4a8.5 8.5 0 0 1 0 12',
  muted: 'M3 7.5h3.5L11 3.5v13l-4.5-4H3zM13.5 7.5l4 5M17.5 7.5l-4 5',
  full: 'M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5',
};

const setIcon = (b: HTMLButtonElement, path: string) => b.querySelector('path')?.setAttribute('d', path);

export function initPlayer(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog.player');
  const feed = dialog?.querySelector<HTMLElement>('[data-player-feed]');
  const count = dialog?.querySelector<HTMLElement>('[data-player-count]');
  const live = dialog?.querySelector<HTMLElement>('[data-player-live]');
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-reel-sources]'));
  const openers = all.filter((t): t is HTMLAnchorElement => t instanceof HTMLAnchorElement);
  const tpl = document.querySelector<HTMLTemplateElement>('template[data-player-slide]');
  if (!dialog || !feed || !count || !live || !tpl || !openers.length || typeof dialog.showModal !== 'function') return;
  const steps = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-player-step]'));

  // The same order and rules as <source> elements: the first file this browser can play, on a screen it suits.
  const probe = document.createElement('video');
  const pick = (json: string | undefined): string => {
    const list = JSON.parse(json ?? '[]') as ReelSource[];
    const ok = list.find((s) => (!s.media || matchMedia(s.media).matches) && probe.canPlayType(s.type) !== '');
    return (ok ?? list[list.length - 1])?.src ?? '';
  };

  const groupOf = (t: HTMLElement) => t.dataset.reelGroup ?? '';
  // The reels in the feed now, and their tiles (or hidden entries), in page order.
  let tiles: HTMLElement[] = [];
  let total = 0;
  let group: string | null = null;
  let io: IntersectionObserver | undefined;
  const reels: Reel[] = [];
  let current = -1;
  let byUser = false;

  // The reel a visitor opens fades in, sound included, and the one playing when they leave fades out. Volume moves
  // on a squared curve because loudness is heard logarithmically. Swiping between reels doesn't fade. Where volume
  // is read-only (iOS) only the picture fades.
  const FADE_IN_MS = 800;
  const FADE_OUT_MS = 450;
  let fadeNext = false;
  let closing = false;
  // iPhones ignore writes to volume, so a sound fade there would leave the reel at full volume until the player
  // finished closing. Where volume can't move, closing pauses the reel at once instead.
  const canFade = (() => {
    const v = document.createElement('video');
    v.volume = 0.5;
    return v.volume === 0.5;
  })();
  // One fade at a time per video. A newer fade, or the player closing, ends an older one, so a fade-out that is
  // still running can't leave a video silent the next time it plays (its volume once stuck at 0 across a reopen).
  const fading = new Map<HTMLVideoElement, number>();
  const endFade = (v: HTMLVideoElement) => {
    fading.delete(v);
    v.volume = 1;
  };
  const ramp = (v: HTMLVideoElement, from: number, to: number, ms: number, done?: () => void) => {
    const id = (fading.get(v) ?? 0) + 1;
    fading.set(v, id);
    const t0 = performance.now();
    const set = (level: number) => {
      v.volume = Math.min(1, Math.max(0, level * level));
    };
    set(from);
    // The frame time can be a little earlier than t0, so k is clamped at both ends (an unclamped k below 0 once
    // pushed the volume past 1, threw, and left the player stuck half closed).
    const step = (now: number) => {
      if (fading.get(v) !== id) return;
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      set(from + (to - from) * k);
      if (k < 1 && !(to > from && v.paused)) requestAnimationFrame(step);
      else {
        if (to > from) endFade(v);
        done?.();
      }
    };
    requestAnimationFrame(step);
  };

  // After a pause the browser has to restart its sound output, and the first moment of audio is lost while the
  // picture is already moving. Resuming steps back this far, so the sound picks up where it was paused.
  const RESUME_BACK_S = 0.15;
  const toggle = (v: HTMLVideoElement) => {
    if (v.paused) {
      if (!v.ended && v.currentTime > RESUME_BACK_S * 2) v.currentTime -= RESUME_BACK_S;
      void v.play().catch(() => {
        // Refused (e.g. data saver): the play button is right there.
      });
    } else {
      v.pause();
    }
  };

  // One reel: the video with its controls laid over its foot, and the caption (ReelPlayer.astro's template).
  const makeReel = (tile: HTMLElement, i: number): Reel => {
    const caption = tile.dataset.reelCaption ?? 'Reel';
    const length = tile.dataset.reelLength ?? tile.querySelector('.reel__len')?.textContent ?? '';
    const slide = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const $ = <T extends Element>(sel: string) => slide.querySelector<T>(sel)!;
    const media = $<HTMLElement>('.player__media');
    const video = $<HTMLVideoElement>('video');
    const play = $<HTMLButtonElement>('.player__play');
    const seek = $<HTMLInputElement>('.player__seek');
    const time = $<HTMLElement>('.player__time');
    const mute = $<HTMLButtonElement>('.player__mute');
    const full = $<HTMLButtonElement>('.player__full');
    const cap = $<HTMLElement>('.player__cap');
    const len = $<HTMLElement>('.player__len');

    slide.dataset.index = String(i);
    slide.setAttribute('aria-label', `Reel ${i + 1} of ${total}: ${caption}`);
    time.textContent = `0:00 / ${length}`;
    seek.max = String(Number(tile.dataset.reelSeconds) || 0);
    seek.setAttribute('aria-valuetext', `0:00 of ${length}`);
    cap.prepend(caption);
    if (length) len.textContent = ` ${length}`;
    else len.remove();

    video.addEventListener('click', () => toggle(video));
    video.addEventListener('ended', () => {
      if (i < total - 1) go(i + 1);
    });
    play.addEventListener('click', () => toggle(video));
    seek.addEventListener('input', () => {
      if (video.getAttribute('src')) video.currentTime = Number(seek.value);
    });
    mute.addEventListener('click', () => {
      video.muted = !video.muted;
    });
    full.addEventListener('click', () => {
      const vid = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (media.requestFullscreen) void media.requestFullscreen();
      else vid.webkitEnterFullscreen?.(); // iPhone: the system's own full-screen player
    });

    const sync = () => {
      const on = !video.paused;
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
      setIcon(play, on ? ICON.pause : ICON.play);
    };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    video.addEventListener('emptied', () => {
      sync();
      seek.value = '0';
      time.textContent = `0:00 / ${length}`;
    });
    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration)) seek.max = String(video.duration);
    });
    video.addEventListener('timeupdate', () => {
      seek.value = String(video.currentTime);
      const at = clock(video.currentTime);
      time.textContent = `${at} / ${length}`;
      seek.setAttribute('aria-valuetext', `${at} of ${length}`);
    });
    video.addEventListener('play', () => {
      if (video.dataset.priming) return; // a silent warm-up (prime), not a real start
      // Any start that isn't the opening fade plays at full volume.
      if (!fadeNext) {
        if (!fading.has(video)) video.volume = 1;
        return;
      }
      fadeNext = false;
      ramp(video, 0, 1, FADE_IN_MS);
    });
    video.addEventListener('volumechange', () => {
      mute.setAttribute('aria-pressed', String(video.muted));
      setIcon(mute, video.muted ? ICON.muted : ICON.volume);
    });

    return { slide, video, play, src: pick(tile.dataset.reelSources), poster: tile.dataset.reelPoster ?? '' };
  };

  // Build the feed for a group on open; it is kept until a tile from another group opens it.
  const build = (g: string) => {
    if (group === g) return;
    io?.disconnect();
    for (const r of reels) unload(r.video);
    feed.replaceChildren();
    reels.length = 0;
    group = g;
    tiles = all.filter((t) => groupOf(t) === g);
    total = tiles.length;
    tiles.forEach((tile, i) => {
      const r = makeReel(tile, i);
      feed.append(r.slide);
      reels.push(r);
    });
    // Whichever slide fills most of the screen is the current reel.
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) activate(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: feed, threshold: 0.6 },
    );
    for (const r of reels) io.observe(r.slide);
  };

  // The template's preload="none" keeps a reel silent until it comes near the screen; here it is raised so the
  // browser actually starts buffering (setting src alone fetches nothing while preload is "none").
  const load = (i: number, preload: 'auto' | 'metadata' = 'auto') => {
    const r = reels[i];
    if (!r) return;
    r.video.preload = preload;
    if (!r.video.getAttribute('src')) r.video.src = r.src;
  };
  // iPhones ignore preload="auto" (WebKit bug 197608): a paused reel only gets its metadata, so a swipe waited on
  // the poster while the reel downloaded. A muted play is allowed to load, though, so a neighbour that still has
  // nothing buffered shortly after the current reel starts plays silently for a moment, then pauses and rewinds.
  // Browsers that honour preload have it buffered by then and skip this.
  const PRIME_AFTER_MS = 700;
  const prime = (v: HTMLVideoElement) => {
    if (!v.getAttribute('src') || v.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA || !v.paused) return;
    v.dataset.priming = v.muted ? 'muted' : 'sound';
    v.muted = true;
    v.play()
      .then(() => {
        if (!v.dataset.priming) return; // swiped onto meanwhile: start() took over
        v.pause();
        v.currentTime = 0;
      })
      .catch(() => {
        // Refused (Low Power Mode) or unloaded: the reel simply loads when it comes up.
      })
      .finally(() => endPrime(v));
  };
  const endPrime = (v: HTMLVideoElement) => {
    const was = v.dataset.priming;
    if (!was) return;
    delete v.dataset.priming;
    v.muted = was === 'muted';
  };
  // Plays the reel that just came on screen, taking over from a warm-up if one is running.
  const start = (v: HTMLVideoElement) => {
    endPrime(v);
    if (v.paused) toggle(v);
  };

  const unload = (v: HTMLVideoElement) => {
    if (!v.getAttribute('src')) return;
    v.pause();
    v.preload = 'none';
    v.removeAttribute('src');
    v.load();
  };

  const activate = (i: number) => {
    if (i === current || !dialog.open) return;
    // Keyboard users move with the reel: if focus was in the last reel's controls, the new reel's play button takes it.
    const hadFocus = current >= 0 && reels[current].slide.contains(document.activeElement);
    current = i;
    reels.forEach((r, j) => {
      r.slide.inert = j !== i;
      // Posters are full-size frames: only the reels within two of this one fetch theirs.
      if (Math.abs(j - i) <= 2 && !r.video.getAttribute('poster')) r.video.poster = r.poster;
      if (j === i) return;
      if (Math.abs(j - i) > 1) unload(r.video);
      else r.video.pause();
    });
    load(i);
    const near = saveData() ? 'metadata' : 'auto';
    load(i + 1, near);
    load(i - 1, near);
    if (!saveData()) {
      setTimeout(() => {
        if (current !== i || !dialog.open || closing) return;
        for (const j of [i + 1, i - 1]) if (reels[j]) prime(reels[j].video);
      }, PRIME_AFTER_MS);
    }
    const r = reels[i];
    if (hadFocus) r.play.focus({ preventScroll: true });
    // Not while closing: a reel ending during the fade-out would otherwise start the next one's sound.
    if (byUser && !closing) start(r.video);
    count.textContent = counter(i + 1, total);
    live.textContent = `Reel ${i + 1} of ${total}: ${tiles[i].dataset.reelCaption ?? ''}`;
    steps.forEach((b) => {
      const to = i + Number(b.dataset.playerStep);
      b.disabled = to < 0 || to >= total;
    });
  };

  const go = (i: number) => {
    const slide = reels[i]?.slide;
    if (!slide) return;
    const reduce = !matchMedia(breakpoints.motionOk).matches;
    feed.scrollTo({ top: slide.offsetTop, behavior: reduce ? 'instant' : 'smooth' });
  };

  openers.forEach((tile) => {
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      build(groupOf(tile));
      const i = tiles.indexOf(tile);
      byUser = true;
      current = -1;
      fadeNext = true;
      closing = false;
      dialog.classList.remove('is-closing');
      dialog.showModal();
      feed.scrollTo({ top: reels[i].slide.offsetTop, behavior: 'instant' });
      // Carry on from where the tile's hover preview got to (preview.ts).
      const at = Number(tile.dataset.resumeAt);
      delete tile.dataset.resumeAt;
      if (at > 0) {
        const v = reels[i].video;
        v.addEventListener('loadedmetadata', () => (v.currentTime = at), { once: true });
      }
      activate(i);
      // From the keyboard (Enter on the tile, click detail 0), focus goes to the reel's play button so Space and
      // Tab work at once. From a mouse or a tap it rests on the dialog itself, which shows no focus ring, so a key
      // nobody meant as navigation (a volume dial, a media key) doesn't light up a ring.
      if (e.detail === 0) reels[i].play.focus();
      else dialog.focus();
    });
  });

  for (const b of steps) b.addEventListener('click', () => go(current + Number(b.dataset.playerStep)));

  dialog.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    // ↑ ↓ (and Page Up/Down) move between reels from anywhere in the feed, the seek bar included.
    const delta = k === 'arrowdown' || k === 'pagedown' ? 1 : k === 'arrowup' || k === 'pageup' ? -1 : 0;
    if (delta) {
      e.preventDefault();
      go(current + delta);
      return;
    }
    // Space or K plays and pauses, unless a button has focus (Space presses that button instead).
    const onButton = (e.target as HTMLElement).closest('button');
    if ((k === 'k' || (k === ' ' && !onButton)) && current >= 0) {
      e.preventDefault();
      toggle(reels[current].video);
    }
  });

  // Leaving fades the player and the playing reel's sound out together, then closes. Esc takes the same path.
  const leave = () => {
    if (closing || !dialog.open) return;
    const v = reels[current]?.video;
    const reduce = !matchMedia(breakpoints.motionOk).matches;
    if (reduce && (!v || v.paused)) {
      dialog.close();
      return;
    }
    closing = true;
    dialog.classList.add('is-closing');
    const finish = () => {
      if (closing) dialog.close();
    };
    if (v && !v.paused) {
      if (canFade) ramp(v, Math.sqrt(v.volume), 0, FADE_OUT_MS, finish);
      else v.pause();
    }
    // Closes on time even if the sound's fade never finishes (a paused or throttled frame loop).
    setTimeout(finish, FADE_OUT_MS + 100);
  };
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    leave();
  });
  dialog.querySelector('[data-player-close]')?.addEventListener('click', leave);
  // A click on the dark background around a reel (not the video, its controls or caption) closes too.
  dialog.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === dialog || t === feed || t.classList.contains('player__slide')) leave();
  });
  dialog.addEventListener('close', () => {
    closing = false;
    fadeNext = false;
    dialog.classList.remove('is-closing');
    byUser = false;
    current = -1;
    if (document.fullscreenElement) void document.exitFullscreen();
    for (const r of reels) {
      endFade(r.video);
      unload(r.video);
      r.slide.inert = true;
    }
  });
}
