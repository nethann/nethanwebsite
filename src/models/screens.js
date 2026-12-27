import { clamp, seg, lerp, rng } from '../core/math.js';

/* Four drawings, one per software project. Each takes a 0..1 progress, so the
   scroll position decides how far the program has run. */
export const W = 1280, H = 800;
const INK = '#eef0f1', DIM = 'rgba(238,240,241,.34)', MARK = '#a8bcd0';
const F = (s, w = 500, st = '') => `${w} ${s}px "Archivo Variable", sans-serif`;
const ground = (g, a, b) => { const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, W, H); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

const r1 = rng(12), wave = Array.from({ length: 200 }, (_, i) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.21) * Math.cos(i * 0.053 + 1)) * (0.45 + r1() * 0.55));
function sermon(g, p) {
  ground(g, '#1b1f26', '#101318');
  const x0 = 70, w = W - 140, base = 640, scan = seg(p, 0.02, 0.42, (x) => x);
  const picks = [[0.17, 0.29], [0.46, 0.57], [0.76, 0.87]];
  wave.forEach((v, i) => {
    const f = i / wave.length, hit = picks.some(([a, b]) => f >= a && f <= b) && f < scan;
    g.fillStyle = hit ? MARK : f < scan ? INK : 'rgba(238,240,241,.2)';
    const h = v * 150; g.fillRect(x0 + f * w, base - h / 2, w / wave.length - 2.4, h);
  });
  if (scan > 0 && scan < 1) { g.fillStyle = INK; g.fillRect(x0 + scan * w, base - 100, 3, 200); }
  picks.forEach(([a, b], i) => {
    const k = seg(p, 0.16 + i * 0.13, 0.36 + i * 0.13); if (k <= 0) return;
    const sx = x0 + a * w, sw = (b - a) * w, tw = 232, th = 412, tx = 180 + i * 344, ty = 62;
    const X = lerp(sx, tx, k), Y = lerp(base - 90, ty, k), WW = lerp(sw, tw, k), HH = lerp(180, th, k);
    g.strokeStyle = MARK; g.globalAlpha = 0.35; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(sx, base - 90); g.lineTo(X, Y + HH); g.moveTo(sx + sw, base - 90); g.lineTo(X + WW, Y + HH); g.stroke(); g.globalAlpha = 1;
    g.save(); rr(g, X, Y, WW, HH, 16); g.clip();
    const l = g.createLinearGradient(X, Y, X, Y + HH); l.addColorStop(0, ['#52606e', '#5a5568', '#3d5a58'][i]); l.addColorStop(1, '#15181d'); g.fillStyle = l; g.fillRect(X, Y, WW, HH);
    const cx = X + WW / 2 + Math.sin(p * 26 + i) * 13, cy = Y + HH * 0.36;
    g.fillStyle = '#0d0f12'; g.beginPath(); g.ellipse(cx, cy, 36 * k, 45 * k, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy + 172 * k, 96 * k, 122 * k, 0, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.5; const q = 56 * k; // face box
    for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(cx + a1 * q, cy + b1 * q * 0.65); g.lineTo(cx + a1 * q, cy + b1 * q); g.lineTo(cx + a1 * q * 0.65, cy + b1 * q); g.stroke(); }
    const words = [52, 34, 62, 44], say = Math.floor(p * 40) % 4; let wx = X + WW / 2 - 104;
    words.forEach((ww, j) => { g.fillStyle = j === say ? MARK : INK; g.globalAlpha = k; rr(g, wx, Y + HH * 0.79, ww, 17, 5); g.fill(); wx += ww + 9; }); g.globalAlpha = 1;
    g.restore();
  });
}

// Lines from scripts/system_cleaner.py in the public repository.
const code = `def clean_temp_files(self):
    logs = []
    for name, path in folderTargets.items():
        full_path = os.path.expandvars(path)
        logs.append(f"\\nDeleting contents of {name} ({full_path}):")
        try:
            for item in os.listdir(full_path):
                item_path = os.path.join(full_path, item)
                try:
                    if os.path.isfile(item_path):
                        os.remove(item_path)
                        logs.append(f"Removed file: {item_path}")
                    elif os.path.isdir(item_path):
                        shutil.rmtree(item_path)
                        logs.append(f"Removed directory: {item_path}")
                except PermissionError:
                    logs.append(f"Skipped locked item: {item_path}")
        except FileNotFoundError:
            logs.append(f"Folder not found: {full_path}")
    return logs`.split('\n');
