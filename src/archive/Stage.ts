import gsap from 'gsap';
import * as THREE from 'three';
import { asset } from '../photography/asset';
import { lightTent } from '../core/stage.js';
import { rng } from '../core/math.js';
import { box, metal, slab, std } from '../models/parts.js';
import { models, type Model } from './models';
import { byId, type Exhibit } from './projects';
import { screens, W as SW, H as SH } from './screens';

/**
 * The studio: one bench, one set of warm lamps, one camera. Every project is an exhibit placed on it.
 *
 * The canvas covers the whole window. The exhibit is centered in a rectangle (`from` in the archive, `to` in
 * the opened project) and `open` moves it from one to the other, so the same object travels between the views.
 */
export type Rect = { x: number; y: number; w: number; h: number };
type Item = { root: THREE.Object3D; half: [number, number]; y: number; lift: number; model?: Model; flat: boolean; yaw: number; pitch: number; begin?: () => void; end?: () => void; tick?: (t: number, dt: number) => boolean; dispose: () => void };
const FOV = 24, TAN = Math.tan((FOV * Math.PI) / 360), mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

/** Bench and lamp settings for each kind of work: brightness of key, rim and backdrop. */
const moods = { software: [150, 55, 0.5], electronics: [330, 170, 0.85], fabrication: [290, 110, 1] } as const;

