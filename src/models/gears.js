import * as THREE from 'three';
import { std, metal, mesh, cyl, box, extrude, slab } from './parts.js';
import { canvasTexture } from '../core/stage.js';
import { rng } from '../core/math.js';

/** Tooth outline. Pitch radius = teeth * m / 2, so any two gears of the same m mesh. */
function outline(teeth, m, target, { inner = false, phase = 0 } = {}) {
  const rp = (teeth * m) / 2, ra = rp + m * (inner ? 1.15 : 0.95), rd = rp - m * (inner ? 0.95 : 1.15), w = (Math.PI * 2) / teeth;
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < teeth; i++) {
    const c = i * w + phase;
    const pts = [[-0.34, rd], [-0.25, rp], [-0.12, ra], [0.12, ra], [0.25, rp], [0.34, rd]];
    pts.forEach(([f, r], k) => { const [x, y] = at(c + f * w, r); i || k ? target.lineTo(x, y) : target.moveTo(x, y); });
  }
  target.closePath();
  return target;
}

export function gear(teeth, m, depth, mat, { style = 'spokes', bore = 0.12, holes = 6, bevel = 0.012, phase = 0 } = {}) {
  const s = outline(teeth, m, new THREE.Shape(), { phase });
  const r = (teeth * m) / 2;
  s.holes.push(new THREE.Path().absarc(0, 0, r * bore, 0, Math.PI * 2, true));
  const w = (Math.PI * 2) / holes;
  if (style === 'spokes') for (let i = 0; i < holes; i++) {
    const h = new THREE.Path(), a = i * w + 0.1, b = a + w - 0.24, r0 = r * 0.3, r1 = r * 0.78;
    h.absarc(0, 0, r1, a, b, false); h.absarc(0, 0, r0, b - 0.08, a + 0.12, true); h.closePath();
    s.holes.push(h);
  }
  if (style === 'petals') for (let i = 0; i < holes; i++) {
    const h = new THREE.Path(), a = i * w;
    const P = (rr, da) => [Math.cos(a + da) * r * rr, Math.sin(a + da) * r * rr];
    h.moveTo(...P(0.26, 0)); h.bezierCurveTo(...P(0.45, 0.42 * w), ...P(0.68, 0.4 * w), ...P(0.82, 0)); h.bezierCurveTo(...P(0.68, -0.4 * w), ...P(0.45, -0.42 * w), ...P(0.26, 0));
    s.holes.push(h);
  }
  if (style === 'swirl') for (let i = 0; i < holes; i++) {
    const h = new THREE.Path(), pt = (t, off) => { const a = i * w + t * 1.35 + off, rr = r * (0.24 + 0.58 * t); return [Math.cos(a) * rr, Math.sin(a) * rr]; };
    for (let k = 0; k <= 14; k++) h[k ? 'lineTo' : 'moveTo'](...pt(k / 14, 0));
    for (let k = 14; k >= 0; k--) h.lineTo(...pt(k / 14, w * 0.62));
    h.closePath(); s.holes.push(h);
  }
  const o = mesh(extrude(s, depth, bevel, 2, 16), mat);
  o.userData.r = r;
  return o;
}

/** A round circuit board. */
export function boardTexture(seed = 5, hue = '#10221f', copper = '#c98f55') {
  return canvasTexture(1024, 1024, (g, w) => {
    const r = rng(seed);
    g.fillStyle = hue; g.fillRect(0, 0, w, w);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const c = w / 2;
    for (let i = 0; i < 90; i++) {
      const a = Math.round((r() * 48)) / 48 * Math.PI * 2, r0 = 150 + r() * 210, r1 = r0 + 40 + r() * 110, b = a + (r() - 0.5) * 0.35;
      g.strokeStyle = copper; g.globalAlpha = 0.35 + r() * 0.5; g.lineWidth = 2 + r() * 3.5;
      g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a) * (r0 + 24), c + Math.sin(a) * (r0 + 24));
      g.lineTo(c + Math.cos(b) * r1, c + Math.sin(b) * r1); g.stroke();
      g.globalAlpha = 1; g.fillStyle = '#e4c18e';
      g.beginPath(); g.arc(c + Math.cos(b) * r1, c + Math.sin(b) * r1, 7, 0, 7); g.fill();
      g.fillStyle = '#0a0f0e'; g.beginPath(); g.arc(c + Math.cos(b) * r1, c + Math.sin(b) * r1, 3, 0, 7); g.fill();
    }
    for (const rr of [148, 372, 492]) { g.strokeStyle = copper; g.globalAlpha = 0.7; g.lineWidth = 3; g.beginPath(); g.arc(c, c, rr, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  });
}

