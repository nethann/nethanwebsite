import * as THREE from 'three';
import { clamp, lerp } from './math.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const root = document.documentElement.dataset.root || './';
export const asset = (p) => root + p;
/** Wait briefly for a font the lettering is measured with. A missing file must never stop the page. */
export const fontReady = (font) => Promise.race([document.fonts.load(font, 'Aa').catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- scroll timeline ------------------------------------------------
   Native scrolling, never hijacked. Each [data-scene] is a tall section whose
   contents are pinned with position: sticky; its progress is the film time.  */
const scenes = {};
let vh = innerHeight || 1, vw = innerWidth || 1, y = scrollY, speed = 0;

function measure() {
  vh = innerHeight || 1; vw = innerWidth || 1;
  for (const el of $$('[data-scene]')) {
    const r = el.getBoundingClientRect();
    scenes[el.dataset.scene] = { el, top: r.top + scrollY, h: r.height };
  }
}
export const scroll = {
  /** 0..1 while the scene is pinned. */
  p(id) {
    const s = scenes[id];
    const p = clamp((y - s.top) / Math.max(1, s.h - vh));
    return reduced ? Math.round(p * 8) / 8 : p;
  },
  /** 0..1 from the scene's first pixel entering to its last pixel leaving. */
  through(id) {
    const s = scenes[id];
    return clamp((y + vh - s.top) / (s.h + vh));
  },
  near(id, m = 0.5) {
    const s = scenes[id];
    return y + vh * (1 + m) > s.top && y < s.top + s.h + vh * m;
  },
  get y() { return y; },
  get speed() { return speed; },
  get vh() { return vh; },
  get vw() { return vw; },
  get portrait() { return vw / vh < 0.8; },
};

export const pointer = { x: 0, y: 0, sx: 0, sy: 0, fine: matchMedia('(pointer: fine)').matches };
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  pointer.x = (e.clientX / vw) * 2 - 1;
  pointer.y = 1 - (e.clientY / vh) * 2;
}, { passive: true });

