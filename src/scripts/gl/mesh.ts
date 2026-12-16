/**
 * Mesh drift: a slow WebGL1 gradient of soft colour blobs with film grain, behind the hero and the closing CTA.
 * Ported from the brand board's shader (project files, website/shader/), trimmed to the settings the site uses.
 * No library. The CSS orbs underneath stay as the fallback: the canvas only fades in once it has drawn, and if the
 * GPU drops the context (a driver reset, a GPU switch) it fades out for good and the orbs carry on. Skipped on phones, with Save-Data, and without WebGL; with reduced motion
 * it draws one still frame.
 */
import { breakpoints, saveData } from '../../styles/tokens/breakpoints';

const FRAG = `precision mediump float;
uniform vec3 u_colors[6];
uniform vec4 u_scene;
uniform vec4 u_look;
uniform vec2 u_pan;
float grain(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 shade(vec2 p,float t){
  vec3 acc=u_colors[0]*.15;float tot=.15;
  for(int i=0;i<6;i++){
    if(float(i)>=u_scene.w)break;
    float f=float(i);
    vec2 c=vec2(sin(t*(.21+f*.071)+f*2.4+u_look.w),cos(t*(.17+f*.093)+f*1.7))*(.45+u_look.x*.35);
    float w=exp(-dot(p-c,p-c)*6.);
    acc+=u_colors[i]*w;tot+=w;
  }
  return acc/tot;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*u_scene.xy)/min(u_scene.x,u_scene.y)*1.16+u_pan;
  vec3 col=(shade(p,u_scene.z)-.5)*u_look.y+.5;
  col+=(grain(gl_FragCoord.xy+u_look.w)-.5)*u_look.z;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

export interface MeshOptions {
  /** Hex colours, the first is the base. Up to 6. */
  colors: string[];
  /** Where the field is centred, in shader units: positive x moves the blobs left. */
  pan?: [number, number];
  /** Seconds into the drift to start, so two meshes on one page don't match. */
  offset?: number;
  seed?: number;
}

const hexToRgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);

export function mountMesh(canvas: HTMLCanvasElement, o: MeshOptions): void {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl || softwareGl(gl)) return;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

  const setup = () => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const cols = new Float32Array(18);
    o.colors.forEach((hex, i) => cols.set(hexToRgb(hex), i * 3));
    gl.uniform3fv(gl.getUniformLocation(prog, 'u_colors'), cols);
    gl.uniform4f(gl.getUniformLocation(prog, 'u_look'), 0.34, 1.16, 0.09, o.seed ?? 1453 % 31);
    gl.uniform2f(gl.getUniformLocation(prog, 'u_pan'), ...(o.pan ?? [0, 0]));
  };
  setup();
  const uScene = gl.getUniformLocation(prog, 'u_scene');

  const still = !matchMedia(breakpoints.motionOk).matches;
  const t0 = performance.now() - (o.offset ?? 0) * 1000;
  let raf = 0;
  let visible = false;
  let lost = false;
  let shown = false;

  // The canvas's pixel size, updated by the ResizeObserver below rather than read on every frame.
  const fit = (cssW: number, cssH: number) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };
  fit(canvas.clientWidth, canvas.clientHeight);

  const draw = () => {
    const t = still ? 6 + (o.offset ?? 0) : ((performance.now() - t0) / 1000) * 0.73;
    gl.uniform4f(uScene, canvas.width, canvas.height, t, o.colors.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) {
      shown = true;
      canvas.classList.add('is-on');
    }
  };
  const loop = () => {
    draw();
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (lost || !visible) return;
    if (still || document.hidden) draw();
    else loop();
  };

  new IntersectionObserver((e) => {
    visible = e[0]!.isIntersecting;
    run();
  }).observe(canvas);
  new ResizeObserver((entries) => {
    const box = entries[0]!.contentRect;
    fit(box.width, box.height);
    if (!raf && visible && !lost) draw();
  }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  // No preventDefault: the context is never restored, so the old program can't leave a black box behind.
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    shown = false;
    canvas.classList.remove('is-on');
    run();
  });
}

/**
 * True when WebGL is drawn on the CPU (SwiftShader, llvmpipe, Microsoft Basic Render): there a full-screen shader
 * at 60 fps would tie up the main thread, so the CSS fallback is the better experience.
 */
export function softwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(name);
}

/** True where a mesh should run: not on phones, not with Save-Data. */
export function meshAllowed(): boolean {
  return !matchMedia(breakpoints.phone).matches && !saveData();
}
