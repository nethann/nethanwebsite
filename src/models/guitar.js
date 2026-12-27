import * as THREE from 'three';
import { std, metal, mesh, box, cyl, extrude, planarUV, tube } from './parts.js';
import { texture, canvasTexture, loadImage } from '../core/stage.js';

/* One unit is four inches, so the proportions are those of a real grand
   auditorium cutaway: 25.5 inch scale, 14 frets clear, 4 inch sound hole.
   The sound hole sits at the origin and the strings run along y. */
const SCALE = 6.375, NUT = 4.985, SADDLE = NUT - SCALE, JOIN = 1.45;
export const fretY = (n) => SADDLE + SCALE / 2 ** (n / 12);

const bodyPath = (s) => {
  s.moveTo(-0.3, 1.45);
  s.bezierCurveTo(-0.8, 1.52, -1.42, 1.25, -1.42, 0.5);
  s.bezierCurveTo(-1.42, 0.05, -1.19, -0.02, -1.19, -0.42);
  s.bezierCurveTo(-1.19, -0.98, -2, -1.1, -2, -2.12);
  s.bezierCurveTo(-2, -3.1, -1.1, -3.55, 0, -3.55);
  s.bezierCurveTo(1.1, -3.55, 2, -3.1, 2, -2.12);
  s.bezierCurveTo(2, -1.1, 1.19, -0.98, 1.19, -0.42);
  s.bezierCurveTo(1.19, -0.02, 1.4, 0.05, 1.4, 0.5);
  s.bezierCurveTo(1.4, 0.82, 1.22, 0.98, 1.02, 0.95);
  s.bezierCurveTo(0.76, 0.91, 0.72, 0.72, 0.52, 0.8);
  s.bezierCurveTo(0.34, 0.88, 0.3, 1.1, 0.3, 1.45);
  s.lineTo(-0.3, 1.45);
  return s;
};
const stratPath = (s) => {
  s.moveTo(-0.28, 0.62);
  s.bezierCurveTo(-0.34, 0.92, -0.52, 1.16, -0.78, 1.4);
  s.bezierCurveTo(-0.98, 1.58, -1.24, 1.5, -1.36, 1.2);
  s.bezierCurveTo(-1.52, 0.78, -1.44, 0.4, -1.26, 0.02);
  s.bezierCurveTo(-1.08, -0.38, -1.16, -0.72, -1.36, -1.1);
  s.bezierCurveTo(-1.66, -1.66, -1.62, -2.36, -1.14, -2.66);
  s.bezierCurveTo(-0.78, -2.9, -0.3, -2.92, 0.12, -2.88);
  s.bezierCurveTo(0.7, -2.84, 1.3, -2.76, 1.52, -2.24);
  s.bezierCurveTo(1.72, -1.76, 1.5, -1.3, 1.26, -0.92);
  s.bezierCurveTo(1.04, -0.56, 1.04, -0.28, 1.2, 0.08);
  s.bezierCurveTo(1.36, 0.44, 1.46, 0.74, 1.3, 1.0);
  s.bezierCurveTo(1.18, 1.18, 0.98, 1.18, 0.8, 1.02);
  s.bezierCurveTo(0.6, 0.84, 0.42, 0.72, 0.28, 0.56);
  s.lineTo(-0.28, 0.62);
  return s;
};

/** Paint a face: wood grain first, then a finish that darkens toward the edge. */
function finish(path, box4, paint) {
  const [x0, y0, x1, y1] = box4;
  return canvasTexture(1024, Math.round((1024 * (y1 - y0)) / (x1 - x0)), (g, w, h) => {
    const k = w / (x1 - x0);
    const outline = new Path2D();
    const pts = path(new THREE.Shape()).getPoints(24);
    pts.forEach((p, i) => outline[i ? 'lineTo' : 'moveTo']((p.x - x0) * k, h - (p.y - y0) * k));
    outline.closePath();
    paint(g, w, h, outline, k);
  });
}
const edge = (g, outline, k, steps) => {
  g.save();
  g.clip(outline);
  g.lineJoin = 'round';
  for (const [width, color] of steps) { g.lineWidth = width * k; g.strokeStyle = color; g.stroke(outline); }
  g.restore();
};