/** Turn an object by dragging across a section. Vertical swipes still scroll. */
export function dragger(el) {
  const d = { x: 0, v: 0, held: false, used: false, step(dt) { if (!d.held) { d.x += d.v * dt; d.v *= Math.exp(-dt * 2.6); } } };
  let last = 0, lt = 0;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; d.held = true; last = e.clientX; lt = e.timeStamp; d.v = 0; el.setPointerCapture(e.pointerId); el.classList.add('held'); });
  el.addEventListener('pointermove', (e) => {
    if (!d.held) return;
    const dx = ((e.clientX - last) / vw) * 5;
    d.x += dx; d.v = lerp(d.v, dx / Math.max(0.008, (e.timeStamp - lt) / 1000), 0.4); last = e.clientX; lt = e.timeStamp; d.used = true;
  });
  const end = () => { d.held = false; el.classList.remove('held'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  return d;
}

/* ---------- stage --------------------------------------------------------- */
export class Stage {
  constructor({ fov = 32, shadows = false, exposure = 1 } = {}) {
    this.canvas = $('#stage');
    this.fov = fov;
    // Ask for the best context first, then for anything the machine will give.
    this.renderer = null;
    for (const wish of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: true }, { antialias: false, powerPreference: 'low-power' }]) {
      try { this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, ...wish }); break; } catch { /* next */ }
    }
    if (!this.renderer) document.documentElement.classList.add('no-3d');
    else {
      // Browsers keep only so many 3D pages alive. Hand this one back on leaving, and
      // start again if it was taken away or the visitor returns with the back button.
      let leaving = false;
      addEventListener('pagehide', () => { leaving = true; this.renderer.forceContextLoss(); });
      addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
      this.canvas.addEventListener('webglcontextrestored', () => { if (!leaving) location.reload(); });
    }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 200);
    this.target = new THREE.Vector3();
    this.updates = [];
    this.pins = [];
    if (this.renderer) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = exposure;
      this.renderer.shadowMap.enabled = shadows;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.setClearColor(0, 0);
    }
    this.dpr = Math.min(devicePixelRatio, vw < 700 ? 1.6 : 1.75);
    this.lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.lines.id = 'lines';
    this.lines.setAttribute('aria-hidden', 'true');
    this.canvas.after(this.lines);
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    measure();
    this.camera.aspect = vw / vh;
    if (this.renderer) {
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(vw, vh, false);
    }
    this.onResize?.();
  }

  /** Aim the camera. A tall screen backs away, so an object framed for landscape still fits. */
  shoot(pos, look, { fov = this.fov, fit = 1, roll = 0, drift = 0.06 } = {}) {
    const c = this.camera;
    const need = 1.35;
    const k = 1 + (Math.max(1, need / c.aspect) - 1) * fit * 0.8;
    const L = this.target.set(...look);
    c.position.set(lerp(L.x, pos[0], k), lerp(L.y, pos[1], k), lerp(L.z, pos[2], k));
    if (pointer.fine && !reduced) {
      const d = c.position.distanceTo(L) * drift;
      c.position.x += pointer.sx * d;
      c.position.y += pointer.sy * d * 0.6;
    }
    c.fov = fov;
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(L);
    c.updateProjectionMatrix();
  }

  /** A DOM label tied by a leader line to a point on an object. */
  pin(el, object, point = [0, 0, 0]) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.lines.append(line);
    const p = { el, object, point: new THREE.Vector3(...point), line, on: 0 };
    this.pins.push(p);
    return p;
  }

  layoutPins() {
    const v = new THREE.Vector3();
    for (const p of this.pins) {
      const o = clamp(p.on);
      p.el.style.opacity = o;
      p.el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
      if (o < 0.02) { p.line.setAttribute('d', ''); continue; }
      v.copy(p.point);
      p.object.localToWorld(v).project(this.camera);
      const x = (v.x * 0.5 + 0.5) * vw, yy = (0.5 - v.y * 0.5) * vh;
      const r = p.el.getBoundingClientRect();
      const left = x < r.left + r.width / 2;
      const ex = left ? r.left - 10 : r.right + 10, ey = r.top + r.height / 2;
      const kx = lerp(ex, x, 0.28);
      const len = Math.hypot(x - kx, yy - ey) + Math.abs(kx - ex);
      p.line.setAttribute('d', `M${ex} ${ey}L${kx} ${ey}L${x} ${yy}`);
      p.line.style.strokeDasharray = `${len * o} ${len}`;
    }
  }

  add(fn) { this.updates.push(fn); return this; }

  frame(dt, t) {
    const prev = y;
    y = reduced ? scrollY : lerp(y, scrollY, 1 - Math.exp(-dt * 8));
    if (Math.abs(y - scrollY) < 0.15) y = scrollY;
    speed = lerp(speed, (y - prev) / Math.max(dt, 0.008) / vh, 1 - Math.exp(-dt * 6));
    pointer.sx = lerp(pointer.sx, pointer.x, 1 - Math.exp(-dt * 3));
    pointer.sy = lerp(pointer.sy, pointer.y, 1 - Math.exp(-dt * 3));
    for (const fn of this.updates) fn(t, dt);
    this.camera.updateMatrixWorld();
    this.layoutPins();
    if (this.renderer && !this.hidden && !this.paused) this.renderer.render(this.scene, this.camera);
  }

  start() {
    document.fonts?.ready.then(() => this.resize(), () => {});
    addEventListener('load', () => this.resize());
    new ResizeObserver(() => measure()).observe(document.body);
    this.resize();
    y = scrollY;
    // Lay out the first frame now, so nothing depends on the browser granting an animation frame.
    this.frame(0.016, 0);
    const html = document.documentElement;
    html.classList.add('ready');
    const light = () => html.classList.add('lit');
    THREE.DefaultLoadingManager.onLoad = light;
    setTimeout(light, 1200);
    // Design aid: with #still the loop is off and __shot(y) draws one frame.
    if (location.hash === '#still') {
      window.__shot = (to, t = 4) => { scrollTo({ top: to, behavior: 'instant' }); measure(); y = scrollY; speed = 0; this.frame(0.016, t); };
      window.__scenes = scenes;
      return;
    }
    let last = performance.now(), slow = 0, count = 0, errors = 0;
    this.renderer?.setAnimationLoop?.(null);
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      try {
        this.frame(dt, reduced ? 0 : now / 1000);
      } catch (e) {
        console.error(e);
        if (++errors > 3) { window.__fail?.(e.message); return; }
      }
      // Trade resolution for smoothness on slower machines.
      if (++count > 40 && document.visibilityState === 'visible') {
        slow = lerp(slow, dt, 0.05);
        if (slow > 0.026 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); slow = 0.016; count = 0; this.resize(); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

/* ---------- light and textures -------------------------------------------- */
/** A photographic light tent: soft boxes around the object, seen only as reflections. */
export function lightTent(renderer, boxes, ambient = 0x050505) {
  if (!renderer) return null;
  const s = new THREE.Scene();
  s.background = new THREE.Color(ambient);
  for (const [color, power, size, pos] of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer);
  const env = g.fromScene(s, 0.02).texture;
  g.dispose();
  return env;
}

const loader = new THREE.TextureLoader();
export function texture(path, { repeat, color = true, renderer } = {}) {
  const t = loader.load(asset(path));
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const loadImage = (path) => new Promise((res) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(null);
  i.src = asset(path);
});
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = (fn) => { fn(g, w, h); t.needsUpdate = true; };
  return t;
}

/* ---------- kinetic type --------------------------------------------------- */
/** Wrap each letter in a span; the words stay readable to screen readers. */
export function letters(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
  el.textContent = '';
  const res = [];
  for (const word of text.split(' ')) {
    const w = document.createElement('span');
    w.className = 'w';
    w.ariaHidden = 'true';
    for (const ch of word) {
      const s = document.createElement('span');
      s.className = 'l';
      s.textContent = ch;
      w.append(s);
      res.push(s);
    }
    el.append(w, ' ');
  }
  return res;
}
/** Show a block for part of a scene, and take it out of the way otherwise. */
export function show(el, o, transform = '') {
  el.style.opacity = o;
  el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  if (transform !== null) el.style.transform = transform;
}
