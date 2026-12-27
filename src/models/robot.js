import * as THREE from 'three';
import { std, metal, mesh, box, cyl, slab, extrude, roundRect, tube } from './parts.js';
import { canvasTexture } from '../core/stage.js';
import { rng } from '../core/math.js';

/* Nethan's distance-sensing robot, redrawn: Arduino Uno, HC-SR04 ultrasonic
   sensor, HC-06 Bluetooth, two TT gear motors. One unit is about 5 cm.
   The robot drives toward +z. y is up. */

function pcb(w, h, color, seed, marks) {
  return canvasTexture(1024, Math.round((1024 * h) / w), (g, W, H) => {
    const r = rng(seed);
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      let x = r() * W, y = r() * H;
      g.strokeStyle = 'rgba(190,235,255,.13)'; g.lineWidth = 3 + r() * 5;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 3; k++) { const L = 30 + r() * 150, a = (Math.floor(r() * 8) * Math.PI) / 4; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = 'rgba(214,190,140,.8)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
    g.fillStyle = g.strokeStyle = '#eef4f5'; g.textAlign = 'center'; g.textBaseline = 'middle';
    marks(g, W, H);
  });
}
const flat = (o) => { o.rotation.x = -Math.PI / 2; return o; };

function uno() {
  const g = new THREE.Group();
  const map = pcb(1.37, 1.07, '#0d4a63', 3, (c, W, H) => {
    c.font = '700 64px "Archivo Variable"'; c.fillText('UNO', W * 0.5, H * 0.36);
    c.font = '600 22px "Archivo Variable"';
    ['13', '12', '~11', '~10', '~9', '8', '7', '~6', '~5', '4', '~3', '2', 'TX', 'RX'].forEach((t, i) => c.fillText(t, W * 0.36 + i * 45, H * 0.11));
    ['5V', 'GND', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((t, i) => c.fillText(t, W * 0.46 + i * 54, H * 0.895));
  });
  const edge = std(0x0a3345, 0.6);
  g.add(mesh(new THREE.BoxGeometry(1.37, 0.035, 1.07), [edge, edge, std(0xffffff, 0.42, 0.15, { map }), edge, edge, edge]));
  const blk = std(0x0c0c0e, 0.55), gold = std(0xd6b26a, 0.3, 1);
  const header = (x, z, n) => {
    const w = n * 0.0508; g.add(box(w, 0.17, 0.05, blk, x + w / 2, 0.1, z));
    for (let i = 0; i < n; i++) g.add(box(0.022, 0.004, 0.022, gold, x + (i + 0.5) * 0.0508, 0.187, z));
  };
  header(-0.24, -0.47, 10); header(0.3, -0.47, 8); header(-0.03, 0.47, 6); header(0.33, 0.47, 6);
  g.add(box(0.33, 0.22, 0.24, metal.chrome(), -0.63, 0.13, -0.2)); // USB
  g.add(box(0.28, 0.22, 0.18, blk, -0.62, 0.13, 0.34), cyl(0.05, 0.02, metal.steel(), -0.77, 0.13, 0.34, { axis: 'x' }));
  g.add(box(0.7, 0.08, 0.15, blk, 0.26, 0.08, 0.24)); // ATmega328P
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) g.add(box(0.018, 0.06, 0.014, metal.steel(), -0.06 + i * 0.049, 0.05, 0.24 + s * 0.085));
  for (const x of [-0.33, -0.2]) g.add(cyl(0.062, 0.1, metal.chrome(), x, 0.07, 0.36, { axis: 'y' }));
  g.add(box(0.12, 0.03, 0.12, blk, -0.3, 0.035, -0.02), box(0.11, 0.04, 0.05, metal.steel(), -0.02, 0.04, -0.12), box(0.11, 0.07, 0.11, metal.steel(), -0.42, 0.05, -0.46), cyl(0.03, 0.03, std(0xb03a2e, 0.5), -0.42, 0.095, -0.46, { axis: 'y' }));
  const led = box(0.04, 0.02, 0.024, std(0xffffff, 0.4, 0, { emissive: 0xff5a2a, emissiveIntensity: 0 }), 0.56, 0.03, -0.12);
  g.add(led);
  g.userData.led = led.material;
  return g;
}