const token = /(f?"[^"]*")|\b(def|for|in|try|except|if|elif|return)\b|\b(self|PermissionError|FileNotFoundError)\b|([\w.]+)(?=\()/g;
function cleaner(g, p) {
  ground(g, '#121417', '#0b0c0e');
  g.font = '500 25px ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace'; g.textBaseline = 'middle';
  const cw = g.measureText('0').width, lh = 36, shown = seg(p, 0, 0.6, (x) => x) * code.length, at = Math.min(code.length - 1, Math.floor(seg(p, 0.6, 1, (x) => x) * 11) + 6);
  code.forEach((line, i) => {
    const y = 58 + i * lh, k = clamp(shown - i); if (k <= 0) return;
    if (p > 0.6 && i === at) { g.fillStyle = 'rgba(168,188,208,.16)'; g.fillRect(0, y - lh / 2, W, lh); g.fillStyle = MARK; g.fillRect(0, y - lh / 2, 6, lh); }
    g.fillStyle = 'rgba(238,240,241,.24)'; g.textAlign = 'right'; g.fillText(i + 41, 74, y); g.textAlign = 'left';
    const text = line.slice(0, Math.ceil(line.length * k));
    g.fillStyle = 'rgba(238,240,241,.82)'; g.fillText(text, 104, y);
    for (const m of text.matchAll(token)) {
      const c = m[1] ? '#cdd9c9' : m[2] ? MARK : m[3] ? '#9fb4c4' : '#ffffff';
      const x = 104 + m.index * cw; g.clearRect; g.fillStyle = p > 0.6 && i === at ? '#272c32' : '#0f1113'; g.fillRect(x, y - 14, m[0].length * cw, 28); g.fillStyle = c; g.fillText(m[0], x, y);
    }
  });
}

function map(g, p) {
  ground(g, '#dfe2e0', '#c9cecb');
  g.lineCap = g.lineJoin = 'round';
  const r = rng(21);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-0.16); g.translate(-W / 2, -H / 2);
  const cols = [-60, 150, 390, 610, 860, 1080, 1340], rows = [-60, 130, 330, 540, 730, 900];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const x = cols[i] + 26, y = rows[j] + 26, w = cols[i + 1] - cols[i] - 52, h = rows[j + 1] - rows[j] - 52;
    if ((i * 3 + j * 5) % 7 === 2) { g.fillStyle = '#b3bfae'; rr(g, x, y, w, h, 20); g.fill(); g.fillStyle = '#8fa189'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + 20 + r() * (w - 40), y + 20 + r() * (h - 40), 9 + r() * 8, 0, 7); g.fill(); } continue; }
    const cut = r() > 0.5 ? 0.55 : 0.4;
    g.fillStyle = '#f3f3f0'; rr(g, x, y, w * cut - 8, h, 5); g.fill(); rr(g, x + w * cut + 6, y, w * (1 - cut) - 6, h * (0.5 + r() * 0.3), 5); g.fill();
  }
  g.strokeStyle = '#eef0ee'; g.lineWidth = 20;
  for (const x of cols) { g.beginPath(); g.moveTo(x, -200); g.lineTo(x, 1000); g.stroke(); } for (const y of rows) { g.beginPath(); g.moveTo(-200, y); g.lineTo(1500, y); g.stroke(); }
  const path = (pts, k, color, w) => {
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    g.strokeStyle = color; g.lineWidth = w; g.setLineDash([L * k, L]); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); g.setLineDash([]);
  };
  const A = [150, 730], B = [1080, 130], direct = [A, [150, 330], [390, 330], [610, 330], [860, 330], [1080, 330], B], detour = [A, [150, 330], [390, 330], [390, 540], [860, 540], [860, 330], [1080, 330], B];
  const z = seg(p, 0.3, 0.44), re = seg(p, 0.46, 0.88);
  path(direct, seg(p, 0, 0.3), z > 0 ? 'rgba(20,38,64,.28)' : '#14263f', 12);
  if (z > 0) {
    g.save(); g.translate(610, 330); g.scale(z, z); rr(g, -128, -62, 256, 124, 12); g.fillStyle = '#f0b429'; g.fill(); g.clip();
    g.strokeStyle = '#14263f'; g.lineWidth = 15; for (let i = -9; i < 10; i++) { g.beginPath(); g.moveTo(i * 38 - 70, 80); g.lineTo(i * 38 + 70, -80); g.stroke(); } g.restore();
  }
  if (re > 0) { path(detour, re, '#fff', 24); path(detour, re, '#2f6fa8', 13); }
  for (const q of [A, B]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(...q, 24, 0, 7); g.fill(); g.fillStyle = '#14263f'; g.beginPath(); g.arc(...q, 14, 0, 7); g.fill(); }
  g.restore();
}

