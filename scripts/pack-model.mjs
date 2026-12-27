/**
 * Packs a .glb into the small file that the Engineering Archive reads (see `load` in src/archive/models.ts).
 *   node scripts/pack-model.mjs planter.glb public/archive/model/planter.json 108 [Body Inlay ...]
 * 108 is the width in millimeters (the longer side on the table). Names set the order of the parts.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Box3, Matrix3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const [from, to, width, ...names] = process.argv.slice(2), file = await readFile(from);
const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
scene.updateMatrixWorld(true);
const parts = []; scene.traverse((o) => { if (o.isMesh) parts.push(o); });
const order = (o) => { const i = names.findIndex((n) => o.name.toLowerCase().includes(n.toLowerCase()) || o.parent.name.toLowerCase().includes(n.toLowerCase())); return i < 0 ? 99 : i; };
parts.sort((a, b) => order(a) - order(b));
const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), k = +width / Math.max(size.x, size.z), v = new Vector3();
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = parts.map((o) => {
  const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, N = new Matrix3().getNormalMatrix(o.matrixWorld), scale = (Math.max(size.x, size.y, size.z) * k) / 32000;
  const pos = new Int16Array(p.count * 3), nor = new Int8Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.set([(v.x - mid.x) * k, (v.y - box.min.y) * k, (v.z - mid.z) * k].map((x) => Math.round(x / scale)), i * 3);
    v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); nor.set([v.x, v.y, v.z].map((x) => Math.round(x * 127)), i * 3);
  }
  console.log(o.name, p.count, 'vertices', g.index.count / 3, 'triangles');
  return { name: o.name, scale, pos: b64(pos), nor: b64(nor), idx: b64(Uint32Array.from(g.index.array)) };
});
await mkdir(dirname(to), { recursive: true }); await writeFile(to, JSON.stringify(out));
console.log(to, 'size', size.multiplyScalar(k).toArray().map((x) => x.toFixed(1)).join(' x '));
