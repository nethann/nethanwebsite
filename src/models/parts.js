import * as THREE from 'three';

export const std = (color, roughness = 0.5, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const metal = {
  steel: () => std(0xb9bdc2, 0.28, 1),
  dark: () => std(0x6a6f78, 0.36, 1),
  black: () => std(0x24262a, 0.42, 0.75),
  brass: () => std(0xc79a4b, 0.3, 1),
  chrome: () => std(0xe6e8ea, 0.1, 1),
};

export const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
/** Cylinder along z by default, since most parts here face the viewer. */
export const cyl = (r, d, m, x = 0, y = 0, z = 0, { r2 = r, seg = 40, axis = 'z' } = {}) => {
  const g = new THREE.CylinderGeometry(r, r2, d, seg);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  return mesh(g, m, x, y, z);
};
export function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0)
    .lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2)
    .lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
    .lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export const extrude = (shape, depth, bevel = 0.01, seg = 3, curve = 24) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, bevel);
  return g;
};
export const slab = (w, h, d, r, m, x, y, z, bevel = 0.01) => mesh(extrude(roundRect(w, h, r), d, bevel), m, x, y, z);
export const tube = (pts, r, m, seg = 48) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8), m);
/** Map a flat shape's texture across a rectangle in its own plane. */
export function planarUV(g, x0, y0, x1, y1) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0));
  return g;
}