/**
 * The engineering emblem: a planetary gear train on a round circuit board.
 * 18 + 2 x 15 = 48 teeth, so the train genuinely meshes. Outer radius 1.
 */
export function makeMovement() {
  const g = new THREE.Group(), m = 1.62 / 48;
  const steel = metal.steel(), dark = metal.dark(), brass = metal.brass();
  const layer = (z, ...o) => { const p = new THREE.Group(); if (o.length) p.add(...o); p.userData.z = z; g.add(p); return p; };

  const board = layer(-1.5, mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.04, 96).rotateX(Math.PI / 2), [std(0x0c1614, 0.6), std(0xffffff, 0.42, 0.25, { map: boardTexture() }), std(0x0c1614, 0.6)], 0, 0, -0.14));
  const r = rng(9), chip = std(0x0b0c0e, 0.45, 0.1);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.1, rr = 0.88;
    if (i % 5 === 0) board.add(slab(0.13, 0.13, 0.04, 0.01, chip, Math.cos(a) * rr, Math.sin(a) * rr, -0.12, 0.004));
    else if (i % 5 === 2) board.add(cyl(0.035, 0.09, metal.chrome(), Math.cos(a) * rr, Math.sin(a) * rr, -0.08, { seg: 20 }));
    else { const b = box(0.05, 0.026, 0.024, i % 2 ? std(0xb99a6c, 0.6) : std(0x1a1a1c, 0.5), Math.cos(a) * rr, Math.sin(a) * rr, -0.11); b.rotation.z = a; board.add(b); }
  }
  const s = new THREE.Shape();
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, rr = i % 2 ? 0.985 : 1; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.holes.push(outline(48, m, new THREE.Path(), { inner: true, phase: Math.PI / 48 }));
  const ring = layer(0.1, mesh(extrude(s, 0.16, 0.012, 2, 8), dark, 0, 0, -0.08));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; ring.add(cyl(0.024, 0.02, steel, Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.085, { seg: 6 })); }
  const planets = layer(0.95), rc = ((18 + 15) * m) / 2;
  const P = [0, 1, 2].map((i) => {
    const o = gear(15, m, 0.13, steel, { style: 'petals', holes: 5, bore: 0.2 });
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    o.userData.a = a;
    planets.add(o);
    return o;
  });
  const sun = layer(1.7, gear(18, m, 0.17, brass, { style: 'swirl', holes: 6, bore: 0.18 }), cyl(0.045, 0.3, metal.chrome(), 0, 0, 0.05));
  const carrier = layer(2.5, cyl(0.16, 0.05, dark, 0, 0, 0.125, { seg: 48 }));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * rc, y = Math.sin(a) * rc;
    const arm = slab(rc, 0.085, 0.04, 0.02, dark, x / 2, y / 2, 0.1, 0.008); arm.rotation.z = a;
    carrier.add(arm, cyl(0.085, 0.05, dark, x, y, 0.125), cyl(0.05, 0.03, brass, x, y, 0.16, { seg: 24 }));
  }

  const layers = [board, ring, planets, sun, carrier];
  g.userData = {
    layers, ring, board,
    explode(t) { for (const l of layers) l.position.z = l.userData.z * t; },
    /** Ring fixed, sun driven: carrier turns at s/(s+r), planets at their true ratio. */
    turn(a) {
      const c = (a * 18) / 66;
      sun.children[0].rotation.z = a;
      carrier.rotation.z = c;
      for (const p of P) {
        const q = p.userData.a + c;
        p.position.set(Math.cos(q) * rc, Math.sin(q) * rc, -0.065);
        p.rotation.z = c - ((a - c) * 18) / 15 + p.userData.a + p.userData.a * (18 / 15) + Math.PI / 15 + Math.PI;
      }
      sun.children[0].position.z = -0.08;
    },
  };
  g.userData.turn(0);
  return g;
}
