/**
 * Packs Joe's case for the Engineering Archive from the preview mesh of its 3D Builds design:
 *   node scripts/pack-joe.mjs preview.mesh.txt public/archive/model/joe.json
 * The mesh is a gzipped list of parts with whole-number coordinates, z up and the front toward -y.
 * Copies of a part become one piece of geometry per name, in the order that `joe` in models.ts expects.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const [from, to] = process.argv.slice(2), text = await readFile(from, 'utf8');
const list = JSON.parse(gunzipSync(Buffer.from(text.slice(text.indexOf(',') + 1), 'base64')));
/** The shell is 90 mm wide. */
const MM = 90 / 4837, CREASE = Math.cos((32 * Math.PI) / 180);
/** Which meshes and copies make up each piece. 8 is the clock drawn on the screen in the design, replaced by Joe's face. */
const pieces = { shell: [0], face: [1], cradle: [2], glass: [3], pcb: [4], tin: [5, 11], chip: [6, 10], pins: [7], plastic: [9, 12], legs: [13, 14, 15, 16], knobs: [17], cradleScrews: [[18, 0, 1]], backScrews: [[18, 2, 3, 4, 5]], inserts: [19] };

const sum = (a, step) => { const o = [...a]; for (let i = step; i < o.length; i++) o[i] += o[i - step]; return o; };
const parts = list.map((m) => ({ p: sum(m.points, 3), c: sum(m.corners, 1), copies: m.copies }));
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const raw = Object.entries(pieces).map(([name, use]) => {
  const pos = [], nor = [], idx = [], seen = new Map();
  for (const u of use) {
    const [i, ...only] = [u].flat(), { p, c, copies } = parts[i];
    for (const { matrix: m } of only.length ? only.map((n) => copies[n]) : copies) {
      const at = []; for (let k = 0; k < p.length; k += 3) { const [x, y, z] = [p[k], p[k + 1], p[k + 2]], f = (r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]; at.push([f(0) * MM, f(2) * MM, -f(1) * MM]); }
      const flip = m[0] * (m[5] * m[10] - m[6] * m[9]) < 0;
      // Smooth across gentle bends, sharp at edges: each corner averages the faces around it that nearly agree, weighted by angle.
      const faces = [], around = at.map(() => []);
      for (let k = 0; k < c.length; k += 3) {
        const t = flip ? [c[k], c[k + 2], c[k + 1]] : [c[k], c[k + 1], c[k + 2]], [A, B, C] = t.map((v) => at[v]), sub = (a, b) => a.map((v, q) => v - b[q]), len = (v) => Math.hypot(...v) || 1e-9;
        const e = sub(B, A), g = sub(C, A), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
        const face = { t, n: n.map((v) => v / l) }; faces.push(face);
        t.forEach((v, q) => { const a = sub(at[t[(q + 1) % 3]], at[v]), b = sub(at[t[(q + 2) % 3]], at[v]); around[v].push({ n: face.n, w: Math.acos(Math.max(-1, Math.min(1, a.reduce((s, x, j) => s + x * b[j], 0) / len(a) / len(b)))) }); });
      }
      for (const f of faces) for (const v of f.t) {
        const s = [0, 0, 0]; for (const o of around[v]) if (o.n[0] * f.n[0] + o.n[1] * f.n[1] + o.n[2] * f.n[2] > CREASE) for (let q = 0; q < 3; q++) s[q] += o.n[q] * o.w;
        const l = Math.hypot(...s) || 1, n = s.map((x) => Math.round((x / l) * 127)), key = `${at[v].map((x) => x.toFixed(3))}|${n}`;
        if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(...at[v]); nor.push(...n); } idx.push(seen.get(key));
      }
    }
  }
  return { name, pos, nor, idx };
});
const shell = raw[0].pos.filter((_, i) => i % 3 === 0), mid = (Math.min(...shell) + Math.max(...shell)) / 2, low = Math.min(...raw.flatMap((r) => r.pos.filter((_, i) => i % 3 === 1)));
const deep = raw.flatMap((r) => r.pos.filter((_, i) => i % 3 === 2)), z0 = (Math.min(...deep) + Math.max(...deep)) / 2;
const out = raw.map(({ name, pos, nor, idx }) => {
  const at = pos.map((v, i) => v - [mid, low, z0][i % 3]), scale = at.reduce((m, v) => Math.max(m, Math.abs(v)), 0) / 32000, box = [0, 1, 2].map((a) => { const v = at.filter((_, i) => i % 3 === a); return `${Math.min(...v).toFixed(1)}..${Math.max(...v).toFixed(1)}`; });
  console.log(name, idx.length / 3, 'triangles', box.join('  '));
  return { name, scale, pos: b64(Int16Array.from(at, (v) => Math.round(v / scale))), nor: b64(Int8Array.from(nor)), idx: b64(Uint32Array.from(idx)) };
});
await writeFile(to, JSON.stringify(out));