function wall(shape, depth, mat) {
  const pts = shape.getSpacedPoints(180), pos = [], uv = [], idx = [];
  let L = 0;
  pts.forEach((p, i) => {
    if (i) L += p.distanceTo(pts[i - 1]);
    pos.push(p.x, p.y, 0, p.x, p.y, -depth);
    uv.push(0, L / 4, 0.28, L / 4);
    if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(g, mat);
}

/* ---------- strings that really move --------------------------------------- */
const GAUGE = [0.0135, 0.0108, 0.0082, 0.0062, 0.0042, 0.0033];
function makeStrings(y0, z0, y1, z1, spread0, spread1) {
  const group = new THREE.Group();
  const strings = GAUGE.map((r, i) => {
    const u = { uAmp: { value: 0 }, uTime: { value: 0 } };
    const len = y1 - y0;
    const k = (i - 2.5) / 5;
    const g = new THREE.CylinderGeometry(r, r, len, 10, 90, true);
    g.translate(0, len / 2, 0);
    const wound = i < 4;
    const m = std(wound ? 0xd08a4e : 0xdfe2e4, wound ? 0.34 : 0.18, 1);
    if (wound) {
      m.bumpMap = canvasTexture(4, 16, (c) => { const a = c.createLinearGradient(0, 0, 0, 16); a.addColorStop(0, '#000'); a.addColorStop(0.5, '#fff'); a.addColorStop(1, '#000'); c.fillStyle = a; c.fillRect(0, 0, 4, 16); });
      m.bumpMap.wrapT = THREE.RepeatWrapping;
      m.bumpMap.repeat.set(1, len / (r * 0.72));
      m.bumpScale = 2;
    }
    const bend = (shader, blur) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = 'uniform float uAmp;uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        float s = position.y / ${len.toFixed(4)};
        float shape = sin(3.14159 * s) + .34 * sin(6.28318 * s + uTime * 3.) + .16 * sin(9.42477 * s);
        transformed.x += ${blur ? 'sign(uv.x - .5) * abs(shape) * uAmp' : `shape * uAmp * sin(uTime * ${(47 + i * 9).toFixed(1)})`};`);
    };
    m.onBeforeCompile = (s) => bend(s, false);
    m.customProgramCacheKey = () => 'string' + i;
    const s = mesh(g, m);
    s.frustumCulled = false;
    // The soft band your eye sees around a ringing string.
    const bg = new THREE.PlaneGeometry(0.0001, len, 1, 90);
    bg.translate(0, len / 2, 0);
    const bm = new THREE.MeshBasicMaterial({ color: 0xffc58a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    bm.onBeforeCompile = (sh) => { bend(sh, true); };
    bm.defines = { USE_UV: '' };
    bm.customProgramCacheKey = () => 'band' + i;
    const band = new THREE.Mesh(bg, bm);
    band.frustumCulled = false;
    const h = new THREE.Group();
    h.add(s, band);
    h.position.set(k * spread0, y0, z0);
    h.lookAt(k * spread1, y1, z1);
    h.rotateX(Math.PI / 2);
    group.add(h);
    return { u, band, amp: 0, x0: k * spread0, x1: k * spread1, hit(a) { this.amp = Math.min(0.05, this.amp + a); } };
  });
  group.userData.tick = (t, dt) => {
    for (const s of strings) {
      s.amp *= Math.exp(-dt * 1.5);
      if (s.amp < 0.0002) s.amp = 0;
      s.u.uAmp.value = s.amp;
      s.u.uTime.value = t % 1000;
      s.band.material.opacity = Math.min(0.34, s.amp * 14);
      s.band.visible = s.amp > 0.0005;
    }
  };
  group.userData.strings = strings;
  return group;
}

/* ---------- neck, shared by both guitars ------------------------------------ */
function makeNeck(g, { electric = false, low = 0.62 }) {
  const rosewood = std(0xffffff, 0.55, 0, { map: texture('tex/rosewood.jpg', { repeat: [0.35, 0.35] }) });
  const nickel = metal.steel();
  const wood = electric ? std(0xd8a566, 0.35) : std(0x6b3b20, 0.4);
  const wAt = (y) => 0.215 + ((NUT - y) / (NUT - JOIN)) * 0.055;
  const board = new THREE.Shape();
  board.moveTo(-wAt(low), low).lineTo(wAt(low), low).lineTo(wAt(NUT), NUT).lineTo(-wAt(NUT), NUT);
  g.add(mesh(extrude(board, 0.075, 0.008), rosewood, 0, 0, 0.012));
  for (let n = 1; fretY(n) > low + 0.04; n++) {
    const y = fretY(n);
    g.add(cyl(0.0105, wAt(y) * 1.98, nickel, 0, y, 0.088, { axis: 'x', seg: 10 }));
    const mid = (y + fretY(n - 1)) / 2, pearl = std(0xe9e4d8, 0.25, 0.1);
    const dot = (x) => g.add(cyl(0.026, 0.004, pearl, x, mid, 0.0875, { seg: 24 }));
    if ([3, 5, 7, 9, 15, 17, 19].includes(n)) dot(0);
    if (n === 12) { dot(-0.1); dot(0.1); }
  }
  // Rounded back of the neck.
  const back = new THREE.CylinderGeometry(wAt(NUT), wAt(JOIN), NUT - JOIN + 0.1, 28, 1, false, Math.PI / 2, Math.PI);
  const nk = mesh(back, wood, 0, (NUT + JOIN) / 2, 0.015);
  nk.scale.z = 0.72;
  g.add(nk);
  g.add(box(0.44, 0.045, 0.1, std(0xefe9da, 0.4), 0, NUT + 0.02, 0.06));

  const head = new THREE.Group();
  head.position.set(0, NUT + 0.03, 0);
  const s = new THREE.Shape();
  if (electric) {
    s.moveTo(-0.215, 0).bezierCurveTo(-0.22, 0.2, -0.36, 0.26, -0.33, 0.45);
    s.lineTo(-0.3, 1.5);
    s.bezierCurveTo(-0.28, 1.85, 0.2, 1.95, 0.3, 1.66);
    s.bezierCurveTo(0.36, 1.45, 0.16, 1.42, 0.2, 1.2);
    s.bezierCurveTo(0.24, 0.9, 0.3, 0.3, 0.215, 0);
  } else {
    s.moveTo(-0.215, 0).lineTo(-0.36, 0.3).lineTo(-0.31, 1.52).bezierCurveTo(-0.2, 1.62, -0.1, 1.55, 0, 1.6);
    s.bezierCurveTo(0.1, 1.55, 0.2, 1.62, 0.31, 1.52).lineTo(0.36, 0.3).lineTo(0.215, 0);
  }
  head.add(mesh(extrude(s, 0.15, 0.018), electric ? wood : rosewood, 0, 0, -0.1));
  const posts = [];
  for (let i = 0; i < 6; i++) {
    const side = electric ? -1 : i < 3 ? -1 : 1;
    const px = electric ? -0.2 : side * 0.21;
    const py = electric ? 0.4 + i * 0.23 : 0.42 + (i < 3 ? i : 5 - i) * 0.42;
    head.add(cyl(0.062, 0.02, metal.chrome(), px, py, 0.055), cyl(0.034, 0.16, metal.chrome(), px, py, 0.1));
    head.add(cyl(0.02, 0.24, metal.chrome(), px + side * 0.17, py, -0.02, { axis: 'x', seg: 12 }));
    const b = mesh(new THREE.SphereGeometry(0.085, 20, 14), metal.chrome(), px + side * 0.31, py, -0.02);
    b.scale.set(0.75, 1, 0.42);
    head.add(b);
    posts.push([px, py]);
  }
  if (!electric) head.rotation.x = -0.21;
  g.add(head);
  head.updateMatrix();
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Vector3(((i - 2.5) / 5) * 0.34, NUT + 0.03, 0.112);
    const b = new THREE.Vector3(posts[i][0], posts[i][1], 0.13).applyMatrix4(head.matrix);
    const c = new THREE.LineCurve3(a, b);
    g.add(mesh(new THREE.TubeGeometry(c, 1, GAUGE[i], 6), std(i < 4 ? 0xd08a4e : 0xdfe2e4, 0.3, 1)));
  }
}

/** Koa grand auditorium with a cutaway, after the Taylor 224ce-K. */
export function makeGuitar({ hollow = true } = {}) {
  const g = new THREE.Group();
  const B = [-2.05, -3.6, 2.05, 1.5];
  const top = bodyPath(new THREE.Shape());
  const hole = new THREE.Path().absarc(0, 0, 0.5, 0, Math.PI * 2, true);
  if (hollow) top.holes.push(hole);
  const map = finish(bodyPath, B, (c, w, h, o, k) => {
    c.fillStyle = '#7a4526'; c.fillRect(0, 0, w, h);
    edge(c, o, k, [[1, 'rgba(20,6,2,.4)']]);
  });
  loadImage('tex/koa.jpg').then((im) => im && map.redraw((c, w, h) => {
    const outline = new Path2D();
    const k = w / (B[2] - B[0]);
    bodyPath(new THREE.Shape()).getPoints(24).forEach((p, i) => outline[i ? 'lineTo' : 'moveTo']((p.x - B[0]) * k, h - (p.y - B[1]) * k));
    outline.closePath();
    // Two bookmatched halves, mirrored on the centre seam.
    c.drawImage(im, 0, 0, w / 2, h);
    c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, w / 2, h); c.restore();
    c.fillStyle = 'rgba(20,6,2,.5)'; c.fillRect(w / 2 - 0.6, 0, 1.2, h);
    edge(c, outline, k, Array.from({ length: 16 }, (_, i) => [1.25 - i * 0.075, 'rgba(22,6,2,.085)']));
  }));
  const lacquer = new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07 });
  const side = new THREE.MeshPhysicalMaterial({ map: texture('tex/koa.jpg', { repeat: [1, 1] }), color: 0x9a7460, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  const topG = planarUV(new THREE.ShapeGeometry(top, 40), ...B);
  const face = mesh(topG, lacquer);
  g.add(face);
  // Thickness of the soundboard at the hole, and the dark box behind it.
  if (hollow) g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.045, 64, 1, true).rotateX(Math.PI / 2), std(0xb98a5c, 0.7, 0, { side: THREE.DoubleSide }), 0, 0, -0.022));
  g.add(wall(bodyPath(new THREE.Shape()), 1.1, side));
  const back = mesh(new THREE.ShapeGeometry(bodyPath(new THREE.Shape()), 40), std(0x4a2a18, 0.8, 0, { side: THREE.DoubleSide }), 0, 0, -1.1);
  g.add(back);
  const outline = bodyPath(new THREE.Shape()).getSpacedPoints(220).map((p) => new THREE.Vector3(p.x, p.y, 0));
  const curve = new THREE.CatmullRomCurve3(outline, false);
  g.add(mesh(new THREE.TubeGeometry(curve, 440, 0.03, 8), std(0xe8dcc0, 0.35), 0, 0, -0.012));
  g.add(mesh(new THREE.TubeGeometry(curve, 440, 0.012, 6), std(0x140b08, 0.4), 0, 0, 0.012));

  // Rosette.
  const ring = (a, b, m, z = 0.002) => { const r = mesh(new THREE.RingGeometry(a, b, 96), m, 0, 0, z); r.castShadow = false; g.add(r); };
  const ink = std(0x120a08, 0.35), cream = std(0xe9dcc0, 0.35);
  ring(0.545, 0.56, cream); ring(0.56, 0.665, ink); ring(0.665, 0.68, cream);
  const shell = std(0xbfe0dc, 0.18, 0.55);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2, s = mesh(new THREE.CircleGeometry(0.03, 4), shell, Math.cos(a) * 0.612, Math.sin(a) * 0.612, 0.004);
    s.rotation.z = a; s.castShadow = false; s.scale.set(1.1, 0.72, 1); g.add(s);
  }

  // Pickguard.
  const pg = new THREE.Shape();
  pg.moveTo(0.3, 0.44).absarc(0, 0, 0.535, 0.97, -1.35, true);
  pg.bezierCurveTo(0.2, -0.95, 0.5, -1.35, 0.8, -1.2).bezierCurveTo(1.05, -1.05, 0.85, -0.6, 0.86, -0.2).bezierCurveTo(0.86, 0.15, 0.6, 0.4, 0.3, 0.44);
  g.add(mesh(extrude(pg, 0.014, 0.004, 2, 40), new THREE.MeshPhysicalMaterial({ color: 0x180b07, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 }), 0, 0, 0.004));

  // Bridge.
  const br = new THREE.Shape();
  br.moveTo(-0.76, -0.13).lineTo(-0.3, -0.17).lineTo(0.3, -0.17).lineTo(0.76, -0.13).bezierCurveTo(0.82, -0.05, 0.82, 0.05, 0.76, 0.1).lineTo(0.3, 0.13).lineTo(-0.3, 0.13).lineTo(-0.76, 0.1).bezierCurveTo(-0.82, 0.05, -0.82, -0.05, -0.76, -0.13);
  const rw = std(0xffffff, 0.5, 0, { map: texture('tex/rosewood.jpg', { repeat: [0.8, 0.8] }) });
  g.add(mesh(extrude(br, 0.095, 0.02, 4), rw, 0, SADDLE - 0.06, 0));
  const sd = box(0.7, 0.032, 0.09, std(0xf1ead9, 0.35), 0, SADDLE, 0.12); sd.rotation.z = -0.03; g.add(sd);
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.03, 16, 12), std(0xefe8d6, 0.3), ((i - 2.5) / 5) * 0.54, SADDLE - 0.12, 0.1));
  // Heel.
  const hs = new THREE.Shape(); // profile seen from the side: y up the neck, x into the body
  hs.moveTo(0, -0.3).lineTo(0.92, -0.3).lineTo(0.92, 0.06).bezierCurveTo(0.6, 0.08, 0.26, 0.12, 0.16, 0.5).lineTo(0, 0.5);
  const heel = mesh(extrude(hs, 0.4, 0.05, 5), std(0x6b3b20, 0.4), 0.2, JOIN - 0.02, 0);
  heel.rotation.y = Math.PI / 2; heel.position.set(-0.2, JOIN - 0.02, 0); g.add(heel);

  makeNeck(g, { low: 0.62 });
  const st = makeStrings(SADDLE, 0.168, NUT + 0.02, 0.114, 0.54, 0.34);
  g.add(st);
  g.userData = { strings: st.userData.strings, tick: st.userData.tick, face };
  return g;
}

/** Three-tone sunburst solid body, after the Stratocaster in the recordings. */
export function makeElectric() {
  const g = new THREE.Group();
  const B = [-1.7, -3, 1.7, 1.95];
  const map = finish(stratPath, B, (c, w, h, o, k) => {
    const r = c.createRadialGradient(w / 2, h * 0.62, 20, w / 2, h * 0.62, h * 0.52);
    r.addColorStop(0, '#d98a2b'); r.addColorStop(0.55, '#a2380f'); r.addColorStop(1, '#2a0a06');
    c.fillStyle = r; c.fillRect(0, 0, w, h);
    edge(c, o, k, Array.from({ length: 14 }, (_, i) => [0.95 - i * 0.06, 'rgba(12,4,3,.13)']));
  });
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x120706, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const geo = new THREE.ExtrudeGeometry(stratPath(new THREE.Shape()), { depth: 0.24, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.1, bevelOffset: -0.09, bevelSegments: 7, curveSegments: 30 });
  planarUV(geo, ...B);
  g.add(mesh(geo, [m, dark], 0, 0, -0.36));
  const plate = new THREE.Shape();
  plate.moveTo(-0.27, 0.62).bezierCurveTo(-0.4, 0.98, -0.66, 1.14, -0.78, 0.98);
  plate.bezierCurveTo(-0.9, 0.72, -0.62, 0.42, -0.62, 0.02).bezierCurveTo(-0.62, -0.3, -0.56, -0.6, -0.54, -1.2);
  plate.lineTo(0.46, -1.2).bezierCurveTo(0.56, -1.62, 0.66, -2.2, 0.96, -2.3).bezierCurveTo(1.26, -2.34, 1.3, -1.96, 1.2, -1.62);
  plate.bezierCurveTo(1.08, -1.2, 0.82, -0.8, 0.8, -0.34).bezierCurveTo(0.8, 0.0, 1.06, 0.36, 1.06, 0.7);
  plate.bezierCurveTo(1.02, 0.94, 0.86, 0.86, 0.7, 0.74).bezierCurveTo(0.52, 0.6, 0.4, 0.56, 0.27, 0.5).lineTo(-0.27, 0.62);
  g.add(mesh(extrude(plate, 0.02, 0.005, 2, 30), std(0xe9e4d6, 0.35), 0, 0, -0.02));
  const cream = std(0xf0eadb, 0.35);
  for (const [y, rot] of [[0.28, 0], [-0.42, 0], [-1.02, 0.2]]) {
    const p = new THREE.Group();
    const cap = new THREE.Shape(); cap.absarc(-0.28, 0, 0.09, Math.PI / 2, Math.PI * 1.5).absarc(0.28, 0, 0.09, -Math.PI / 2, Math.PI / 2);
    p.add(mesh(extrude(cap, 0.07, 0.014), cream));
    for (let i = 0; i < 6; i++) p.add(cyl(0.022, 0.012, metal.steel(), ((i - 2.5) / 5) * 0.48, 0, 0.074, { seg: 16 }));
    p.position.set(0, y, 0); p.rotation.z = rot; g.add(p);
  }
  for (const [x, y] of [[0.62, -1.3], [0.86, -1.62], [1.08, -1.95]]) g.add(cyl(0.1, 0.13, cream, x, y, 0.06, { r2: 0.125 }), cyl(0.07, 0.02, cream, x, y, 0.13));
  g.add(box(0.86, 0.34, 0.05, metal.chrome(), 0, SADDLE - 0.14, 0.03));
  for (let i = 0; i < 6; i++) g.add(box(0.095, 0.26, 0.06, metal.steel(), ((i - 2.5) / 5) * 0.54, SADDLE - 0.1, 0.08));
  g.add(tube([[0.4, SADDLE - 0.1, 0.06], [0.62, SADDLE - 0.1, 0.26], [0.7, SADDLE - 0.55, 0.36], [0.66, SADDLE - 1.0, 0.34]], 0.022, metal.chrome()));
  makeNeck(g, { electric: true, low: 0.55 });
  const st = makeStrings(SADDLE, 0.13, NUT + 0.02, 0.114, 0.54, 0.34);
  g.add(st);
  g.userData = { strings: st.userData.strings, tick: st.userData.tick };
  return g;
}
