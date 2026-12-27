import * as THREE from 'three';
import { std, metal, mesh, box, cyl, slab, tube, extrude, roundRect } from './parts.js';
import { canvasTexture, texture } from '../core/stage.js';

/** Dynamic vocal microphone on a boom stand. The grille is at the origin, facing +z. */
export function makeMic() {
  const g = new THREE.Group();
  const mesh1 = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#c9ccd0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#26282b';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.beginPath(); c.arc(x * 16 + (y % 2) * 8 + 4, y * 16 + 8, 5.2, 0, 7); c.fill(); }
  });
  mesh1.wrapS = mesh1.wrapT = THREE.RepeatWrapping; mesh1.repeat.set(4, 2);
  const grille = std(0xffffff, 0.32, 0.85, { map: mesh1 });
  const head = new THREE.Group();
  const ball = new THREE.LatheGeometry([[0, 0.3], [0.13, 0.285], [0.235, 0.2], [0.265, 0.07], [0.262, 0.0]].map(([r, z]) => new THREE.Vector2(r, z)), 56); ball.rotateX(Math.PI / 2);
  const low = new THREE.LatheGeometry([[0.262, -0.055], [0.245, -0.16], [0.2, -0.25]].map(([r, z]) => new THREE.Vector2(r, z)), 56); low.rotateX(Math.PI / 2);
  grille.side = THREE.DoubleSide;
  head.add(mesh(ball, grille), mesh(low, grille), cyl(0.275, 0.055, metal.chrome(), 0, 0, -0.028, { seg: 56 }));
  const body = new THREE.LatheGeometry([[0.2, -0.25], [0.205, -0.3], [0.19, -0.36], [0.125, -1.55], [0.11, -1.6], [0, -1.6]].map(([r, z]) => new THREE.Vector2(r, z)), 56); body.rotateX(Math.PI / 2);
  head.add(mesh(body, std(0x34363b, 0.55, 0.5, { side: THREE.DoubleSide })), cyl(0.18, 0.34, std(0x101113, 0.6), 0, 0, -1.05));
  g.add(head);
  const blk = std(0x1b1c1f, 0.4, 0.7);
  g.add(tube([[0, -0.1, -1.05], [0, -0.28, -1.1], [0, -0.34, -1.4], [0, -0.9, -3.6]], 0.05, blk), cyl(0.05, 6, blk, 0, -3.6, -3.0, { axis: 'y' }));
  g.add(tube([[0, 0, -1.6], [0, -0.1, -1.9], [0.1, -0.7, -2.4], [-0.05, -1.4, -3.0], [0.1, -3.4, -3.1], [0.3, -6.4, -3]], 0.035, std(0x0c0c0e, 0.7)));
  return g;
}

const foot = (x, y, z) => { const p = cyl(0.13, 0.09, metal.chrome(), x, y, z, { axis: 'y' }); return p; };
const knob = (x, y, z, r = 0.075) => { const o = new THREE.Group(); o.add(cyl(r, 0.12, std(0x17181a, 0.5), x, y, z, { axis: 'y', seg: 24 }), box(0.012, 0.01, r, std(0xffffff, 0.5), x, y + 0.062, z - r / 2)); return o; };
const lamp = (x, y, z, c, on = 1) => mesh(new THREE.SphereGeometry(0.03, 14, 10), std(c, 0.3, 0, { emissive: c, emissiveIntensity: 3 * on }), x, y, z);

