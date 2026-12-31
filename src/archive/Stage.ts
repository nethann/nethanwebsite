import gsap from 'gsap';
import * as THREE from 'three';
import { asset } from '../photography/asset';
import { lightTent } from '../core/stage.js';
import { rng } from '../core/math.js';
import { box, metal, slab, std } from '../models/parts.js';
import { models, type Model } from './models';
import { lights } from './lights';
import { byId, type Exhibit } from './projects';
import { screens, W as SW, H as SH } from './screens';

/**
 * The studio: one sweep of seamless paper, three lamps, one camera. Every project is an exhibit placed in it,
 * and brings its own lighting from lights.ts.
 *
 * The canvas covers the whole window. The exhibit is centered in a rectangle (`from` in the archive, `to` in
 * the opened project) and `open` moves it from one to the other, so the same object travels between the views.
 */
export type Rect = { x: number; y: number; w: number; h: number };
type Item = { root: THREE.Object3D; half: [number, number]; y: number; lift: number; model?: Model; flat: boolean; yaw: number; pitch: number; begin?: () => void; end?: () => void; tick?: (t: number, dt: number) => boolean; dispose: () => void };
const FOV = 24, TAN = Math.tan((FOV * Math.PI) / 360), mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

/** How long one exhibit and its light take to become the next, in milliseconds. */
const CROSSFADE = 760;

