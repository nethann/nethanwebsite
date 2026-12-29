import { byId } from './photos';

/**
 * Where photographs hang, in pixels of the visitor's own screen. Every resting place is worked out
 * from the size of the window, so nothing can end up cut off, hidden or under the navigation.
 */
export type Rect = { x: number; y: number; w: number; h: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 9973) / 9973; };
export const isWide = (w: number, h: number) => w / h > 1.05 && w >= 700;

/** The part of the screen photographs may use: below the site's bar, above the selector. */
export function region(w: number, h: number): Rect {
  const low = h < 500, top = low ? 56 : 78, foot = low ? 62 : w < 760 ? 128 : 92, side = w < 760 && !low ? 20 : Math.max(66, w * 0.055);
  return { x: side, y: top, w: w - side * 2, h: h - top - foot };
}
/** How many photographs one arrangement holds. */
const capacity = (w: number, h: number) => { const a = w / h; return a > 2 ? 6 : a > 1.45 ? 5 : 4; };
/** A collection as a few arrangements of similar size. */
export function scenes(ids: string[], w: number, h: number): string[][] {
  const n = Math.ceil(ids.length / capacity(w, h)), out: string[][] = []; let at = 0;
  for (let i = 0; i < n; i++) { const size = Math.ceil((ids.length - at) / (n - i)); out.push(ids.slice(at, at + size)); at += size; }
  return out;
}

const orders = (n: number): number[][] => (n <= 1 ? [[0]] : orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)])));
const splits = (n: number): number[][] => (n === 0 ? [[]] : [1, 2].filter((k) => k <= n).flatMap((k) => splits(n - k).map((s) => [k, ...s])));
const ORDERS = new Map<number, number[][]>();

/**
 * One arrangement: columns of one or two prints on a wide screen, rows of one or two on a tall one.
 * All orders are tried; the best keeps the smallest print large and the largest one from taking over.
 * The offsets come from the photographs themselves, so an arrangement looks the same each time.
 */
const FILL = [0.94, 0.76, 0.86, 0.7, 0.9, 0.8], SIT = [0.12, 0.88, 0.3, 1, 0.05, 0.7];
const known = new Map<string, Map<string, Rect>>();
export function compose(ids: string[], w: number, h: number): Map<string, Rect> {
  const key = `${w}x${h}:${ids.join()}`, had = known.get(key); if (had) return had;
  const R = region(w, h), across = R.w / R.h >= 1, major = across ? R.w : R.h, cross = across ? R.h : R.w;
  const gap = clamp(Math.min(R.w, R.h) * 0.055, 14, 40), n = ids.length, seed = Math.floor(hash(ids.join()) * 6);
  // Along the line a print is `u` times as long as the line is thick.
  const u = ids.map((id) => (across ? 1 / byId[id].ratio : byId[id].ratio)), cap = across ? R.w * 0.38 : R.h * 0.52;
  if (!ORDERS.has(n)) ORDERS.set(n, orders(n));
  let best: { lines: number[][]; t: number[] } | null = null, top = -Infinity;
  for (const o of ORDERS.get(n)!) for (const s of splits(n)) {
    let i = 0; const lines = s.map((k) => o.slice(i, (i += k)));
    let t = lines.map((l, j) => Math.min(cap, (cross * (l.length > 1 ? 1 : FILL[(j + seed) % 6]) - gap * (l.length - 1)) / l.reduce((a, x) => a + u[x], 0)));
    const room = major - gap * (lines.length - 1), sum = t.reduce((a, b) => a + b, 0); if (sum > room) t = t.map((x) => (x * room) / sum);
    const size = lines.flatMap((l, j) => l.map((x) => Math.sqrt(t[j] * t[j] * u[x]))), min = Math.min(...size), max = Math.max(...size);
    const score = size.reduce((a, b) => a + b, 0) / n + min * 1.4 - Math.max(0, max - min * 1.5) * 3;
    if (score > top + 0.01) { top = score; best = { lines, t }; }
  }
  const out = new Map<string, Rect>(), { lines, t } = best!;
  const spare = major - t.reduce((a, b) => a + b, 0) - gap * (lines.length - 1), extra = lines.length > 1 ? Math.min(gap * 1.6, spare / (lines.length + 1)) : 0;
  let m = (spare - extra * (lines.length - 1)) / 2, lone = 0;
  lines.forEach((l, j) => {
    const long = l.map((x) => t[j] * u[x]), slack = cross - long.reduce((a, b) => a + b, 0) - gap * (l.length - 1);
    // Single prints change sides from one to the next.
    let c = slack * (lines.length < 2 ? 0.5 : l.length > 1 ? SIT[(j + seed) % 6] : SIT[(lone++ + seed) % 6]);
    l.forEach((x, k) => {
      // In a pair, one print is a little smaller and keeps to one side.
      const s = l.length > 1 && (k + j + seed) % 2 ? 0.86 : 1, a = t[j] * s, b = long[k] * s, da = (t[j] - a) * ((j + seed) % 2), db = (long[k] - b) * (k ? 0 : 1);
      const at = { a: m + da, b: c + db };
      out.set(ids[x], across ? { x: R.x + at.a, y: R.y + at.b, w: a, h: b } : { x: R.x + at.b, y: R.y + at.a, w: b, h: a });
      c += long[k] + gap;
    });
    m += t[j] + gap + extra;
  });
  if (known.size > 60) known.clear(); known.set(key, out);
  return out;
}