export class Stage {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
  private key = new THREE.SpotLight(0xffe4c6, 300, 0, 0.5, 0.9, 1.7); private rim = new THREE.SpotLight(0xffb676, 120, 0, 0.36, 1, 1.7); private wall: THREE.ShaderMaterial;
  private items = new Map<string, Promise<Item>>(); private now: Item | null = null; private wanted = ''; private shown = ''; private raf = 0; private last = 0; private slow = 1 / 60; private frames = 0; private dirty = 4;
  private size = { w: 1, h: 1, dpr: Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 1.75) };
  from: Rect = { x: 0, y: 0, w: 1, h: 1 }; to: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** Tweened values. */
  private v = { open: 0, apart: 0, zoom: 1, yaw: 0, pitch: 0.2, enter: 0, key: 290, rim: 110, wall: 1 };
  private goal = { yaw: 0, pitch: 0.2, zoom: 1 }; private spin = 0; private held = false; private touched = false; private time = 0;
  labels: HTMLElement[] = [];
  running = true;

  constructor(private canvas: HTMLCanvasElement, private fade: HTMLCanvasElement, private calm: boolean, onLost: () => void) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    const { gl, scene } = this;
    gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.18; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.setClearColor(0, 0);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); onLost(); });
    // Soft boxes seen in the metal: a wide warm one above, a long copper strip on the right, a dim fill in front.
    scene.environment = lightTent(gl, [['#ffeacf', 9, [9, 2.2], [-2, 8, 3]], ['#ffd2a0', 4.5, [1.3, 9], [9, 2, 1]], ['#fff1de', 3.6, [1.6, 8], [-9, 3, 3]], ['#fff0dc', 1.7, [10, 4], [0, 3, 11]], ['#a5673a', 0.8, [12, 2], [0, 1, -10]]], 0x15120f);
    scene.environmentIntensity = 0.74;
    this.key.position.set(-5.5, 8.5, 6.5); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.radius = 7; this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03;
    this.key.shadow.camera.near = 4; this.key.shadow.camera.far = 22; this.key.target.position.set(0, 0.6, 0); this.rim.position.set(4.6, 5.6, -6); this.rim.target.position.set(0, 1.1, -0.2);
    scene.add(this.key, this.key.target, this.rim, this.rim.target);

    // The bench: dark brushed metal that fades into the room.
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, r = rng(3); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 5200; i++) { const s = 60 + r() * 420; g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.1})` : `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 1300 - 200, r() * 512, s, 0.6 + r()); }
    const brushed = new THREE.CanvasTexture(c); brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping; brushed.repeat.set(5, 8); brushed.anisotropy = 8;
    const bench = new THREE.MeshStandardMaterial({ color: 0x2b2826, metalness: 0.55, roughness: 0.78, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.18, envMapIntensity: 0.5, transparent: true, depthWrite: false });
    bench.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(6.6, 1.2, length(vR * vec2(1., .9)));');
    };
    const top = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), bench); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.renderOrder = -2;
    // The lamp's glow on the wall behind.
    this.wall = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float k; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main(){ float a = pow(max(0., 1. - length(q * vec2(1., 1.) - vec2(-.05, .06))), 2.1); gl_FragColor = vec4(vec3(.55, .38, .24), a * .42 * k + (h(gl_FragCoord.xy) - .5) * .012 * step(.001, a)); }' });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(24, 17), this.wall); glow.position.set(0, 2.2, -8); glow.renderOrder = -3; scene.add(glow, top);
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
      // Parts that swing below the bench when taken apart lift the whole exhibit.
      model.explode?.(1); root.updateMatrixWorld(true); const lift = model.explode ? Math.max(0, 0.18 - new THREE.Box3().setFromObject(root, true).min.y) : 0; model.explode?.(0);
      return { root, model, half: [model.frame.r, model.frame.r], y: model.frame.y, lift, flat: false, yaw: model.yaw, pitch: model.pitch, dispose, tick: model.tick && ((t, dt) => { model.tick!(t, dt); return true; }) };
    }
    /** A plate that stands on the bench, with its picture unlit so that its colors stay true. */
    const plate = (map: THREE.Texture, w: number, h: number, screen = false) => {
      const g = new THREE.Group(), up = new THREE.Group(), edge = screen ? metal.black() : std(0x9a6a3e, 0.34, 1), d = screen ? 0.16 : 0.07, m = screen ? 0.07 : 0.035;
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

  /** Puts a project on the bench. The last picture of the old one fades over it. */
  async show(id: string, quick = false) {
    if (this.wanted === id) return; this.wanted = id;
    let next: Item; try { next = await this.item(id); } catch { console.warn('exhibit did not load:', id); return; }
    if (this.wanted !== id || next === this.now) return;
    const { now, v, goal, fade } = this;
    if (now) {
      this.draw(); // the drawing buffer is only readable right after drawing
      if (fade.width !== this.canvas.width || fade.height !== this.canvas.height) { fade.width = this.canvas.width; fade.height = this.canvas.height; }
      const g = fade.getContext('2d')!; g.clearRect(0, 0, fade.width, fade.height); g.drawImage(this.canvas, 0, 0);
      fade.getAnimations().forEach((a) => a.cancel()); fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: quick ? 1 : 340, easing: 'cubic-bezier(.4,0,.2,1)' });
      now.end?.(); now.model?.explode?.(0); this.scene.remove(now.root);
    }
    gsap.killTweensOf(v, 'apart,enter,key,rim,wall'); gsap.killTweensOf(goal);
    this.now = next; this.shown = id; this.scene.add(next.root); next.begin?.(); this.touched = false; this.spin = 0;
    v.apart = 0; this.building = false; next.model?.explode?.(0); Object.assign(goal, { yaw: next.yaw, pitch: next.pitch, zoom: 1 }); Object.assign(v, { yaw: next.yaw, pitch: next.pitch, zoom: 1 });
    const mood = moods[byId[id].categories[0]], still = quick || this.calm || !now;
    if (still) { v.enter = 1; [v.key, v.rim, v.wall] = mood; } else { v.enter = 0; gsap.to(v, { enter: 1, duration: 0.7, ease: 'power3.out' }); gsap.to(v, { key: mood[0], rim: mood[1], wall: mood[2], duration: 0.45 }); }
    // An object with parts arrives in pieces and puts itself together.
    if (next.model?.explode && !quick && !this.calm) { v.apart = 1; this.building = true; gsap.to(v, { apart: 0, duration: 1.7, delay: 0.15, ease: 'power2.inOut', onComplete: () => { this.building = false; } }); }
    this.dirty = 4;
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
  drag(dx: number, dy: number, dt: number) {
    const n = this.now; if (!n) return; const g = this.goal;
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
    const fill = 0.86, D = Math.max((hx * size.h) / (r.w * fill * TAN), (hy * size.h) / (r.h * fill * TAN)) / v.zoom;
    const sway = this.calm || this.touched || now.flat ? 0 : Math.sin(this.time * 0.35) * 0.09;
    now.root.rotation.y = v.yaw + sway + (1 - v.enter) * 0.2; now.root.position.y = now.lift * a;
    camera.position.set(0, y + Math.sin(v.pitch) * D, Math.cos(v.pitch) * D); camera.lookAt(0, y, 0);
    camera.setViewOffset(size.w, size.h, size.w / 2 - (r.x + r.w / 2), size.h / 2 - (r.y + r.h / 2), size.w, size.h); camera.updateMatrixWorld();
    this.key.intensity = v.key * (0.55 + 0.45 * v.enter); this.rim.intensity = v.rim; this.wall.uniforms.k.value = v.wall * (0.75 + 0.25 * v.enter);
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
