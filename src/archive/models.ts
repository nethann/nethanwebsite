import * as THREE from 'three';
import { makeRobot, makeUno } from '../models/robot.js';
import { asset } from '../photography/asset';
import { box, cyl, extrude, mesh, metal, roundRect, slab, std, tube } from '../models/parts.js';
import { rng } from '../core/math.js';

/**
 * The interactive objects. Each stands on y = 0, faces +z and says what it can do.
 * They are redrawn from Nethan's photographs and diagrams, not scans.
 */
export type Model = {
  root: THREE.Object3D;
  /** Center and radius of what the camera should frame, whole and taken apart. */
  frame: { y: number; r: number; apartY?: number; apartR?: number };
  yaw: number; pitch: number;
  /** 0 is whole, 1 is taken apart. */
  explode?: (t: number) => void;
  tick?: (time: number, dt: number) => void;
  /** What a click or tap on the opened object does, and a quick shake from side to side. */
  poke?: () => void; shake?: () => void;
  /** Names shown while the object is apart. `side` is where the text goes. */
  labels?: { text: string; at: THREE.Object3D }[];
};

/** A small drawn texture. */
function draw(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void, color = true, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const wood = (light: string, dark: string, seed = 4) => draw(512, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = light; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 230; i++) { const y = r() * h, a = r() * 7; g.strokeStyle = dark; g.globalAlpha = 0.04 + r() * 0.13; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.011 + a) * 7 + Math.sin(x * 0.03 + a * 3) * 1.6); g.stroke(); }
  g.globalAlpha = 1;
});
const card = () => draw(512, 512, (g, w, h) => {
  const r = rng(6); g.fillStyle = '#b98f62'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) { g.fillStyle = y % 18 ? 'rgba(90,58,28,.055)' : 'rgba(255,225,180,.05)'; g.fillRect(0, y, w, 9); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(70,42,20,.16)' : 'rgba(255,232,200,.13)'; g.fillRect(r() * w, r() * h, 1 + r() * 7, 1); }
});
const ease = (t: number) => t * t * (3 - 2 * t);

/* ---------- the rover --------------------------------------------------------- */
function robot(): Model {
  const g = makeRobot() as THREE.Group & { userData: { parts: THREE.Object3D[]; assemble: (t: number) => void; led: THREE.MeshStandardMaterial } };
  g.userData.assemble(1); g.userData.led.emissiveIntensity = 3;
  const root = new THREE.Group(); root.add(g);
  const part = (n: string) => g.userData.parts.find((p) => p.userData.name === n)!;
  return {
    root, frame: { y: 0.95, r: 1.95, apartY: 1.45, apartR: 3.5 }, yaw: 0.62, pitch: 0.26,
    explode: (t) => { g.userData.assemble(1 - t); g.position.y = ease(t) * 1.75; if (t > 0) g.position.y -= 1.4 * ease(t); },
    labels: [
      { text: 'Arduino Uno', at: part('Arduino Uno') }, { text: 'Ultrasonic sensor', at: part('Ultrasonic sensor, HC-SR04') },
      { text: 'Bluetooth module', at: part('Bluetooth, HC-06') }, { text: 'Battery pack', at: part('Battery pack') }, { text: 'Gear motor', at: part('Gear motor') }, { text: 'Cardboard body', at: part('Cardboard body') },
    ],
  };
}

