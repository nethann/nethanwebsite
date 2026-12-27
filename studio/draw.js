/* Draws the flat artwork in the studio (screens, boards, paper) and exports the
   guitar and pedalboard so Blender can use them. Run by studio/make.mjs. */
import '@fontsource-variable/archivo/standard.css';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { screens } from '../src/models/screens.js';
import { makeGuitar } from '../src/models/guitar.js';
import { makePedals } from '../src/models/studio.js';
import { rng } from '../src/core/math.js';

const F = '"Archivo Variable", Arial', M = 'ui-monospace, "DejaVu Sans Mono", monospace';
const art = {}, img = (n) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = `/photos/${n}.jpg`; });
async function draw(name, w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textBaseline = 'middle'; await fn(g, w, h); art[name] = c.toDataURL('image/png'); }
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } else g.stroke(); };
const txt = (g, s, x, y, size, color, o = {}) => { g.font = `${o.w || 500} ${size}px ${o.f || F}`; g.fillStyle = color; g.textAlign = o.a || 'left'; g.fillText(s, x, y); };

await Promise.all(['500 20px', '700 20px'].map((f) => document.fonts.load(`${f} "Archivo Variable"`, 'Aa')));

/* Laptop: the real clean_temp_files code from systemCleaner. */
await draw('screen_code', 1600, 1008, async (g, w, h) => {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 800; const k = c.getContext('2d'); screens.systemcleaner(k, 1280, 800, 1); g.drawImage(c, 0, 0, w, h);
});

/* Editing desk: one photograph, a film strip and three quiet panels. */
await draw('screen_photo', 2048, 1152, async (g, w, h) => {
  g.fillStyle = '#121314'; g.fillRect(0, 0, w, h);
  const p = await img('village-l'), s = Math.max(w / p.width, h / p.height); g.drawImage(p, (w - p.width * s) / 2, (h - p.height * s) / 2, p.width * s, p.height * s);
});

/* Editing tools that sit over the photograph on the monitor. */
await draw('screen_ui', 2048, 1152, async (g, w, h) => {
  g.clearRect(0, 0, w, h); const P = 'rgba(14,15,16,.94)', L = '#8d8f91'; g.fillStyle = P; g.fillRect(w - 430, 0, 430, h); g.fillRect(0, h - 190, w - 430, 190); g.fillRect(0, 0, w - 430, 54);
  txt(g, 'village.jpg', 34, 29, 24, '#d9d8d4'); txt(g, '50mm   f/1.8   1/60s   ISO 800', w - 470, 29, 22, L, { a: 'right' });
  const r = rng(6); for (const [c, q] of [['rgba(210,110,70,.55)', 0.28], ['rgba(120,150,130,.45)', 0.2], ['rgba(80,120,170,.5)', 0.13]]) { g.fillStyle = c; g.beginPath(); g.moveTo(w - 395, 230); for (let i = 0; i <= 90; i++) { const x = i / 90, y = Math.exp(-(((x - q) / 0.13) ** 2)) * 150 + Math.exp(-(((x - 0.72) / 0.2) ** 2)) * 26 * (1 + r() * 0.5); g.lineTo(w - 395 + x * 360, 230 - y); } g.lineTo(w - 35, 230); g.fill(); }
  ['Temperature', 'Exposure', 'Contrast', 'Highlights', 'Shadows', 'Clarity', 'Grain'].forEach((n, i) => { const y = 310 + i * 84, v = [0.62, 0.44, 0.58, 0.3, 0.66, 0.53, 0.2][i]; txt(g, n, w - 395, y, 23, '#c9c8c4'); g.fillStyle = '#3a3c3e'; g.fillRect(w - 395, y + 31, 360, 4); g.fillStyle = '#c98253'; g.beginPath(); g.arc(w - 395 + 360 * v, y + 33, 10, 0, 7); g.fill(); });
  const N = ['bridge', 'carousel', 'village', 'geese', 'pool', 'ridge', 'bear', 'strip']; let x = 34; for (const n of N) { const i = await img(n + '-s'), hh = 138, ww = (i.width / i.height) * hh; if (x + ww > w - 460) break; g.drawImage(i, x, h - 164, ww, hh); if (n === 'village') { g.strokeStyle = '#c98253'; g.lineWidth = 5; g.strokeRect(x, h - 164, ww, hh); } x += ww + 14; }
});