/** The opening: prints around the title. Boxes are parts of the screen; wide prints take the wide boxes. */
const WIDE = [[0.045, 0.13, 0.19, 0.58], [0.775, 0.12, 0.18, 0.6], [0.385, 0.115, 0.23, 0.27], [0.2, 0.585, 0.16, 0.3], [0.645, 0.6, 0.155, 0.28]];
const TALL = [[0.05, 0.1, 0.42, 0.25], [0.06, 0.66, 0.4, 0.175], [0.55, 0.115, 0.4, 0.25], [0.55, 0.64, 0.4, 0.2]];
export function entrance(ids: string[], w: number, h: number): Map<string, Rect> {
  const wide = isWide(w, h), boxes = wide ? WIDE : TALL, left = ids.slice(0, boxes.length), out = new Map<string, Rect>();
  const first = wide ? [2, 3, 4, 0, 1] : [1, 2, 3, 0]; left.sort((a, b) => byId[b].ratio - byId[a].ratio);
  first.forEach((b, i) => {
    const id = left[i]; if (!id) return; const [x, y, bw, bh] = boxes[b], r = byId[id].ratio, W = bw * w, H = bh * h, pw = Math.min(W, H * r), ph = pw / r;
    out.set(id, { x: x * w + (W - pw) / 2, y: y * h + (H - ph) / 2, w: pw, h: ph });
  });
  return out;
}

/** The contact sheet: columns of equal width, each print in the shortest one, so it reads from the top. */
export const LINE = 34;
export function contact(ids: string[], w: number) {
  const n = w >= 1180 ? 5 : w >= 900 ? 4 : w >= 640 ? 3 : 2, gap = w < 640 ? 14 : clamp(w * 0.02, 18, 30), cw = (w - gap * (n - 1)) / n, ends = Array(n).fill(0) as number[], cells = new Map<string, Rect>();
  for (const id of ids) { const low = Math.min(...ends), c = ends.findIndex((e) => e <= low + 24), h = cw / byId[id].ratio; cells.set(id, { x: c * (cw + gap), y: ends[c], w: cw, h }); ends[c] += h + LINE + gap * 0.6; }
  return { cells, height: Math.max(0, ...ends) };
}

/** Where a selected photograph comes to rest, and the space for its words. The strip of thumbnails is below both. */
export const STRIP = 84;
export function frame(w: number, h: number, ratio: number) {
  const low = h < 500, strip = low ? 60 : STRIP;
  if (isWide(w, h)) {
    const edge = Math.max(64, w * 0.055), info = clamp(w * 0.22, 210, 360), gap = w * 0.04, top = low ? 16 : 40, tall = h - top - strip - (low ? 12 : 30), room = w - edge * 2 - info - gap;
    const ph = Math.min(tall, room / ratio), pw = ph * ratio, x = (w - pw - gap - info) / 2, y = top + (tall - ph) / 2;
    return { side: true, x, y, w: pw, h: ph, info: { x: x + pw + gap, y: top, w: info, h: tall } };
  }
  const top = 62, ph = Math.min(h * (h > 900 ? 0.58 : 0.5), (w - 32) / ratio), pw = ph * ratio;
  return { side: false, x: (w - pw) / 2, y: top, w: pw, h: ph, info: { x: 20, y: top + ph + 18, w: w - 40, h: h - top - ph - 18 - strip - 46 } };
}

/* From the screen into the room. The visitor stands at 0 and looks along -z. */
export type Place = { x: number; y: number; z: number; h: number; turn: number; wait: number; dim: number };
export const fov = (w: number, h: number) => (isWide(w, h) ? 38 : 50);
export const floorAt = (w: number, h: number) => -Math.tan((fov(w, h) * Math.PI) / 360) * 9.6;
/** The place whose picture on screen is `r`, given the canvas size. */
export function hang(id: string, r: Rect, w: number, h: number, o: { depth?: number; turn?: number; dim?: number; wait?: number } = {}): Place {
  const k = hash(id), d = o.depth ?? 8 + k * 2.8, tan = Math.tan((fov(w, h) * Math.PI) / 360), cx = ((r.x + r.w / 2) / w) * 2 - 1, cy = 1 - ((r.y + r.h / 2) / h) * 2;
  return { x: (cx * tan * d * w) / h, y: cy * tan * d, z: -d, h: (r.h / h) * 2 * tan * d, turn: o.turn ?? (-cx * 8 + (k - 0.5) * 5) * (Math.PI / 180), wait: o.wait ?? k * 0.22, dim: o.dim ?? 1 };
}