/* ---------- the pyramid ------------------------------------------------------- */
function pyramid(): Model {
  const root = new THREE.Group(), W = 2.7, H = 2.35, base = W / 2, slant = Math.hypot(H, base), lean = Math.atan2(base, H);
  const ply = std(0xffffff, 0.7, 0, { map: wood('#d9b685', '#8a5f34', 12) }), burnt = std(0x2c1a10, 0.85), copper = std(0xc8713a, 0.32, 1);
  const uv = (g: THREE.BufferGeometry) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 3 + 0.5, p.getY(i) / 3); return g; };
  const lamps: { m: THREE.MeshStandardMaterial; halo: THREE.Sprite; k: number }[] = [], colors = [0x4f86ff, 0xfff0d8, 0xffa030, 0xff4a2a];
  const glow = draw(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(0.3, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
  const faces = [0, 1, 2, 3].map((i) => {
    const s = new THREE.Shape([[-W / 2 + 0.03, 0], [W / 2 - 0.03, 0], [0, slant - 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    const spots = [[-0.72, 0.42], [0, 0.42], [0.72, 0.42], [-0.36, 1.05], [0.36, 1.05], [0, 1.75]];
    for (const [x, y] of spots) s.holes.push(new THREE.Path().absarc(x, y, 0.062, 0, 7, true));
    const hang = new THREE.Group(), panel = new THREE.Group();
    panel.add(mesh(uv(extrude(s, 0.07, 0)), [ply, burnt]));
    spots.forEach(([x, y], j) => {
      const m = std(0xffffff, 0.25, 0, { color: colors[(i + j) % 4], emissive: colors[(i + j) % 4], emissiveIntensity: 0 });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: colors[(i + j) % 4], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      halo.position.set(x, y, 0.2); halo.scale.setScalar(0.95);
      panel.add(cyl(0.056, 0.1, m, x, y, 0.09), mesh(new THREE.SphereGeometry(0.056, 20, 12), m, x, y, 0.14), halo); lamps.push({ m, halo, k: (i * 6 + j) });
    });
    for (const [x, y, len, r] of [[-0.36, 0.72, 1.5, 1.05], [0.36, 0.72, 1.5, -1.05], [0, 0.42, 1.9, 0]]) { const t = box(len, 0.11, 0.008, copper, x, y, -0.012); t.rotation.z = r; panel.add(t); }
    panel.rotation.x = -lean; panel.position.z = base; hang.add(panel); hang.rotation.y = (i * Math.PI) / 2; root.add(hang);
    return panel;
  });
  const board = makeUno(); board.position.set(0, 0.22, 0); board.scale.setScalar(1.05);
  const floor = slab(W + 0.5, W + 0.5, 0.09, 0.05, [ply, burnt], 0, 0.045, 0, 0); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.0;
  const usb = tube([[-0.8, 0.36, -0.2], [-1.5, 0.3, -0.35], [-2.2, 0.06, 0.1], [-3.2, 0.06, 0.3]], 0.05, std(0x2b4a8c, 0.45)); usb.visible = false;
  root.add(floor, board, usb);
  const inside = new THREE.PointLight(0xffb060, 0, 5); inside.position.y = 0.8; root.add(inside);
  return {
    root, frame: { y: 1.02, r: 1.95, apartY: 1.1, apartR: 3.1 }, yaw: 0.5, pitch: 0.24,
    explode: (t) => { const k = ease(t); faces.forEach((f) => { f.position.z = base + k * 0.95; f.position.y = 0.09 + k * 0.05; f.rotation.x = -lean + k * (lean + 0.28); }); inside.intensity = k * 5; },
    tick: (time) => { for (const l of lamps) { const v = 0.18 + 0.82 * Math.max(0, Math.sin(time * 1.5 - l.k * 0.55)) ** 2; l.m.emissiveIntensity = v * 5; l.halo.material.opacity = v * 0.6; } },
    labels: [{ text: 'Arduino', at: board }, { text: 'Copper tape in place of wire', at: faces[2] }],
  };
}

/* ---------- the cardboard camera ---------------------------------------------- */
function aiy(): Model {
  const root = new THREE.Group(), S = 2, T = 0.07, map = card(), paper = std(0xffffff, 0.9, 0, { map }), cut = std(0x8d6a45, 0.95);
  const wall = (w: number, h: number, x: number, y: number, z: number) => box(w, h, T, [cut, cut, cut, cut, paper, paper], x, y, z);
  const shell = new THREE.Group(), l = wall(S, S, -S / 2, S / 2, 0), r = wall(S, S, S / 2, S / 2, 0); l.rotation.y = r.rotation.y = Math.PI / 2;
  const bottom = wall(S, S, 0, T / 2, 0); bottom.rotation.x = Math.PI / 2; shell.add(l, r, bottom, wall(S, S, 0, S / 2, -S / 2));
  const hole = (x: number, y: number, r0: number) => new THREE.Path().absarc(x, y, r0, 0, 7, true);
  const f = roundRect(S + T, S, 0.03); f.holes.push(hole(0, 0.12, 0.2), hole(-0.55, 0.5, 0.07), hole(0, -0.5, 0.07));
  const fg = extrude(f, T, 0.006), p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.2 + 0.5, p.getY(i) / 2.2 + 0.5);
  const front = new THREE.Group(); front.add(mesh(fg, [paper, cut], 0, S / 2, 0), cyl(0.19, 0.12, std(0x101011, 0.5), 0, S / 2 + 0.12, 0.05), cyl(0.12, 0.03, metal.dark(), 0, S / 2 + 0.12, 0.115), mesh(new THREE.SphereGeometry(0.1, 32, 16), new THREE.MeshPhysicalMaterial({ color: 0x0b0d14, roughness: 0.04, clearcoat: 1 }), 0, S / 2 + 0.12, 0.07));
  const camBoard = box(0.62, 0.6, 0.05, std(0x173f2c, 0.5), 0, S / 2 + 0.12, -0.08); front.add(camBoard);
  const lid = new THREE.Group(), lidPanel = box(S + T, T, S + T, [cut, cut, paper, paper, cut, cut], 0, 0, 0);
  const lamp = std(0xfff4e4, 0.35, 0, { emissive: 0xff8a3a, emissiveIntensity: 1.6 });
  lid.add(lidPanel, cyl(0.42, 0.1, std(0xe9e4da, 0.4), 0, 0.08, 0, { axis: 'y' }), cyl(0.34, 0.16, lamp, 0, 0.17, 0, { axis: 'y', r2: 0.36 }), cyl(0.2, 0.6, std(0xe9e4da, 0.45), 0, -0.33, 0, { axis: 'y' }), cyl(0.34, 0.1, std(0xe9e4da, 0.45), 0, -0.1, 0, { axis: 'y' }));
  const halo = new THREE.PointLight(0xff8a3a, 0.9, 2.4); halo.position.y = 0.6; lid.add(halo);
  const boards = new THREE.Group(), green = std(0x1c5a3b, 0.45, 0.1), chip = std(0x0c0c0e, 0.5), gold = std(0xd6b26a, 0.3, 1);
  for (const [y, w] of [[0.32, 1.35], [0.58, 1.35]]) {
    boards.add(box(w, 0.045, 0.66, green, 0, y, -0.1), box(0.3, 0.05, 0.3, chip, -0.2, y + 0.045, -0.1), box(0.18, 0.04, 0.18, chip, 0.25, y + 0.04, 0.02));
    for (let i = 0; i < 20; i++) boards.add(box(0.022, 0.05, 0.05, gold, -0.5 + i * 0.052, y + 0.04, -0.37)); for (const x of [-0.4, 0, 0.36]) boards.add(box(0.18, 0.08, 0.12, metal.steel(), x, y + 0.05, 0.22));
  }
  for (const x of [-0.6, 0.6]) for (const z of [-0.36, 0.16]) boards.add(cyl(0.035, 0.6, std(0xe9e4da, 0.5), x, 0.36, z, { axis: 'y', seg: 12 }));
  const ribbon = tube([[0, 0.62, 0.1], [0.1, 0.95, 0.3], [-0.1, 1.1, 0.65], [0, 1.05, 0.9]], 0.05, std(0xc77b3a, 0.4)); ribbon.scale.x = 2.4; boards.add(ribbon);
  root.add(shell, front, lid, boards);
  const tones = [0xff8a3a, 0xffc861, 0xe8573a].map((c) => new THREE.Color(c)), tone = new THREE.Color();
  const explode = (t: number) => { const k = ease(t); front.position.z = S / 2 + k * 1.25; lid.position.y = S + T / 2 + k * 1.15; boards.position.y = k * 0.12; r.position.x = S / 2 + k * 0.75; ribbon.visible = t < 0.05 || t > 0.2; ribbon.scale.z = 1 + k * 1.35; };
  explode(0);
  return {
    root, frame: { y: 1.12, r: 1.75, apartY: 1.6, apartR: 2.75 }, yaw: 0.55, pitch: 0.24, explode,
    tick: (time) => { const c = (time * 0.22) % 3, i = Math.floor(c), k = THREE.MathUtils.smoothstep(c - i, 0.6, 1); tone.copy(tones[i]).lerp(tones[(i + 1) % 3], k); lamp.emissive.copy(tone); halo.color.copy(tone); },
    labels: [{ text: 'Light-up button', at: lid }, { text: 'Camera', at: camBoard }, { text: 'Processor boards', at: boards }],
  };
}

/* ---------- Nethan's own printable models ------------------------------------- */
type Packed = { name: string; pos: string; nor: string; idx: string; scale: number }[];
const bytes = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
/** Reads a file written by scripts/pack-model.mjs: millimeters, y up, standing on 0. */
async function load(name: string) {
  const r = await fetch(asset(`archive/model/${name}.json`)); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return ((await r.json()) as Packed).map((p) => {
    const g = new THREE.BufferGeometry(), pos = new Int16Array(bytes(p.pos)), at = new Float32Array(pos.length); for (let i = 0; i < pos.length; i++) at[i] = pos[i] * p.scale;
    g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(p.nor)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(p.idx)), 1));
    return g;
  });
}
/** Filament: matte or metallic, with the faint lines of the printed layers where they are large enough to see. */
function filament(color: number, roughness: number, metalness = 0) {
  const m = std(color, roughness, metalness);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat l = vH * 1.4; diffuseColor.rgb *= 1. - .16 * smoothstep(.6, 0., abs(fract(l) - .5) * 2.) * (1. - smoothstep(.2, .7, fwidth(l)));');
  };
  return m;
}
/** `width` is the size in the studio, whatever the real size. */
async function print(name: string, width: number, mats: THREE.Material[], view: { yaw: number; pitch: number }): Promise<Model & { parts: THREE.Mesh[] }> {
  const geos = await load(name), root = new THREE.Group(), size = new THREE.Vector3(); 
  const parts = geos.map((g, i) => mesh(g, mats[i]) as THREE.Mesh), box3 = new THREE.Box3(); root.add(...parts); parts.forEach((p) => box3.expandByObject(p)); box3.getSize(size);
  const k = width / Math.max(size.x, size.z); root.scale.setScalar(k);
  return { root, parts, frame: { y: (size.y * k) / 2, r: Math.max(Math.hypot(size.x, size.z) * k * 0.47, size.y * k * 0.62) }, ...view };
}
async function kintsugi(): Promise<Model> {
  const m = await print('kintsugi', 2.9, [filament(0x27331d, 0.62), filament(0xb87543, 0.34, 0.85)], { yaw: 0.3, pitch: 0.34 }), [body, inlay] = m.parts, h = 84.5;
  return { ...m, frame: { ...m.frame, apartY: m.frame.y * 2.15, apartR: m.frame.r * 1.5 }, explode: (t) => { inlay.position.y = ease(t) * h * 1.2; }, labels: [{ text: 'Inlay, copper PLA', at: spot(inlay, 50, h * 0.5) }, { text: 'Body, forest green PLA', at: spot(body, -50, h * 0.5) }] };
}
const spot = (on: THREE.Object3D, x: number, y: number, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); on.add(o); return o; };
const organizer = () => print('organizer', 3.5, [filament(0x4f3a1e, 0.78)], { yaw: 0.55, pitch: 0.5 });
const bust = () => print('bust', 2.6, [filament(0xcfc3b0, 0.66)], { yaw: 0.35, pitch: 0.1 });
const pedalboard = () => print('pedalboard', 3.3, [filament(0x2f2d2b, 0.6)], { yaw: 0.6, pitch: 0.42 });