function sonar() {
  const g = new THREE.Group();
  const map = pcb(0.9, 0.4, '#123a63', 8, (c, W, H) => {
    c.font = '700 44px "Archivo Variable"'; c.fillText('HC-SR04', W / 2, H * 0.12);
    c.font = '600 30px "Archivo Variable"'; ['VCC', 'TRIG', 'ECHO', 'GND'].forEach((t, i) => c.fillText(t, W * 0.36 + i * 96, H * 0.84));
  });
  const e = std(0x0c2743, 0.6);
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.4, 0.03), [e, e, e, e, std(0xffffff, 0.45, 0.1, { map }), e]));
  for (const x of [-0.26, 0.26]) {
    g.add(cyl(0.165, 0.24, metal.steel(), x, 0.0, 0.13), cyl(0.145, 0.01, std(0x101113, 0.95), x, 0, 0.251));
    for (const r of [0.13, 0.095, 0.06]) { const t = mesh(new THREE.TorusGeometry(r, 0.0055, 8, 40), metal.steel(), x, 0, 0.256); g.add(t); }
  }
  g.add(cyl(0.045, 0.09, metal.chrome(), 0, 0.09, 0.05));
  for (let i = 0; i < 4; i++) g.add(box(0.02, 0.18, 0.02, std(0xd6b26a, 0.3, 1), -0.076 + i * 0.05, -0.25, 0));
  return g;
}

function bluetooth() {
  const g = new THREE.Group();
  const map = pcb(0.75, 0.32, '#14524a', 14, (c, W, H) => { c.font = '700 70px "Archivo Variable"'; c.fillText('HC-06', W * 0.72, H * 0.5); });
  const e = std(0x0c332e, 0.6);
  g.add(mesh(new THREE.BoxGeometry(0.75, 0.025, 0.32), [e, e, std(0xffffff, 0.45, 0.1, { map }), e, e, e]));
  g.add(box(0.26, 0.05, 0.22, metal.steel(), -0.06, 0.035, 0));
  const pts = [];
  for (let i = 0; i < 7; i++) pts.push([-0.34 + (i % 2) * 0.09, 0.018, -0.12 + i * 0.038]);
  g.add(tube(pts, 0.008, std(0xd6b26a, 0.3, 1)));
  return g;
}

function motor(side) {
  const g = new THREE.Group();
  const y = std(0xd9a514, 0.42), smoke = std(0xeae6da, 0.4);
  const b = mesh(extrude(roundRect(0.72, 0.44, 0.07), 0.36, 0.02), y, 0, 0, -0.18);
  g.add(b, cyl(0.2, 0.44, metal.steel(), 0.58, 0, 0, { axis: 'x' }), cyl(0.205, 0.08, std(0x17181a, 0.5), 0.82, 0, 0, { axis: 'x' }), box(0.1, 0.36, 0.3, smoke, 0.38, 0, 0));
  g.add(cyl(0.054, 0.16, smoke, -0.14, 0, side * 0.25));
  for (const [x, yy] of [[-0.29, 0.15], [-0.29, -0.15], [0.29, 0.15], [0.29, -0.15]]) g.add(cyl(0.028, 0.37, metal.dark(), x, yy, 0, { seg: 12 }));
  const h = new THREE.Group();
  // Local x of the motor lies along the robot's length.
  g.rotation.y = Math.PI / 2;
  h.add(g);
  return h;
}

function wheel() {
  const g = new THREE.Group();
  const tyre = new THREE.LatheGeometry([[0.5, -0.13], [0.62, -0.13], [0.655, -0.09], [0.66, 0], [0.655, 0.09], [0.62, 0.13], [0.5, 0.13]].map(([a, b]) => new THREE.Vector2(a, b)), 72);
  g.add(mesh(tyre, std(0x15161a, 0.92)));
  const s = new THREE.Shape(); s.absarc(0, 0, 0.53, 0, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, h = new THREE.Path();
    h.absarc(0, 0, 0.44, a + 0.12, a + 0.93, false); h.absarc(0, 0, 0.16, a + 0.72, a + 0.33, true); h.closePath(); s.holes.push(h);
  }
  const rim = mesh(extrude(s, 0.16, 0.015), std(0xd9a514, 0.42), 0, 0, 0);
  rim.geometry.translate(0, 0, -0.08); rim.rotation.x = Math.PI / 2;
  g.add(rim, cyl(0.09, 0.22, std(0xeae6da, 0.4), 0, 0, 0, { axis: 'y' }));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, t = box(0.05, 0.26, 0.035, std(0x15161a, 0.92), Math.cos(a) * 0.655, 0, Math.sin(a) * 0.655); t.rotation.y = -a; g.add(t); }
  const h = new THREE.Group(); g.rotation.z = Math.PI / 2; h.add(g);
  return h;
}