/** A pedalboard with a floor looper, a wah and three small pedals. y is up. */
export function makePedals() {
  const g = new THREE.Group();
  for (const z of [-0.95, -0.35, 0.3, 0.95]) g.add(box(6.6, 0.14, 0.36, std(0x232428, 0.55, 0.6), 0, 0.12, z));
  for (const x of [-3.25, 3.25]) g.add(box(0.12, 0.26, 2.3, std(0x232428, 0.55, 0.6), x, 0.1, 0));
  // Looper: wide unit, six tracks with faders and footswitches.
  const loop = new THREE.Group();
  loop.add(slab(3.0, 1.9, 0.3, 0.08, std(0x2a2b30, 0.45, 0.6), 0, 0, 0, 0.03));
  loop.rotation.x = -Math.PI / 2; loop.position.set(-1.35, 0.2, 0);
  const L = new THREE.Group(); L.position.set(-1.35, 0.5, 0);
  const scr = canvasTexture(512, 160, (c, w, h) => {
    c.fillStyle = '#0b1a24'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#cfeaff'; c.lineWidth = 4;
    for (let i = 0; i < 60; i++) { const a = Math.abs(Math.sin(i * 0.5) * Math.cos(i * 0.17)) * 52 + 5; c.fillRect(16 + i * 8, h / 2 - a, 4, a * 2); }
  });
  L.add(box(0.82, 0.02, 0.27, std(0, 0.3, 0, { emissive: 0xffffff, emissiveMap: scr, emissiveIntensity: 1.1 }), 0, 0.012, -0.68));
  const loopLeds = [];
  for (let i = 0; i < 6; i++) {
    const x = -1.2 + i * 0.48, on = [0xd64a2e, 0x4fae62, 0x4fae62, 0xd64a2e, 0x4fae62, 0x4fae62][i];
    L.add(box(0.03, 0.01, 0.5, std(0x050506, 0.8), x, 0.005, -0.2), box(0.13, 0.08, 0.07, std(0xd8d9db, 0.4), x, 0.04, -0.28 + ((i * 37) % 9) * 0.028));
    L.add(foot(x, 0.045, 0.62));
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.018, 10, 40), std(on, 0.4, 0, { emissive: on, emissiveIntensity: 2.4 }), x, 0.01, 0.62); ring.rotation.x = Math.PI / 2; L.add(ring); loopLeds.push(ring.material);
  }
  for (const x of [-1.2, -0.8, 0.8, 1.2]) L.add(knob(x, 0.06, -0.72));
  g.add(loop, L);
  // Wah.
  const wah = new THREE.Group();
  const s = roundRect(0.82, 1.95, 0.16), base = mesh(extrude(s, 0.3, 0.04), std(0x17181a, 0.5, 0.5)); base.rotation.x = -Math.PI / 2;
  const treadle = new THREE.Group(); const tr = mesh(extrude(roundRect(0.76, 1.9, 0.14), 0.09, 0.025), metal.chrome()); tr.rotation.x = -Math.PI / 2;
  treadle.add(tr); for (let i = 0; i < 13; i++) treadle.add(box(0.62, 0.03, 0.05, std(0x0d0d0f, 0.9), 0, 0.1, -0.72 + i * 0.12));
  treadle.position.y = 0.42; treadle.rotation.x = 0.17; wah.add(base, treadle); wah.position.set(0.78, 0.2, 0); g.add(wah);
  // Compact pedals.
  [[1.68, 0xa8412b, 0xd64a2e], [2.28, 0x3b5f58, 0xeab54a], [2.88, 0xc7a677, 0xd64a2e]].forEach(([x, c, l], i) => {
    const p = new THREE.Group(), b = mesh(extrude(roundRect(0.5, 1.0, 0.06), 0.42, 0.03), std(c, 0.38, 0.35)); b.rotation.x = -Math.PI / 2;
    p.add(b, foot(0, 0.46, 0.28), lamp(0, 0.43, 0.06, l), knob(-0.13, 0.48, -0.28), knob(0.13, 0.48, -0.28)); if (i) p.add(knob(0, 0.48, -0.08, 0.06));
    p.position.set(x, 0.2, 0.1); g.add(p);
  });
  const cab = std(0x0b0b0c, 0.7);
  g.add(tube([[0.18, 0.5, -0.9], [0.3, 0.75, -1.25], [0.7, 0.6, -1.3], [0.78, 0.45, -0.95]], 0.045, cab), tube([[1.68, 0.42, -0.4], [1.8, 0.62, -0.85], [2.2, 0.6, -0.85], [2.28, 0.42, -0.4]], 0.045, cab), tube([[3.1, 0.42, 0], [3.8, 0.4, 0.3], [4.6, 0.05, 0.2], [6, 0.05, -1.5]], 0.05, cab));
  g.userData.leds = loopLeds;
  return g;
}

/** Controller keyboard, 49 keys, lying flat. */
export function makeKeys() {
  const g = new THREE.Group(), W = 29 * 0.235;
  const b = mesh(extrude(roundRect(W + 0.5, 2.3, 0.12), 0.4, 0.04), std(0x202126, 0.45, 0.4)); b.rotation.x = -Math.PI / 2; g.add(b);
  const wm = std(0xf0eee8, 0.28), bm = std(0x121214, 0.3), keys = [];
  for (let i = 0; i < 29; i++) { const k = box(0.222, 0.12, 1.34, wm, -W / 2 + (i + 0.5) * 0.235, 0.43, 0.4); g.add(k); keys.push(k); if (![2, 6].includes(i % 7) && i < 28) g.add(box(0.125, 0.12, 0.84, bm, -W / 2 + (i + 1) * 0.235, 0.52, 0.15)); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) g.add(box(0.26, 0.06, 0.26, std(0x393b42, 0.6, 0, { emissive: 0x8a3a1e, emissiveIntensity: i === 1 && r ? 2 : 0.15 }), 2.0 + i * 0.32, 0.42, -0.9 + r * 0.32));
  for (let i = 0; i < 4; i++) g.add(knob(0.4 + i * 0.34, 0.45, -0.72));
  g.userData.keys = keys;
  return g;
}

/** The room: slatted walnut wall, dark boards, a warm lamp. */
export function makeRoom() {
  const g = new THREE.Group();
  const wood = std(0xa57858, 0.7, 0, { map: texture('tex/koa.jpg', { repeat: [0.12, 1] }) });
  const slat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 14, 0.3), wood, 64);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 64; i++) slat.setMatrixAt(i, m.makeTranslation(-20 + i * 0.63, 2, -7 + Math.sin(i * 0.6) * 0.06));
  slat.receiveShadow = true;
  g.add(slat, box(44, 14, 0.2, std(0x140806, 0.95), 0, 2, -7.4));
  const floor = mesh(new THREE.PlaneGeometry(44, 26), std(0x4a2517, 0.42, 0, { map: texture('tex/rosewood.jpg', { repeat: [9, 1.4] }) }), 0, -5, 3); floor.rotation.x = -Math.PI / 2; g.add(floor);
  return g;
}