/* ---------- Joe ----------------------------------------------------------------- */
type Mood = 'calm' | 'giggle' | 'dizzy';
/** Joe's face on the round screen, redrawn from Nethan's photograph: `t` is seconds, `m` seconds into the mood. */
function paintJoe(g: CanvasRenderingContext2D, S: number, t: number, mood: Mood, m: number) {
  const white = '#ffffff', night = '#0b0d20', gaze = Math.sin(t * 0.43) + Math.sin(t * 0.97 + 2), look = mood === 'calm' ? THREE.MathUtils.smoothstep(Math.abs(gaze), 0.7, 1.3) * Math.sign(gaze) : 0;
  const blink = mood === 'calm' ? 1 - 0.93 * Math.max(0, 1 - Math.abs((t % 3.7) - 3.5) / 0.1) : 1, hop = mood === 'giggle' ? Math.abs(Math.sin(m * 15)) * 0.022 : 0, reel = mood === 'dizzy' ? Math.sin(m * 5) : 0;
  const dot = (x: number, y: number, rx: number, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  g.save(); g.scale(S, S); g.fillStyle = night; g.fillRect(0, 0, 1, 1); g.lineCap = g.lineJoin = 'round';
  // The orange and blue waves along the bottom.
  for (const [x0, back, front] of [[0, '#8e3418', '#d9562a'], [0.5, '#2f6fae', '#56b3ec']] as const) for (const [color, y, k, v] of [[back, 0.785, 13, 0.9], [front, 0.815, 10, -1.2]] as const) {
    g.fillStyle = color; g.beginPath(); g.moveTo(x0, 1); for (let i = 0; i <= 20; i++) { const x = x0 + i / 40; g.lineTo(x, y + Math.sin(x * k + t * v + x0 * 4) * 0.011); } g.lineTo(x0 + 0.5, 1); g.fill();
  }
  g.fillStyle = white; for (let i = 0; i < 5; i++) { g.globalAlpha = i ? 0.55 : 1; dot(0.44 + i * 0.03, 0.915, i ? 0.007 : 0.012); } g.globalAlpha = 1;
  g.translate(0.5 + look * 0.012 + reel * 0.03, 0.48 - hop); g.rotate(reel * 0.12);
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * 0.2, -0.015);
    if (mood === 'giggle') { g.strokeStyle = white; g.lineWidth = 0.034; g.beginPath(); g.moveTo(-0.08, 0.04); g.lineTo(0, -0.05); g.lineTo(0.08, 0.04); g.stroke(); }
    else {
      g.scale(1, blink); g.fillStyle = white; dot(0, 0, 0.107, 0.13);
      if (mood === 'dizzy') { g.rotate(s * m * 6); g.strokeStyle = night; g.lineWidth = 0.017; g.beginPath(); for (let a = 0; a < Math.PI * 5; a += 0.2) g.lineTo(Math.cos(a) * a * 0.0053, Math.sin(a) * a * 0.0053); g.stroke(); }
      else { const x = 0.006 + look * 0.03; g.fillStyle = night; dot(x, 0.012, 0.067, 0.076); g.fillStyle = white; dot(x - 0.018, -0.016, 0.021); dot(x + 0.026, 0.036, 0.01); }
    }
    g.restore(); g.fillStyle = '#a45fc0'; dot(s * 0.292, 0.152, 0.052, 0.029);
  }
  g.strokeStyle = g.fillStyle = white; g.lineWidth = 0.021; g.beginPath();
  if (mood === 'giggle') { g.moveTo(-0.085, 0.12); g.quadraticCurveTo(0, 0.135, 0.085, 0.12); g.quadraticCurveTo(0.07, 0.235, 0, 0.235); g.quadraticCurveTo(-0.07, 0.235, -0.085, 0.12); g.fill(); }
  else if (mood === 'dizzy') { for (let i = 0; i <= 24; i++) g.lineTo((i / 24 - 0.5) * 0.2, 0.165 + Math.sin(i * 0.8 + m * 8) * 0.014); g.stroke(); }
  else { g.moveTo(-0.077, 0.135); g.quadraticCurveTo(0, 0.235, 0.077, 0.135); g.stroke(); }
  g.restore();
}
async function joe(): Promise<Model> {
  const orange = filament(0xea5a08, 0.62), white = filament(0xf4f1ea, 0.6), red = filament(0xb3130f, 0.5), brass = metal.brass(), steel = metal.steel();
  // In the order written by scripts/pack-joe.mjs.
  const mats: [string, THREE.Material][] = [['shell', orange], ['face', white], ['cradle', white], ['board', new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.08, clearcoat: 1 })], ['board', std(0x1f4f86, 0.45, 0.1)], ['board', steel], ['board', std(0x1b1d21, 0.5)], ['board', brass], ['board', std(0xd9d0c0, 0.5)], ['legs', white], ['knobs', red], ['cradle', steel], ['screws', steel], ['face', brass]];
  const root = new THREE.Group(), k = 2.7 / 90, groups: Record<string, THREE.Group> = {}; root.scale.setScalar(k);
  (await load('joe')).forEach((g, i) => { const [name, m] = mats[i]; (groups[name] ??= new THREE.Group()).add(mesh(g, m)); });
  root.add(...Object.values(groups));
  // The case leans back 20 degrees, and its parts come out along that line.
  const lean = (20 * Math.PI) / 180, out = new THREE.Vector3(0, Math.sin(lean), Math.cos(lean)), S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.CircleGeometry(19.5, 64), new THREE.MeshBasicMaterial({ map, toneMapped: false })); screen.rotation.x = -lean; screen.position.set(0, 50.68, 20.08).addScaledVector(out, 0.15); groups.board.add(screen);
  let mood: Mood = 'calm', since = 0, now = 2, drawn = -1; const feel = (m: Mood) => { mood = m; since = now; };
  const travel: [string, number][] = [['knobs', 104], ['face', 80], ['board', 34], ['cradle', -2], ['shell', -78], ['legs', -78], ['screws', -118]];
  paintJoe(g, S, 2, 'calm', 0);
  return {
    root, frame: { y: 1.22, r: 1.72, apartY: 1.3, apartR: 3.15 }, yaw: 0.5, pitch: 0.12,
    explode: (t) => { const e = ease(t); for (const [n, d] of travel) groups[n].position.copy(out).multiplyScalar(d * e); groups.legs.position.y -= 26 * e; },
    tick: (time) => {
      now = time; const m = time - since; if (mood !== 'calm' && m > (mood === 'giggle' ? 1.6 : 2.6)) mood = 'calm';
      if (time - drawn < 1 / 30 && time > drawn) return; drawn = time; paintJoe(g, S, time, mood, time - since); map.needsUpdate = true;
    },
    poke: () => feel('giggle'), shake: () => feel('dizzy'),
    labels: [{ text: 'Touchscreen', at: spot(groups.board, -10, 66, 14) }, { text: 'White front', at: spot(groups.face, 34, 74, 16) }, { text: 'Knob', at: spot(groups.knobs, -31.5, 34, 32) }, { text: 'Cradle', at: spot(groups.cradle, -20, 40, 14) }, { text: 'Orange shell', at: spot(groups.shell, -38, 72, -10) }, { text: 'Leg', at: spot(groups.legs, -27, 8, 26) }],
  };
}

export const models: Record<string, () => Model | Promise<Model>> = { robot, pyramid, aiy, kintsugi, organizer, bust, pedalboard, joe };
