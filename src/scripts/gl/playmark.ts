/**
 * The hero's Play-P in soft 3D: the mark extruded in glossy cream with a bouncing record dot, tilting toward the
 * pointer. It is drawn over the flat still (PlayMark.astro), which hides only once the first 3D frame is on screen
 * and comes back if the GPU drops the context. Three.js is only fetched by this module's dynamic import.
 * Startup is split into short tasks (renderer, then geometry, then shaders compiled in the background where the GPU
 * allows it) so it never freezes the page for long.
 */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  PointLight,
  Scene,
  Shape,
  SphereGeometry,
  WebGLRenderer,
} from 'three';
import { breakpoints } from '../../styles/tokens/breakpoints';

const CREAM = 0xf0e2b8;
const RED = 0x9a1205;

const glossy = (color: number, extra: Partial<MeshPhysicalMaterial> = {}) =>
  Object.assign(
    new MeshPhysicalMaterial({ color, roughness: 0.26, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 }),
    extra,
  );

/** Hands the main thread back between startup steps, so input and paint can get in. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function mountPlayMark(host: HTMLElement): Promise<void> {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const canvas = renderer.domElement;
  canvas.className = 'mark__gl';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  await breathe();

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  scene.add(new HemisphereLight(0xffffff, 0x202024, 1.1));
  const key = new DirectionalLight(0xffffff, 4.6);
  key.position.set(-4, 5, 6);
  const fill = new DirectionalLight(0xbfd2ff, 1.7);
  fill.position.set(5, -2, 4);
  const rim = new PointLight(0xff4b33, 7, 12, 1);
  rim.position.set(3, -1, -3);
  const top = new PointLight(0xffffff, 3.8, 14, 1);
  top.position.set(0, 4, -4);
  scene.add(key, fill, rim, top);

  // The mark's outline from the logo (52 x 84 units), with the play triangle cut out.
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(23.5, 0);
  shape.absarc(23.5, -28, 28, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(15, -56);
  shape.lineTo(15, -84);
  shape.lineTo(0, -84);
  shape.lineTo(0, 0);
  const hole = new Path();
  hole.moveTo(15, -14);
  hole.lineTo(36.5, -28);
  hole.lineTo(15, -42);
  hole.lineTo(15, -14);
  shape.holes.push(hole);
  const geo = new ExtrudeGeometry(shape, {
    depth: 20,
    bevelEnabled: true,
    bevelThickness: 4,
    bevelSize: 2.4,
    bevelSegments: 8,
    curveSegments: 48,
  });
  geo.center();
  geo.scale(0.04, 0.04, 0.04);
  await breathe();

  const g = new Group();
  scene.add(g);
  g.add(new Mesh(geo, glossy(CREAM)));
  const dot = new Mesh(
    new SphereGeometry(0.34, 48, 48),
    glossy(RED, { roughness: 0.22, clearcoatRoughness: 0.05, emissive: new Color(0x2a0400) }),
  );
  dot.position.set(1.75, -1.35, 0.2);
  g.add(dot);
  // The dot sits off the P's right side, so from tablet width up the pair is nudged left to centre the whole mark in
  // its canvas. Phones keep their own framing (the canvas there overhangs a scaled box).
  const nudge = matchMedia(breakpoints.tabletUp);
  const place = () => {
    g.position.x = nudge.matches ? -0.25 : 0;
  };
  place();
  nudge.addEventListener('change', place);

  // The room the mark needs around its centre, in scene units: the P with its bob, and the dot at the widest point of
  // its swing and the pointer tilt, plus a margin. The camera widens its view to fit whichever runs out first, so the
  // mark is never cut off whatever shape the canvas takes.
  const needHalfH = 2.2;
  const needHalfW = 2.15;

  const size = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.max(needHalfH, needHalfW / camera.aspect);
    camera.fov = (2 * Math.atan(half / camera.position.z) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  };
  size();
  new ResizeObserver(size).observe(canvas);

  // Pointer tilt, eased. Tracked over the whole hero so the mark turns toward the cursor wherever it is.
  let tx = 0;
  let ty = 0;
  let cx = 0;
  let cy = 0;
  const hero = host.closest('section') ?? host;
  hero.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 2))) * 0.45;
    ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 2))) * 0.3;
  });
  hero.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
  });

  let raf = 0;
  let visible = true;
  let lost = false;
  let shown = false;
  let ready = false;
  const start = performance.now();
  const frame = (now: number) => {
    const t = (now - start) / 1000;
    cx += (tx - cx) * 0.06;
    cy += (ty - cy) * 0.06;
    g.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.28 + cx;
    g.rotation.x = 0.08 + Math.sin(t * 0.45) * 0.05 + cy;
    g.position.y = Math.sin(t * 1.1) * 0.08;
    dot.position.y = -1.35 + Math.abs(Math.sin(t * 1.6)) * 0.35;
    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      host.classList.add('is-3d');
    }
    raf = visible && !lost && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const run = () => {
    if (ready && !raf && visible && !lost && !document.hidden) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver((e) => {
    visible = e[0]!.isIntersecting;
    run();
  }).observe(host);
  document.addEventListener('visibilitychange', run);
  // If the GPU drops the context (a driver reset, a GPU switch), the flat still comes back for good. No
  // preventDefault, so the context is never restored.
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    shown = false;
    host.classList.remove('is-3d');
    cancelAnimationFrame(raf);
    raf = 0;
  });
  // Compile the shaders before the first frame: in parallel off the main thread where the GPU supports it, so the
  // first frame doesn't stall on them. A failure here just means they compile on that first frame instead.
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    // Fall through: the first render compiles them.
  }
  ready = true;
  run();
}