/* Circuit art shared by every board. */
function board(g, w, h, { base = '#0c1613', line = '#1c3a2f', gold = '#c39a50', seed = 3, n = 70, pads = 150 }) {
  const r = rng(seed), u = w / 90; g.fillStyle = base; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = line;
  for (let i = 0; i < n; i++) {
    let x = Math.round(r() * 90) * u, y = Math.round((r() * h) / u) * u; g.lineWidth = u * (r() < 0.2 ? 0.7 : 0.32); g.beginPath(); g.moveTo(x, y); let a = Math.floor(r() * 8);
    for (let k = 0; k < 5; k++) { const d = (2 + Math.floor(r() * 9)) * u; x += Math.round(Math.cos((a * Math.PI) / 4)) * d; y += Math.round(Math.sin((a * Math.PI) / 4)) * d; g.lineTo(x, y); a += r() < 0.5 ? 1 : -1; }
    g.stroke(); g.beginPath(); g.arc(x, y, u * 0.62, 0, 7); g.fillStyle = gold; g.fill(); g.beginPath(); g.arc(x, y, u * 0.28, 0, 7); g.fillStyle = '#050706'; g.fill();
  }
  for (let i = 0; i < pads; i++) { const x = r() * w, y = r() * h; g.fillStyle = gold; g.fillRect(x, y, u * 0.55, u * 0.8); }
}
await draw('tex_board', 1536, 963, async (g, w, h) => {
  board(g, w, h, { base: '#0d0f12', line: '#22262d', seed: 11, n: 120, pads: 60 });
  g.strokeStyle = '#c9a25a'; g.lineWidth = 5; rr(g, 10, 10, w - 20, h - 20, 80);
  const wh = '#e4e2da'; g.strokeStyle = wh; g.lineWidth = 3; g.strokeRect(w * 0.095, h * 0.1, w * 0.245, h * 0.41);
  txt(g, 'NN', w * 0.46, h * 0.13, 64, wh, { w: 700 }); txt(g, 'SENSOR BOARD', w * 0.46, h * 0.195, 24, wh, { w: 600 });
  for (const [s, x, y] of [['U1', 0.36, 0.13], ['U2', 0.42, 0.31], ['U3', 0.74, 0.16], ['J1', 0.41, 0.93], ['J2', 0.93, 0.46], ['L1', 0.79, 0.7], ['C7', 0.93, 0.33], ['U4', 0.1, 0.62], ['TP1', 0.6, 0.86], ['TP2', 0.66, 0.86]]) txt(g, s, x * w, y * h, 20, wh, { w: 600 });
});
await draw('tex_boardback', 768, 482, async (g, w, h) => { board(g, w, h, { base: '#0d0f12', line: '#22262d', seed: 29, n: 60, pads: 90 }); });
await draw('tex_esp32', 384, 716, async (g, w, h) => {
  board(g, w, h, { base: '#101113', line: '#24262b', seed: 5, n: 34, pads: 20 });
  for (const sx of [0.05, 0.95]) for (let i = 0; i < 15; i++) { g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(sx * w, h * (0.115 + i * 0.0552), 9, 0, 7); g.fill(); g.fillStyle = '#ddd'; g.fillRect(sx * w - 3, h * (0.115 + i * 0.0552) - 3, 6, 6); txt(g, ['3V3', 'EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND'][i], sx < 0.5 ? w * 0.1 : w * 0.9, h * (0.115 + i * 0.0552), 13, '#e4e2da', { a: sx < 0.5 ? 'left' : 'right', w: 600 }); }
  g.fillStyle = '#15171a'; g.fillRect(w * 0.18, 0, w * 0.64, h * 0.09); g.strokeStyle = '#c9a25a'; g.lineWidth = 7; g.beginPath(); for (let i = 0; i < 6; i++) { const x = w * (0.24 + i * 0.09); g.moveTo(x, h * 0.015); g.lineTo(x, h * 0.07); g.lineTo(x + w * 0.045, h * 0.07); g.lineTo(x + w * 0.045, h * 0.015); g.lineTo(x + w * 0.09, h * 0.015); } g.stroke();
});
await draw('tex_can', 384, 338, async (g, w, h) => { g.fillStyle = '#b9bbbd'; g.fillRect(0, 0, w, h); txt(g, 'ESP32', 34, 78, 68, '#2a2c2f', { w: 700 }); txt(g, 'WROOM MODULE', 36, 136, 26, '#2a2c2f', { w: 600 }); txt(g, '2.4 GHz  WI-FI + BLE', 36, 176, 20, '#3a3c3f'); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.fillStyle = (x * 7 + y * 5) % 3 ? '#2a2c2f' : '#b9bbbd'; g.fillRect(36 + x * 15, 226 + y * 15, 14, 14); } });
await draw('tex_pi', 1024, 673, async (g, w, h) => {
  board(g, w, h, { base: '#0b3322', line: '#14503a', seed: 8, n: 90, pads: 190 });
  txt(g, 'Raspberry Pi', w * 0.23, h * 0.3, 40, '#e9efe9', { w: 600 }); for (const [x, y] of [[0.045, 0.06], [0.73, 0.06], [0.045, 0.94], [0.73, 0.94]]) { g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(x * w, y * h, 26, 0, 7); g.fill(); g.fillStyle = '#050706'; g.beginPath(); g.arc(x * w, y * h, 15, 0, 7); g.fill(); }
});
await draw('tex_battery', 512, 292, async (g, w, h) => { g.fillStyle = '#b8babd'; g.fillRect(0, 0, w, h); txt(g, 'Li-Po 3.7 V', 30, 80, 54, '#1b1c1f', { w: 700 }); txt(g, '500 mAh   1.85 Wh', 32, 144, 30, '#1b1c1f'); txt(g, '+', 440, 90, 60, '#a8361f', { w: 700 }); g.fillStyle = '#1b1c1f'; g.fillRect(32, 206, 420, 4); });
await draw('screen_solder', 512, 248, async (g, w, h) => { g.fillStyle = '#080605'; g.fillRect(0, 0, w, h); txt(g, '350', w * 0.44, h * 0.5, 180, '#ffb066', { a: 'center', w: 600 }); txt(g, '°C', w * 0.85, h * 0.32, 54, '#ffb066', { a: 'center' }); });
await draw('screen_caliper', 512, 192, async (g, w, h) => { g.fillStyle = '#aab3a4'; g.fillRect(0, 0, w, h); txt(g, '38.00', w * 0.8, h * 0.54, 140, '#16181a', { a: 'right', w: 500 }); txt(g, 'mm', w * 0.97, h * 0.72, 46, '#16181a', { a: 'right' }); });
await draw('tex_canon', 512, 160, async (g, w, h) => { g.fillStyle = '#101113'; g.fillRect(0, 0, w, h); txt(g, 'Canon', w / 2, h / 2 + 4, 124, '#f0efec', { a: 'center', w: 640, f: 'Georgia, "Times New Roman", serif' }); });
await draw('tex_r7', 256, 128, async (g, w, h) => { g.fillStyle = '#0f1012'; g.fillRect(0, 0, w, h); txt(g, 'EOS', 24, h / 2, 42, '#dcdad5', { w: 600 }); txt(g, 'R7', 128, h / 2 - 2, 84, '#dcdad5', { w: 500 }); });