/** Corrugated cardboard: [face, cut edge]. For flat shapes extruded without a bevel. */
export function cardboard(depth = 0.07) {
  const face = canvasTexture(512, 512, (g, w, h) => {
    const r = rng(6); g.fillStyle = '#b58a5c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? 'rgba(84,54,26,.10)' : 'rgba(255,226,182,.07)'; g.fillRect(0, y, w, 8); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(70,42,20,.16)' : 'rgba(255,232,200,.13)'; g.fillRect(r() * w, r() * h, 1 + r() * 7, 1); }
  });
  const edge = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#4e351d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d3a874'; g.lineWidth = 9;
    g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 8) * h * 0.32); g.stroke();
    g.fillStyle = '#c99d69'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9);
  });
  face.wrapS = face.wrapT = edge.wrapS = edge.wrapT = THREE.RepeatWrapping; face.repeat.set(0.55, 0.55); edge.repeat.set(2.4, 1 / depth);
  return [std(0xffffff, 0.93, 0, { map: face }), std(0xffffff, 0.95, 0, { map: edge })];
}

export function makeRobot() {
  const g = new THREE.Group();
  // The body is a shallow box cut from corrugated cardboard and held with masking tape.
  const card = cardboard(), tape = std(0xe3d6b4, 0.8), sheet = (shape) => mesh(extrude(shape, 0.07, 0), card);
  const parts = [];
  const add = (name, obj, home, away, delay = 0) => {
    const h = new THREE.Group(); h.add(obj); h.userData = { name, home: new THREE.Vector3(...home), away: new THREE.Vector3(...away), delay };
    h.position.copy(h.userData.home); g.add(h); parts.push(h); return h;
  };
  add('Cardboard base', flat(sheet(roundRect(1.8, 2.7, 0.02))), [0, 0.62, 0], [0, -0.35, 0], 0);
  const caster = new THREE.Group();
  caster.add(cyl(0.2, 0.1, metal.dark(), 0, 0.18, 0, { axis: 'y' }), mesh(new THREE.SphereGeometry(0.17, 32, 20), metal.chrome(), 0, 0.02, 0));
  add('Caster', caster, [0, 0.17, -1.0], [0, -1.7, -1.5], 0.05);
  add('Gear motor', motor(-1), [-0.66, 0.44, 0.35], [-1.9, -0.75, 0.35], 0.1);
  add('Gear motor', motor(1), [0.66, 0.44, 0.35], [1.9, -0.75, 0.35], 0.1);
  const wl = add('Wheel', wheel(), [-1.13, 0.66, 0.49], [-3.3, -0.55, 0.49], 0.22), wr = add('Wheel', wheel(), [1.13, 0.66, 0.49], [3.3, -0.55, 0.49], 0.22);
  const bat = new THREE.Group();
  bat.add(slab(1.22, 1.16, 0.3, 0.06, std(0x141518, 0.6), 0, 0, 0, 0.02));
  for (let i = 0; i < 4; i++) bat.add(cyl(0.14, 1.0, i % 2 ? metal.dark() : std(0xb8742f, 0.35, 0.8), -0.44 + i * 0.293, 0, 0.27, { axis: 'y' }), cyl(0.05, 0.04, metal.chrome(), -0.44 + i * 0.293, i % 2 ? 0.52 : -0.52, 0.27, { axis: 'y' }));
  add('Battery pack', flat(bat), [0, 0.7, -0.45], [0, 0.55, -2.3], 0.3);
  // Four walls, one with a torn corner, then the lid that carries the board.
  const wall = (w, torn) => { const s = new THREE.Shape(), h = 0.55; s.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h); if (torn) s.lineTo(w * 0.32, h).lineTo(w * 0.28, h - 0.1).lineTo(w * 0.19, h - 0.06).lineTo(w * 0.15, h); s.lineTo(-w / 2, h).closePath(); return sheet(s); };
  const side = (x) => { const o = wall(2.7, x > 0); o.rotation.y = Math.PI / 2; o.position.x = -0.035; const h = new THREE.Group(); h.add(o); for (const z of [-0.8, 0.75]) h.add(box(0.012, 0.34, 0.2, tape, Math.sign(x) * 0.042, 0.4, z)); return h; };
  add('', side(-0.865), [-0.865, 0.69, 0], [-2.0, 0.75, 0], 0.38); add('', side(0.865), [0.865, 0.69, 0], [2.0, 0.75, 0], 0.38);
  const end = (z) => { const o = wall(1.66, z < 0); o.position.z = -0.035; const h = new THREE.Group(); h.add(o); return h; };
  add('', end(1.31), [0, 0.69, 1.31], [0, 0.75, 2.2], 0.42); add('', end(-1.31), [0, 0.69, -1.31], [0, 0.75, -3.1], 0.42);
  const lid = new THREE.Group(); lid.add(flat(sheet(roundRect(1.86, 2.76, 0.02))));
  for (const [x, z, a] of [[-0.78, 1.0, 0.2], [0.8, -0.7, -0.12], [-0.7, -1.12, 0.5]]) { const t = box(0.34, 0.012, 0.17, tape, x, 0.077, z); t.rotation.y = a; lid.add(t); }
  add('Cardboard body', lid, [0, 1.24, 0], [0, 1.65, 0], 0.46);
  const board = uno();
  board.rotation.y = Math.PI / 2;
  add('Arduino Uno', board, [0, 1.4, -0.35], [0, 3.35, -0.35], 0.6);
  add('Bluetooth, HC-06', bluetooth(), [0, 1.37, 0.68], [-1.9, 2.9, 1.0], 0.68);
  const eye = sonar();
  add('Ultrasonic sensor, HC-SR04', eye, [0, 1.62, 1.28], [0, 2.2, 3.2], 0.76);

  // Wiring from the build's own diagram: Echo to 9, Trig to 8, plus power.
  const wires = new THREE.Group();
  const run = (color, pts) => {
    const w = tube(pts, 0.017, std(color, 0.5), 60); w.userData.n = w.geometry.index.count; wires.add(w);
  };
  run(0xc8452f, [[-0.07, 1.4, 1.27], [-0.3, 1.5, 1.05], [-0.72, 1.75, 0.5], [-0.72, 1.8, -0.1], [-0.47, 1.6, -0.32]]);
  run(0x3f9a5f, [[-0.02, 1.4, 1.27], [0.2, 1.55, 1.0], [0.66, 1.95, 0.4], [0.47, 1.6, -0.25]]);
  run(0xe0a43a, [[0.03, 1.4, 1.27], [0.34, 1.55, 1.0], [0.76, 1.88, 0.35], [0.47, 1.6, -0.2]]);
  run(0x1a1b1e, [[0.08, 1.4, 1.27], [-0.2, 1.62, 0.95], [-0.62, 1.66, 0.4], [-0.47, 1.6, -0.25]]);
  run(0x7a5fc0, [[0.3, 1.4, 0.68], [0.62, 1.62, 0.6], [0.66, 1.7, 0.1], [0.47, 1.6, 0.25]]);
  run(0xe8e4d8, [[0.3, 1.4, 0.74], [0.72, 1.7, 0.6], [0.75, 1.76, 0.2], [0.47, 1.6, 0.3]]);
  g.add(wires);

  const v = new THREE.Vector3();
  const ease = (x) => 1 - (1 - x) ** 3;
  g.userData = {
    parts, wires, led: board.userData.led, eye,
    /** 0 is fully apart, 1 is fully built. Parts arrive in the order you would fit them. */
    assemble(t) {
      for (const p of parts) {
        const { home, away, delay } = p.userData;
        const k = ease(Math.min(1, Math.max(0, (t * 1.0 - delay * 0.82) / 0.34)));
        p.position.copy(v.lerpVectors(away, home, k));
      }
      const w = Math.min(1, Math.max(0, (t - 0.9) / 0.1));
      wires.visible = w > 0.01;
      for (const m of wires.children) m.geometry.setDrawRange(0, Math.floor((m.userData.n * w) / 3) * 3);
    },
    roll(a, b = a) { wl.children[0].rotation.x = a; wr.children[0].rotation.x = b; },
  };
  return g;
}

/** Ultrasonic pulses leaving the sensor. */
export { uno as makeUno };
export function makePing() {
  const g = new THREE.Group();
  const rings = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 64, Math.PI * 0.62), new THREE.MeshBasicMaterial({ color: 0xffa36b, transparent: true, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, Math.PI * 1.19);
    g.add(m);
    return m;
  });
  g.userData.set = (t, on) => rings.forEach((r, i) => {
    const k = (t + i / 4) % 1; r.scale.setScalar(0.3 + k * 2.6); r.material.opacity = on * (1 - k) * 0.9; r.visible = r.material.opacity > 0.01;
  });
  return g;
}
