import * as THREE from 'three';
import { makeRobot, makeUno } from '../models/robot.js';
import { gear } from '../models/gears.js';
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
  finishes?: { name: string; swatch: string; use: () => void }[];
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
      { text: 'Bluetooth module', at: part('Bluetooth, HC-06') }, { text: 'Battery pack', at: part('Battery pack') }, { text: 'Gear motor', at: part('Gear motor') },
    ],
  };
}

/* ---------- the gears --------------------------------------------------------- */
function gears(): Model {
  const root = new THREE.Group(), train = new THREE.Group(), m = 0.1, depth = 0.3;
  const face = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.62 });
  const lines = { value: 0 };
  // Layer lines for the printed finishes, running around each gear like a real toolpath.
  face.onBeforeCompile = (s) => {
    s.uniforms.uLines = lines;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uLines;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = 1. - smoothstep(.1, .5, abs(normalize(cross(dFdx(vP), dFdy(vP))).z)); float at = mix(length(vP.xy) * 24., vP.z * 34., side);
        diffuseColor.rgb *= 1. - uLines * .3 * smoothstep(.55, 0., abs(fract(at) - .5) * 2.) * (1. - smoothstep(.15, .6, fwidth(at)));`);
  };
  const plywood = wood('#c99a62', '#6b4322'), grain = wood('#9a6b42', '#3c2413', 9);
  for (const t of [plywood, grain]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.28, 0.28); }
  const use = (o: { color: number; map?: THREE.Texture; rough: number; metal?: number; coat?: number; lines?: number }) => () => {
    face.color.set(o.color); face.map = o.map ?? null; face.roughness = o.rough; face.metalness = o.metal ?? 0; face.clearcoat = o.coat ?? 0; lines.value = o.lines ?? 0; face.needsUpdate = true;
  };
  const set = [
    { n: 40, at: [0, 0], opt: { style: 'swirl', holes: 9, bore: 0.09 }, a: 0 },
    { n: 24, ang: 2.72, from: 0, opt: { style: 'petals', holes: 9, bore: 0.13 }, a: 0, at: [0, 0] },
    { n: 14, ang: 1.05, from: 0, opt: { style: 'spokes', holes: 5, bore: 0.2 }, a: 0, at: [0, 0] },
    { n: 24, ang: 0.05, from: 0, opt: { style: 'swirl', holes: 7, bore: 0.13 }, a: 0, at: [0, 0] },
    { n: 12, ang: 1.95, from: 1, opt: { style: 'spokes', holes: 4, bore: 0.2 }, a: 0, at: [0, 0] },
  ] as { n: number; at: number[]; ang?: number; from?: number; opt: object; a: number; o?: THREE.Mesh }[];
  for (const q of set) {
    q.o = gear(q.n, m, depth, face, { bevel: 0.014, ...q.opt }) as THREE.Mesh;
    if (q.ang !== undefined) { const f = set[q.from!], d = ((f.n + q.n) * m) / 2; q.at = [f.at[0] + Math.cos(q.ang) * d, f.at[1] + Math.sin(q.ang) * d]; }
    const r = (q.n * m) / 2; q.o.position.set(q.at[0], q.at[1], 0);
    train.add(q.o, cyl(Math.min(0.17, r * 0.19), 0.6, metal.brass(), q.at[0], q.at[1], 0.05), cyl(Math.min(0.26, r * 0.3), 0.05, metal.brass(), q.at[0], q.at[1], 0.355));
  }
  let a = 0;
  const turn = () => { for (const q of set) { if (q.ang === undefined) q.a = a; else { const f = set[q.from!]; q.a = q.ang + Math.PI - ((f.a - q.ang) * f.n) / q.n - Math.PI / q.n; } q.o!.rotation.z = q.a; } };
  turn();
  // A dark steel plate on a foot carries the pins.
  const plate = slab(8.7, 6.1, 0.12, 0.2, metal.black(), -0.28, 0.82, -0.3, 0.02), foot = slab(6.2, 1.9, 0.2, 0.12, metal.black(), 0, 0, 0, 0.03);
  foot.rotation.x = -Math.PI / 2; foot.position.set(0, 0, 0.1);
  train.position.set(0, 2.32, 0); train.add(plate); root.add(train, foot); root.scale.setScalar(0.62);
  const first = use({ color: 0xffffff, map: plywood, rough: 0.6 }); first();
  return {
    root, frame: { y: 1.75, r: 2.5, apartR: 2.95 }, yaw: -0.42, pitch: 0.1,
    explode: (t) => { set.forEach((q, i) => { q.o!.position.z = ease(t) * (0.9 + (i % 3) * 0.75); }); },
    tick: (_, dt) => { a += dt * 0.16; turn(); },
    finishes: [
      { name: 'As built', swatch: '#c99a62', use: first },
      { name: 'Matte PLA', swatch: '#b5532c', use: use({ color: 0xb04a22, rough: 0.82, lines: 1 }) },
      { name: 'Bronze filament', swatch: '#8d6a3c', use: use({ color: 0xa87440, rough: 0.4, metal: 0.92, lines: 0.6 }) },
      { name: 'Wood filament', swatch: '#6e4a2e', use: use({ color: 0xffffff, map: grain, rough: 0.78, lines: 1 }) },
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

/* ---------- the gear motor ---------------------------------------------------- */
function motor(): Model {
  const root = new THREE.Group(), g = new THREE.Group(), yellow = std(0xe0a51a, 0.46), white = std(0xeee8dc, 0.42), clear = new THREE.MeshPhysicalMaterial({ color: 0xf4ead4, roughness: 0.18, transparent: true, opacity: 0.42 });
  const half = (z: number) => { const s = roundRect(2.5, 1.5, 0.26); for (const [x, y] of [[-1, 0.5], [-1, -0.5], [1, 0.5], [1, -0.5]]) s.holes.push(new THREE.Path().absarc(x, y, 0.09, 0, 7, true)); const h = new THREE.Group(); h.add(mesh(extrude(s, 0.6, 0.05, 4), yellow, 0, 0, -0.3)); h.userData.z = z; return h; };
  const back = half(-0.31), front = half(0.31);
  front.add(cyl(0.2, 0.12, yellow, 0.25, 0.05, 0.33), cyl(0.12, 0.1, white, 0.25, 0.05, 0.4));
  const shaft = new THREE.Group(); shaft.add(cyl(0.17, 3.0, white, -0.45, 0, 0), box(0.24, 0.36, 0.5, white, -0.45, 0, 1.36));
  const inner = new THREE.Group(), m = 0.052; // the reduction train between the halves
  inner.add(gear(24, m, 0.18, white, { style: 'spokes', holes: 5, bore: 0.2 }), gear(16, m, 0.18, std(0xd8cbb2, 0.45), { style: 'spokes', holes: 4, bore: 0.25 }), gear(9, m, 0.3, metal.brass(), { style: 'none', bore: 0.3 }));
  inner.children[0].position.set(-0.45, 0, -0.09); inner.children[1].position.set(-0.45 + 20 * m, 0, -0.09); inner.children[2].position.set(-0.45 + 32.6 * m, 0, -0.15);
  const can = new THREE.Group(); can.add(cyl(0.66, 1.15, metal.steel(), 1.95, 0, 0, { axis: 'x' }), cyl(0.67, 0.34, std(0x141414, 0.45), 2.66, 0, 0, { axis: 'x' }), cyl(0.2, 0.12, metal.chrome(), 2.88, 0, 0, { axis: 'x' }), cyl(0.08, 0.7, metal.chrome(), 1.1, 0, 0, { axis: 'x' }));
  for (const y of [0.4, -0.4]) can.add(box(0.05, 0.2, 0.05, std(0xc8713a, 0.3, 1), 2.86, y, 0.12));
  const strap = mesh(extrude((() => { const s = roundRect(1.5, 1.5, 0.3); s.holes.push(roundRect(1.36, 1.36, 0.24) as unknown as THREE.Path); return s; })(), 0.5, 0.01), clear, 1.55, 0, 0); strap.rotation.y = Math.PI / 2; strap.position.x = 1.4;
  g.add(back, front, shaft, inner, can, strap); g.position.set(-0.55, 0.78, 0); root.add(g);
  const explode = (t: number) => { const k = ease(t); back.position.z = -0.31 - k * 1.15; front.position.z = 0.31 + k * 1.35; can.position.x = k * 0.95; strap.position.x = 1.4 + k * 0.3; inner.visible = t > 0.02; g.position.y = 0.78 + k * 0.45; };
  explode(0);
  let a = 0;
  return {
    root, frame: { y: 0.8, r: 2.2, apartY: 1.1, apartR: 3.0 }, yaw: 0.55, pitch: 0.24, explode,
    tick: (_, dt) => { a += dt * 0.9; shaft.rotation.z = 0; shaft.children.forEach((c) => { c.rotation.z = a; }); inner.children[0].rotation.z = a; inner.children[1].rotation.z = -a * 1.5 + Math.PI / 16; inner.children[2].rotation.z = a * 2.67; },
    labels: [{ text: 'Motor', at: can }, { text: 'Reduction gears', at: inner.children[0] }, { text: 'Output shaft', at: shaft }],
  };
}

export const models: Record<string, () => Model> = { robot, gears, pyramid, aiy, motor };