export class Stage {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
  private key = new THREE.SpotLight(0xffffff, 0, 0, 0.62, 1, 1.7); private rim = new THREE.SpotLight(0xffffff, 0, 0, 0.36, 1, 1.7); private back = new THREE.SpotLight(0xffffff, 0, 0, 0.8, 1, 1.7); private paper: THREE.MeshStandardMaterial;
  /** Where the list ends in drawn pixels, how much of the flag is in place, and pixels per CSS pixel. */
  private flag = { value: new THREE.Vector3(0, 0, 1) };
  private items = new Map<string, Promise<Item>>(); private now: Item | null = null; private wanted = ''; private shown = ''; private raf = 0; private last = 0; private slow = 1 / 60; private frames = 0; private dirty = 4;
  private size = { w: 1, h: 1, dpr: Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 1.75) };
  from: Rect = { x: 0, y: 0, w: 1, h: 1 }; to: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** Tweened values. */
  private v = { open: 0, apart: 0, zoom: 1, yaw: 0, pitch: 0.2, enter: 0 };
  private goal = { yaw: 0, pitch: 0.2, zoom: 1 }; private spin = 0; private held = false; private touched = false; private time = 0;
  labels: HTMLElement[] = [];
  running = true;

  constructor(private canvas: HTMLCanvasElement, private fade: HTMLCanvasElement, private calm: boolean, onLost: () => void) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const { gl, scene } = this;
    gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.15; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; scene.background = new THREE.Color(0x101114);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); onLost(); });
    // Soft boxes seen in metal and gloss: a wide one above, strips left and right, a dim fill in front.
    scene.environment = lightTent(gl, [['#ffffff', 9, [9, 2.2], [-2, 8, 3]], ['#eaf1fa', 4.5, [1.3, 9], [9, 2, 1]], ['#ffffff', 3.6, [1.6, 8], [-9, 3, 3]], ['#f4f6fa', 1.7, [10, 4], [0, 3, 11]], ['#8c9aab', 0.8, [12, 2], [0, 1, -10]]], 0x131416);
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.radius = 9; this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03;
    this.key.shadow.camera.near = 4; this.key.shadow.camera.far = 22; this.key.target.position.set(0, 0.6, 0); this.rim.target.position.set(0, 1.1, -0.2);
    scene.add(this.key, this.key.target, this.rim, this.rim.target, this.back, this.back.target);

    // Seamless paper: a floor that curves up into the wall without a line, wide enough to fill any window.
    const line: [number, number][] = [[46, 0], [20, 0], [8, 0], [2, 0]], R = 3.6, Z = -8;
    for (let i = 0; i <= 20; i++) { const a = (i / 20) * (Math.PI / 2); line.push([Z + R - Math.sin(a) * R, R - Math.cos(a) * R]); }
    line.push([Z, 12], [Z, 40]);
    const sweep = new THREE.PlaneGeometry(1, 1, 24, line.length - 1), at = sweep.attributes.position;
    for (let i = 0; i < at.count; i++) { const [z, y] = line[Math.floor(i / 25)]; at.setXYZ(i, ((i % 25) / 24 - 0.5) * 110, y, z); }
    sweep.computeVertexNormals();
    this.paper = new THREE.MeshStandardMaterial({ roughness: 0.94, envMapIntensity: 0.1, dithering: true, side: THREE.DoubleSide });
    // A flag keeps the lamps off the floor in front and off everything behind the list, where the text stands, and the paper never falls below the page color.
    this.paper.onBeforeCompile = (s) => {
      s.uniforms.uFlag = this.flag;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec3 uFlag;').replace('#include <opaque_fragment>', 'outgoingLight *= mix(1., .06, smoothstep(-.6, 3.2, vAt.z)) * mix(1., .35, smoothstep(5., 17., abs(vAt.x))) * mix(1., .27, uFlag.y * (1. - smoothstep(uFlag.x - uFlag.z * 90., uFlag.x + uFlag.z * 240., gl_FragCoord.x)));\noutgoingLight += vec3(.0042, .0046, .0058);\n#include <opaque_fragment>');
    };
    const cove = new THREE.Mesh(sweep, this.paper); cove.receiveShadow = true; cove.renderOrder = -2; scene.add(cove);
    this.resize(); addEventListener('resize', this.resize);
    this.raf = requestAnimationFrame(this.loop);
  }

  resize = () => {
    const { size, gl } = this; size.w = innerWidth; size.h = innerHeight;
    gl.setPixelRatio(size.dpr); gl.setSize(size.w, size.h, false); this.camera.aspect = size.w / size.h; this.dirty = 4;
  };
  stop() { cancelAnimationFrame(this.raf); this.running = false; }
  destroy() { this.stop(); removeEventListener('resize', this.resize); gsap.killTweensOf([this.v, this.goal]); this.gl.dispose(); }
  wake() { this.dirty = 4; }

  /* ---------- exhibits ---------------------------------------------------------- */
  private item(id: string) {
    let p = this.items.get(id);
    if (p) { this.items.delete(id); this.items.set(id, p); return p; } // most recently used last
    p = this.make(byId[id].exhibit); this.items.set(id, p); p.catch(() => this.items.delete(id));
    // Keep a handful ready and let the oldest go, so a long archive never fills the graphics memory.
    for (const [old, q] of this.items) { if (this.items.size <= 9) break; if (old !== id && old !== this.wanted) { this.items.delete(old); q.then((i) => i !== this.now && i.dispose()).catch(() => {}); } }
    return p;
  }
  preload(id?: string) { if (id) this.item(id).catch(() => {}); }

  private async make(e: Exhibit): Promise<Item> {
    const root = new THREE.Group(), free: { dispose: () => void }[] = [];
    const dispose = () => { root.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); } }); free.forEach((f) => f.dispose()); };
    if (e.kind === 'model') {
      const model = await models[e.model](); root.add(model.root); model.tick?.(2, 0.016);
      // Parts that swing below the floor when taken apart lift the whole exhibit.
      model.explode?.(1); root.updateMatrixWorld(true); const lift = model.explode ? Math.max(0, 0.18 - new THREE.Box3().setFromObject(root, true).min.y) : 0; model.explode?.(0);
      return { root, model, half: [model.frame.r, model.frame.r], y: model.frame.y, lift, flat: false, yaw: model.yaw, pitch: model.pitch, dispose, tick: model.tick && ((t, dt) => { model.tick!(t, dt); return true; }) };
    }
    /** A plate that stands in the studio, with its picture unlit so that its colors stay true. */
    const plate = (map: THREE.Texture, w: number, h: number, screen = false) => {
      const g = new THREE.Group(), up = new THREE.Group(), edge = screen ? metal.black() : std(0x5a5e64, 0.36, 1), d = screen ? 0.16 : 0.07, m = screen ? 0.07 : 0.035;
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const picture = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false })); picture.position.set(0, h / 2 + m, d + 0.012);
      up.add(slab(w + m * 2, h + m * 2, d, screen ? 0.07 : 0.02, edge, 0, h / 2 + m, 0, 0.012), picture); up.rotation.x = -0.055; up.position.y = 0.07;
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { map: { value: map }, h: { value: h } }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform sampler2D map; uniform float h; varying vec2 q; void main(){ vec3 c = vec3(0.); for (int i = -3; i <= 3; i++) for (int j = -1; j <= 1; j++) c += textureLod(map, clamp(q + vec2(float(i) * .012, float(j) * .008), 0., 1.), 3.).rgb; float a = smoothstep(1. / h, 0., q.y); float e = .02 + .16 * q.y; a *= smoothstep(0., e, q.x) * smoothstep(1., 1. - e, q.x); gl_FragColor = vec4(c / 21. * a * a * .11, 1.);\n#include <colorspace_fragment>\n}' }));
      mirror.scale.y = -1; mirror.position.set(0, -h / 2 - 0.02, d); mirror.renderOrder = -1;
      g.add(up, mirror, box(Math.min(1.6, w * 0.5), 0.07, 0.62, metal.black(), 0, 0.035, 0.02)); return g;
    };
    if (e.kind === 'screen') {
      const c = document.createElement('canvas'); c.width = SW; c.height = SH; const g = c.getContext('2d')!, paint = screens[e.screen], map = new THREE.CanvasTexture(c); map.generateMipmaps = true;
      let p = 0, drawn = -1; const h = 2.25, w = (h * SW) / SH, show = () => { if (Math.abs(p - drawn) < 0.004 && p < 1) return; drawn = p; paint(g, p); map.needsUpdate = true; };
      await Promise.race([document.fonts.load('600 40px "Archivo Variable"').catch(() => {}), new Promise((r) => setTimeout(r, 500))]);
      p = 1; show(); root.add(plate(map, w, h, true));
      return { root, lift: 0, half: [w / 2, h / 2 + 0.08], y: h / 2 + 0.1, flat: true, yaw: -0.3, pitch: 0.1, dispose, begin: () => { p = this.calm ? 1 : 0.12; drawn = -1; show(); }, tick: (_, dt) => { if (p >= 1) return false; p = Math.min(1, p + dt / 7); show(); return true; } };
    }
    if (e.kind === 'film') {
      const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      const still = await new THREE.TextureLoader().loadAsync(asset(e.film.poster)), im = still.image as HTMLImageElement, h = 2.2, w = (h * im.width) / im.height, body = plate(still, w, h); root.add(body);
      let film: THREE.VideoTexture | null = null;
      const pics: THREE.Mesh[] = []; body.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; if (m?.isMeshBasicMaterial) pics.push(o as THREE.Mesh); });
      v.addEventListener('playing', () => { if (film) return; film = new THREE.VideoTexture(v); film.colorSpace = THREE.SRGBColorSpace; pics.forEach((m) => { (m.material as THREE.MeshBasicMaterial).map = film; }); });
      free.push(still, { dispose: () => { v.pause(); v.removeAttribute('src'); v.load(); film?.dispose(); } });
      return { root, lift: 0, half: [w / 2, h / 2 + 0.08], y: h / 2 + 0.1, flat: true, yaw: -0.26, pitch: 0.1, dispose, begin: () => { if (this.calm) return; if (!v.src) v.src = asset(e.film.src); v.play().catch(() => {}); }, end: () => v.pause(), tick: () => !v.paused };
    }
    const maps = await Promise.all(e.pictures.slice(0, 2).map((p) => new THREE.TextureLoader().loadAsync(asset(p.src))));
    const dims = maps.map((t) => { const i = t.image as HTMLImageElement, r = i.width / i.height, h = Math.min(2.5, 3.9 / r); return [h * r, h]; });
    maps.forEach((t, i) => { this.gl.initTexture(t); const p = plate(t, dims[i][0], dims[i][1]); if (i) { p.position.set(dims[0][0] / 2 + 1.05 - dims[1][0] / 2, 0, -1.5); p.rotation.y = -0.12; } else if (maps[1]) { p.position.x = -0.62; p.rotation.y = 0.06; } root.add(p); });
    const [w, h] = dims[0];
    return { root, lift: 0, half: [w / 2 + (maps[1] ? 0.74 : 0), h / 2 + 0.08], y: h / 2 + 0.1, flat: true, yaw: maps[1] ? -0.12 : -0.24, pitch: 0.1, dispose };
  }

  /** Puts a project in the studio. The last picture of the old one fades over it. */
  async show(id: string, quick = false) {
    if (this.wanted === id) return; this.wanted = id;
    let next: Item; try { next = await this.item(id); } catch { console.warn('exhibit did not load:', id); return; }
    if (this.wanted !== id || next === this.now) return;
    const { now, v, goal, fade } = this;
    if (now) {
      this.draw(); // the drawing buffer is only readable right after drawing
      if (fade.width !== this.canvas.width || fade.height !== this.canvas.height) { fade.width = this.canvas.width; fade.height = this.canvas.height; }
      // A click during a crossfade starts from what is on screen: the two pictures are mixed as they stand.
      const g = fade.getContext('2d')!, busy = fade.getAnimations()[0]; g.globalAlpha = busy ? 1 - +getComputedStyle(fade).opacity : 1; g.drawImage(this.canvas, 0, 0);
      busy?.cancel(); fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: quick || this.calm ? 1 : CROSSFADE, easing: 'cubic-bezier(.45,0,.3,1)' });
      now.end?.(); now.model?.explode?.(0); this.scene.remove(now.root);
    }
    gsap.killTweensOf(v, 'apart,enter'); gsap.killTweensOf(goal);
    this.now = next; this.shown = id; this.scene.add(next.root); next.begin?.(); this.touched = false; this.spin = 0;
    v.apart = 0; this.building = false; next.model?.explode?.(0); Object.assign(goal, { yaw: next.yaw, pitch: next.pitch, zoom: 1 }); Object.assign(v, { yaw: next.yaw, pitch: next.pitch, zoom: 1 });
    this.light(id);
    if (quick || this.calm || !now) v.enter = 1; else { v.enter = 0; gsap.to(v, { enter: 1, duration: 1, ease: 'power3.out' }); }
    // An object with parts arrives in pieces and puts itself together.
    if (next.model?.explode && !quick && !this.calm) { v.apart = 1; this.building = true; gsap.to(v, { apart: 0, duration: 1.7, delay: 0.15, ease: 'power2.inOut', onComplete: () => { this.building = false; } }); }
    this.dirty = 4;
  }

  /** Moves the lamps for a project. The crossfade covers the change. */
  private light(id: string) {
    const l = lights[byId[id].light ?? 'slate'], { key, rim, back, paper, scene } = this;
    paper.color.setHex(l.paper); scene.environmentIntensity = l.fill;
    for (const [lamp, set] of [[key, l.key], [rim, l.rim], [back, l.back]] as const) { lamp.color.setHex(set.color); lamp.intensity = set.power; lamp.position.set(...(set.at as [number, number, number])); }
    back.angle = l.back.spread; back.target.position.set(l.back.aim[0], l.back.aim[1], -8);
  }

  /* ---------- controls ---------------------------------------------------------- */
  openTo(k: number, instant = false) { gsap.killTweensOf(this.v, 'open'); if (instant || this.calm) { this.v.open = k; this.dirty = 4; return Promise.resolve(); } return gsap.to(this.v, { open: k, duration: k ? 0.85 : 0.65, ease: 'power3.inOut' }).then(() => {}); }
  /** Told how far apart the parts are, whenever that changes. */
  watch = new Set<(t: number) => void>(); private told = -1; private building = false;
  apart(t: number, glide = false) { this.building = false; gsap.killTweensOf(this.v, 'apart'); if (glide && !this.calm) gsap.to(this.v, { apart: t, duration: 1.1, ease: 'power2.inOut' }); else this.v.apart = t; this.dirty = 4; }
  get apartness() { return this.v.apart; }
  zoom(by: number) { this.goal.zoom = clamp(this.goal.zoom * by, 0.55, 2.6); this.dirty = 4; }
  reset() { const n = this.now; if (!n) return; this.spin = 0; this.touched = false; this.goal.yaw = this.v.yaw = ((this.v.yaw + Math.PI) % (Math.PI * 2)) - Math.PI; Object.assign(this.goal, { yaw: n.yaw, pitch: n.pitch, zoom: 1 }); this.apart(0, true); }
  hold(on: boolean) { this.held = on; if (on) { this.spin = 0; this.touched = true; } }
  poke() { this.now?.model?.poke?.(); }
  /** Changes of direction during a quick drag: a few in a row count as a shake. */
  private turns = 0; private way = 0; private run = 0; private turned = 0;
  drag(dx: number, dy: number, dt: number) {
    const n = this.now; if (!n) return; const g = this.goal;
    if (dx) { const way = Math.sign(dx); if (way !== this.way) { if (this.run > 40) { this.turns = this.time - this.turned < 0.7 ? this.turns + 1 : 1; this.turned = this.time; } this.way = way; this.run = 0; } this.run += Math.abs(dx); if (this.turns >= 3) { this.turns = 0; n.model?.shake?.(); } }
    g.yaw += dx * 0.0075; g.pitch = clamp(g.pitch + dy * 0.005, 0.02, n.flat ? 0.5 : 1.25); if (n.flat) g.yaw = clamp(g.yaw, -0.95, 0.95); else this.spin = mix(this.spin, (dx * 0.0075) / Math.max(dt, 0.008), 0.4);
    this.dirty = 4;
  }

  /* ---------- drawing ----------------------------------------------------------- */
  private loop = (ms: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (ms - this.last) / 1000 || 0.016); this.last = ms;
    if (!this.running || document.hidden) return;
    this.step(dt);
  };
  step(dt: number) {
    const { v, goal, now } = this; if (!now) return;
    this.time += dt;
    if (!this.held && Math.abs(this.spin) > 0.01 && !now.flat) { goal.yaw += this.spin * dt; this.spin *= Math.exp(-dt * 2.6); this.dirty = 3; }
    const k = 1 - Math.exp(-dt * 11); let moving = 0;
    for (const n of ['yaw', 'pitch', 'zoom'] as const) { const d = goal[n] - v[n]; moving += Math.abs(d); v[n] += d * k; }
    const alive = (!this.calm && now.tick?.(this.time, dt)) || (!this.calm && !now.flat && !this.touched);
    if (moving > 0.0005 || gsap.isTweening(v)) this.dirty = 3;
    if (!alive && this.dirty <= 0) return;
    document.documentElement.classList.toggle('enlarged', goal.zoom > 1.12);
    this.dirty--; this.draw();
    // If frames run long, draw fewer pixels.
    this.slow = mix(this.slow, dt, 0.05); if (++this.frames > 50 && this.slow > 0.027 && this.size.dpr > 0.8) { this.size.dpr = Math.max(0.75, this.size.dpr * 0.8); this.frames = 0; this.slow = 1 / 60; this.resize(); }
  }
  private p = new THREE.Vector3();
  draw() {
    const { v, now, camera, size, from, to } = this; if (!now) return;
    const o = v.open, r = { x: mix(from.x, to.x, o), y: mix(from.y, to.y, o), w: mix(from.w, to.w, o), h: mix(from.h, to.h, o) };
    now.model?.explode?.(v.apart); const f = now.model?.frame, a = v.apart * v.apart * (3 - 2 * v.apart);
    const y = f ? mix(f.y, (f.apartY ?? f.y) + now.lift, a) : now.y, hx = f ? mix(f.r, (f.apartR ?? f.r) * (size.w < 860 ? 1.22 : 1), a) : now.half[0], hy = f ? hx * 0.86 : now.half[1];
    const fill = now.flat ? 0.8 : 0.86, D = Math.max((hx * size.h) / (r.w * fill * TAN), (hy * size.h) / (r.h * fill * TAN)) / v.zoom;
    const sway = this.calm || this.touched || now.flat ? 0 : Math.sin(this.time * 0.35) * 0.09;
    now.root.rotation.y = v.yaw + sway + (1 - v.enter) * 0.2; now.root.position.y = now.lift * a;
    camera.position.set(0, y + Math.sin(v.pitch) * D, Math.cos(v.pitch) * D); camera.lookAt(0, y, 0);
    camera.setViewOffset(size.w, size.h, size.w / 2 - (r.x + r.w / 2), size.h / 2 - (r.y + r.h / 2), size.w, size.h); camera.updateMatrixWorld();
    this.flag.value.set(from.x * size.dpr, 1 - o, size.dpr);
    this.gl.render(this.scene, camera);
    this.name(this.building ? 0 : clamp((v.apart - 0.55) * 3, 0, 1), r, (hx * size.h) / (2 * TAN * D));
    if (v.apart !== this.told) { this.told = v.apart; this.watch.forEach((f) => f(v.apart)); }
  }
  /** Names of the parts: columns left and right of the exhibit, each with a line to its part. */
  private name(on: number, r: Rect, half: number) {
    const cx = r.x + r.w / 2, { labels, now, size } = this, at: { el: HTMLElement; x: number; y: number; to: number; side: number }[] = [];
    labels.forEach((el, i) => {
      const l = now?.model?.labels?.[i]; if (!l || on < 0.01) { el.style.opacity = '0'; return; }
      const b = el.firstElementChild!; if (b.textContent !== l.text) b.textContent = l.text;
      l.at.getWorldPosition(this.p).project(this.camera); const x = ((this.p.x + 1) / 2) * size.w, y = ((1 - this.p.y) / 2) * size.h;
      at.push({ el, x, y, to: y, side: x < cx ? -1 : 1 });
    });
    for (const side of [-1, 1]) {
      const col = at.filter((q) => q.side === side).sort((a, b) => a.y - b.y); let from = 124;
      col.forEach((q, i) => { q.to = clamp(q.y, from, Math.min(size.h * 0.66, r.y + r.h) - (col.length - 1 - i) * 30); from = q.to + 30; });
    }
    for (const q of at) {
      const wide = (q.el.firstElementChild as HTMLElement).offsetWidth + 14, end = clamp(cx + q.side * half * 1.04, r.x + (q.side < 0 ? wide : 0), r.x + r.w - (q.side > 0 ? wide : 0)), dx = end - q.x, dy = q.to - q.y;
      q.el.style.opacity = String(on); q.el.style.transform = `translate(${q.x}px, ${q.y}px)`; q.el.className = q.side < 0 ? 'left' : '';
      q.el.style.setProperty('--len', `${Math.hypot(dx, dy)}px`); q.el.style.setProperty('--ang', `${Math.atan2(dy, dx)}rad`); (q.el.firstElementChild as HTMLElement).style.translate = `${dx}px ${dy}px`;
    }
  }
  get model() { return this.now?.model; }
  ready(id: string) { return this.shown === id; }
}