/* Drawing of the prototype: three views with dimensions, true to the model (150 x 100 mm shell scaled 1:2). */
await draw('paper_sketch', 2048, 1448, async (g, w, h) => {
  g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.strokeStyle = 'rgba(120,130,150,.22)'; g.lineWidth = 1.5; for (let x = 40; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 24; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const ink = '#2b2d33', cu = '#a8552c'; g.strokeStyle = ink; g.lineWidth = 4;
  const X = 210, Y = 220, W = 750, H = 500; rr(g, X, Y, W, H, 80); g.lineWidth = 2.5; rr(g, X + 30, Y + 30, W - 60, H - 60, 55); g.lineWidth = 3; rr(g, X + 90, Y + 300, 150, 100, 30); g.beginPath(); g.arc(X + 565, Y + 240, 50, 0, 7); g.stroke();
  for (const x of [75, 675]) for (const y of [75, 425]) { g.beginPath(); g.arc(X + x, Y + y, 30, 0, 7); g.stroke(); g.beginPath(); g.moveTo(X + x - 46, Y + y); g.lineTo(X + x + 46, Y + y); g.moveTo(X + x, Y + y - 46); g.lineTo(X + x, Y + y + 46); g.lineWidth = 1.5; g.stroke(); g.lineWidth = 3; }
  for (let i = 0; i < 3; i++) rr(g, X + 340, Y + 110 + i * 26, 170, 9, 4);
  const S = 900; g.lineWidth = 4; rr(g, X, S, W, 190, 26); g.lineWidth = 2; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(X, S + 70); g.lineTo(X + W, S + 70); g.moveTo(X + 40, S + 120); g.lineTo(X + W - 40, S + 120); g.stroke(); g.setLineDash([]);
  g.strokeStyle = cu; g.lineWidth = 2.5; const dim = (x1, y1, x2, y2, s) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); for (const [x, y, q] of [[x1, y1, a], [x2, y2, a + Math.PI]]) { g.beginPath(); g.moveTo(x + 18 * Math.cos(q + 0.3), y + 18 * Math.sin(q + 0.3)); g.lineTo(x, y); g.lineTo(x + 18 * Math.cos(q - 0.3), y + 18 * Math.sin(q - 0.3)); g.stroke(); } g.save(); g.translate((x1 + x2) / 2, (y1 + y2) / 2); g.rotate(a > 1 ? -Math.PI / 2 : 0); g.fillStyle = '#e9e4d8'; g.fillRect(-62, -20, 124, 40); txt(g, s, 0, 2, 32, cu, { a: 'center', w: 600 }); g.restore(); };
  dim(X, Y - 70, X + W, Y - 70, '150'); dim(X - 80, Y, X - 80, Y + H, '100'); dim(X + W + 70, S, X + W + 70, S + 190, '40');
  // Exploded view, isometric.
  g.strokeStyle = ink; const iso = (x, y, z) => [1500 + (x - y) * 1.5, 860 + (x + y) * 0.75 - z]; const plate = (z, t, a = 150, b = 100) => { const p = [[-a, -b], [a, -b], [a, b], [-a, b]]; const T = p.map(([x, y]) => iso(x, y, z + t)), B = p.map(([x, y]) => iso(x, y, z)); g.fillStyle = '#e9e4d8'; g.beginPath(); [B[3], B[2], B[1], T[1], T[0], T[3]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); g.beginPath(); T.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(...T[2]); g.lineTo(...B[2]); g.stroke(); };
  g.lineWidth = 3; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(...iso(0, 0, -60)); g.lineTo(...iso(0, 0, 560)); g.stroke(); g.setLineDash([]); plate(-40, 90); plate(150, 30, 86, 56); plate(270, 12, 135, 88); plate(410, 56);
  txt(g, 'shell', 1770, 890, 34, cu); txt(g, 'cell', 1740, 690, 34, cu); txt(g, 'board', 1790, 600, 34, cu); txt(g, 'lid', 1770, 430, 34, cu);
  g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(1240, 1210, 730, 170); txt(g, 'Sensor enclosure', 1270, 1262, 40, ink, { w: 600 }); txt(g, 'Concept study. All sizes in mm.', 1270, 1324, 28, ink);
});
await draw('grille', 256, 256, async (g) => { g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1d1f22'; for (let y = 0; y < 16; y++) for (let x = 0; x < 17; x++) { g.beginPath(); g.arc(x * 16 + (y % 2) * 8, y * 16 + 8, 5.4, 0, 7); g.fill(); } });
window.__art = art;

/* Models already made for the Music page, named for the material library. */
const out = (o) => new Promise((r, j) => new GLTFExporter().parse(o, (b) => r(b), j, { binary: true, onlyVisible: false }));
const b64 = async (o) => { const b = new Uint8Array(await out(o)); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const strip = (o, pre) => { const seen = new Map(); o.traverse((m) => { if (!m.isMesh) return; const q = m.material, key = [q.color?.getHexString(), q.roughness, q.metalness, q.emissive?.getHexString(), q.emissiveIntensity, !!q.emissiveMap].join(); if (!seen.has(key)) { const n = new THREE.MeshStandardMaterial({ color: q.color, roughness: q.roughness, metalness: q.metalness, emissive: q.emissive, emissiveIntensity: q.emissiveIntensity, emissiveMap: q.emissiveMap || null }); n.name = pre + seen.size; seen.set(key, n); } m.material = seen.get(key); }); return o; };
const ped = strip(makePedals(), 'pedal_'); const gt = makeGuitar(); const bb = new THREE.Box3().setFromObject(gt); window.__gbox = [bb.min.toArray(), bb.max.toArray()];
window.__glb = { pedals: await b64(ped), guitar: await b64(strip(gt, 'guitar_')) };
window.__done = true;