function store(g, p) {
  ground(g, '#24262b', '#111215');
  const pal = [['#e8c37a', '#7b2a1d'], ['#3f6f73', '#e8d9b8'], ['#d6502f', '#1c1b2b'], ['#e6e0d0', '#26323d'], ['#8c3a4a', '#efc9a0'], ['#2c3f63', '#e39a4a'], ['#c9b28a', '#3a2b22'], ['#567a5a', '#efe6cf'], ['#111418', '#d6502f'], ['#b9c4c9', '#6a2f25']];
  const shift = lerp(60, -150, p);
  for (let i = 0; i < 10; i++) {
    const col = i % 5, row = Math.floor(i / 5), w = 206, h = 300, x = 74 + col * 234 + (row ? shift * -0.4 + 20 : 0) - 20, y = 60 + row * 372 + shift * 0.35, k = seg(p, i * 0.03, 0.18 + i * 0.03);
    const [a, b] = pal[i]; g.globalAlpha = k; g.save(); rr(g, x, y + (1 - k) * 70, w, h, 8); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h + 80); g.fillStyle = b;
    const cx = x + w / 2, cy = y + h * 0.42;
    if (i % 5 === 0) { g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill(); g.fillRect(x, y + h * 0.7, w, 14); }
    if (i % 5 === 1) for (let q = 0; q < 6; q++) g.fillRect(x + 22 + q * 28, y + 40 + q * 17, 15, 180 - q * 14);
    if (i % 5 === 2) { g.beginPath(); g.moveTo(x, y + h * 0.8); g.lineTo(cx, y + 50); g.lineTo(x + w, y + h * 0.8); g.fill(); }
    if (i % 5 === 3) for (let q = 5; q > 0; q--) { g.globalAlpha = k * 0.3; g.beginPath(); g.arc(cx, cy, q * 21, 0, 7); g.fill(); }
    if (i % 5 === 4) { g.beginPath(); g.arc(cx - 34, cy, 56, 0, 7); g.arc(cx + 34, cy, 56, 0, 7); g.fill('evenodd'); }
    g.globalAlpha = k * 0.85; g.fillRect(x + 22, y + h - 48, w * 0.5, 9); g.fillRect(x + 22, y + h - 30, w * 0.3, 6); g.restore(); g.globalAlpha = 1;
    const stars = Math.min([5, 4, 5, 3, 4, 4, 5, 4, 3, 5][i], Math.floor(seg(p, 0.3 + i * 0.02, 0.6 + i * 0.02, (q) => q) * 6));
    for (let s = 0; s < 5; s++) { g.fillStyle = s < stars ? '#ededea' : 'rgba(255,255,255,.17)'; g.beginPath(); for (let q = 0; q < 10; q++) { const a2 = -Math.PI / 2 + (q * Math.PI) / 5, R = q % 2 ? 4.6 : 10.5; g.lineTo(x + 12 + s * 26 + Math.cos(a2) * R, y + h + 26 + Math.sin(a2) * R); } g.fill(); }
  }
  [2, 5].forEach((i, n) => {
    const k = seg(p, 0.58 + n * 0.14, 0.76 + n * 0.14); if (k <= 0) return;
    const x = lerp(74 + (i % 5) * 234, 1094, k), y = lerp(60 + Math.floor(i / 5) * 300, 668, k) - Math.sin(k * Math.PI) * 130, s = lerp(1, 0.16, k);
    g.fillStyle = pal[i][0]; rr(g, x, y, 206 * s, 300 * s, 8); g.fill();
  });
  const k = seg(p, 0.5, 0.58), n = p > 0.9 ? 2 : p > 0.76 ? 1 : 0;
  g.globalAlpha = k; g.fillStyle = INK; rr(g, 1034, 640, 186, 104, 52); g.fill(); g.strokeStyle = '#111215'; g.lineWidth = 6; g.beginPath(); g.moveTo(1066, 672); g.lineTo(1082, 672); g.lineTo(1094, 706); g.lineTo(1130, 706); g.lineTo(1138, 682); g.lineTo(1086, 682); g.stroke(); g.fillStyle = '#111215'; for (const x of [1100, 1126]) { g.beginPath(); g.arc(x, 720, 5, 0, 7); g.fill(); }
  g.font = F(46, 700); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(n, 1180, 695); g.globalAlpha = 1;
}
export const screens = { sermonsnips: sermon, systemcleaner: cleaner, gtwalkthrough: map, gtmoviestore: store };
