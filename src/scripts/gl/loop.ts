/**
 * The render loop the WebGL layers share (the hero/CTA mesh and the 3D Play-P): frames run only while the target is
 * on screen and the tab is visible, and once (a still) under reduced motion or in a hidden tab. The marker element
 * gets `flag` after the first frame, which is what swaps the CSS fallback for the canvas. If the GPU drops the
 * context (a driver reset, a GPU switch) the flag comes off for good, the fallback carries on, and everything the
 * loop set up is torn down (no preventDefault, so the context is never restored).
 */
export interface VisibleLoopOptions {
  canvas: HTMLCanvasElement;
  /** What must be on screen for frames to run. Defaults to the canvas. */
  target?: Element;
  marker: Element;
  flag: string;
  draw: (now: number) => void;
  /** One frame per (re)start instead of a loop. */
  still?: boolean;
  /** Extra teardown after a context loss: observers and listeners of the caller's own. */
  onLost?: () => void;
}

export interface VisibleLoop {
  /** Begin drawing (call once everything the first frame needs is ready). */
  start(): void;
  /** Draw one frame now if the loop is idle but would be drawing, e.g. after a resize of a still. */
  redraw(): void;
}

export function visibleLoop(o: VisibleLoopOptions): VisibleLoop {
  const { canvas, target = canvas, marker, flag, draw, still = false } = o;
  let raf = 0;
  let visible = false;
  let lost = false;
  let armed = false;
  let shown = false;

  const paint = (now = performance.now()) => {
    draw(now);
    if (!shown) {
      shown = true;
      marker.classList.add(flag);
    }
  };
  const loop = (now: number) => {
    paint(now);
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!armed || lost || !visible) return;
    if (still || document.hidden) paint();
    else loop(performance.now());
  };

  const io = new IntersectionObserver((e) => {
    visible = e[0]!.isIntersecting;
    run();
  });
  io.observe(target);
  const ac = new AbortController();
  document.addEventListener('visibilitychange', run, { signal: ac.signal });
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      lost = true;
      run();
      marker.classList.remove(flag);
      io.disconnect();
      ac.abort();
      o.onLost?.();
    },
    { once: true },
  );

  return {
    start() {
      armed = true;
      run();
    },
    redraw() {
      if (armed && !raf && visible && !lost) paint();
    },
  };
}
