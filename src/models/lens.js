import * as THREE from 'three';
import { std, metal, mesh, cyl } from './parts.js';
import { canvasTexture } from '../core/stage.js';

/** Text set around a ring, drawn flat for a RingGeometry-like disc. */
const ringText = (text, { ink = '#e8e6e0', bg = '#0c0d0f', r = 452, font = '600 40px "Archivo Variable"', spread = 1 }) =>
  canvasTexture(1024, 1024, (g, w) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, w);
    g.fillStyle = ink; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = text.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 * spread - Math.PI / 2;
      g.save(); g.translate(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(text[i], 0, 0); g.restore();
    }
  });

const lathe = (pts, m, seg = 96) => {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, m);
};
const shell = (rIn, rOut, z0, z1, m, c = 0.015) => lathe([[rIn, z0], [rOut - c, z0], [rOut, z0 + c], [rOut, z1 - c], [rOut - c, z1], [rIn, z1], [rIn, z0]], m);

function knurl(r, z0, z1, n, depth, m) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, d = (Math.PI * 2) / n;
    for (const [f, rr] of [[0, r - depth], [0.18, r], [0.62, r], [0.8, r - depth]]) {
      const x = Math.cos(a + d * f) * rr, y = Math.sin(a + d * f) * rr;
      i || f ? s.lineTo(x, y) : s.moveTo(x, y);
    }
  }
  s.holes.push(new THREE.Path().absarc(0, 0, r - depth - 0.05, 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 48 });
  return mesh(g, m, 0, 0, z0);
}

/** Convex glass, coated like a camera lens. */
function glass(r, z, bulge, tint) {
  const pts = [];
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * r; pts.push([a, bulge * (1 - (a / r) ** 2)]); }
  for (let i = 18; i >= 0; i--) { const a = (i / 18) * r; pts.push([a, -0.04 - bulge * 0.5 * (1 - (a / r) ** 2)]); }
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.16, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, envMapIntensity: 2.2, depthWrite: false });
  const o = lathe(pts, m, 64);
  o.position.z = z;
  o.castShadow = false;
  o.renderOrder = 5;
  return o;
}

/** The iris: nine blades, drawn in the disc's own plane so it can open fully. */
function iris(r) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uOpen: { value: 0.4 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy/' + r.toFixed(3) + ';gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec2 p; uniform float uOpen;
      const float N=9., TAU=6.2831853;
      void main(){
        float rad=length(p); if(rad>1.) discard;
        float o=mix(.0,1.02,uOpen), twist=uOpen*1.9;
        float a=atan(p.y,p.x)+twist, w=TAU/N;
        // Which straight blade edge is nearest: that edge bounds the opening.
        float d=-9., id=0., second=-9.;
        for(float i=0.;i<N;i++){ float t=i*w-twist; float e=dot(p,vec2(cos(t),sin(t))); if(e>d){second=d;d=e;id=i;}else if(e>second)second=e; }
        float hole=o*.96; float px=fwidth(d);
        float alpha=smoothstep(hole-px,hole+px,d);
        if(alpha<.01) discard;
        float t=id*w-twist;
        float along=dot(p,vec2(-sin(t),cos(t)));
        float sheen=.5+.5*sin(t*2.+along*1.6+.7);
        vec3 c=mix(vec3(.018,.02,.024),vec3(.2,.21,.225),pow(sheen,3.));
        c*=.7+.5*smoothstep(.0,.35,d-hole);
        c+=vec3(.55)*(1.-smoothstep(0.,.014,d-hole));
        c*=smoothstep(0.,.03,d-second)*.55+.45;
        c*=1.-smoothstep(.9,1.,rad)*.7;
        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 96), mat);
  o.renderOrder = 2;
  return o;
}

/** A 50mm prime, outer radius 1, looking down +z. Every ring can come apart along the axis. */
export function makeLens() {
  const g = new THREE.Group();
  const black = metal.black(), rubber = std(0x17181a, 0.85), steel = metal.steel();
  const part = (name, z, ...objs) => { const p = new THREE.Group(); p.add(...objs); p.userData = { name, z }; g.add(p); return p; };

  const mount = part('Mount', -3.2, shell(0.62, 0.86, -0.72, -0.6, metal.chrome()), shell(0.62, 0.72, -0.86, -0.72, metal.chrome()));
  const rear = part('Rear glass', -2.4, glass(0.58, -0.5, 0.12, 0x9fd0ff), shell(0.58, 0.66, -0.58, -0.4, black));
  const barrel = part('Barrel', -1.5, shell(0.7, 0.96, -0.6, -0.24, black), shell(0.8, 0.975, -0.27, -0.24, steel));
  const scale = canvasTexture(2048, 96, (c, w, h) => {
    c.fillStyle = '#0f1013'; c.fillRect(0, 0, w, h);
    c.font = '600 46px "Archivo Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['22', '16', '11', '8', '5.6', '4', '2.8', '1.8'].forEach((s, i) => { for (const o of [0, 1024]) { c.fillStyle = s === '1.8' ? '#ffb27a' : '#dfe0e2'; c.fillText(s, 80 + i * 112 + o, h / 2 + 2); } });
  });
  scale.wrapS = THREE.RepeatWrapping;
  const sg = new THREE.CylinderGeometry(0.952, 0.952, 0.2, 96, 1, true); sg.rotateX(Math.PI / 2);
  const stops = part('Aperture ring', -0.8, shell(0.78, 0.945, -0.22, 0.0, black), mesh(sg, std(0xffffff, 0.5, 0.3, { map: scale }), 0, 0, -0.11), knurl(1.0, -0.035, 0.035, 72, 0.03, steel));
  const blades = iris(0.72);
  const irisPart = part('Iris', 0, blades, shell(0.7, 0.8, -0.03, 0.03, metal.dark()));
  const mid = part('Element group', 0.9, glass(0.68, 0.16, 0.14, 0xffc9a0), shell(0.68, 0.76, 0.08, 0.2, steel));
  const focus = part('Focus ring', 1.7, knurl(1.0, 0.05, 0.42, 96, 0.035, rubber), shell(0.84, 0.95, 0.03, 0.45, black));
  const front = part('Front glass', 2.7, glass(0.76, 0.5, 0.2, 0xb7a4ff), shell(0.76, 0.84, 0.36, 0.52, black));
  const label = ringText('NETHAN NAGENDRAN  50MM  F/1.8  ', { r: 440, font: '600 46px "Archivo Variable"' });
  const lg = new THREE.RingGeometry(0.77, 0.955, 96);
  const bezel = part('Bezel', 3.5, shell(0.92, 1.0, 0.44, 0.64, black), mesh(lg, std(0xffffff, 0.55, 0.2, { map: label }), 0, 0, 0.565), shell(0.985, 1.004, 0.43, 0.445, std(0xff7a3c, 0.4, 0.4)));
  bezel.children[1].castShadow = false;

  const parts = [mount, rear, barrel, stops, irisPart, mid, focus, front, bezel];
  g.userData = {
    parts,
    explode(t) { for (const p of parts) p.position.z = p.userData.z * t; focus.rotation.z = t * 1.2; stops.rotation.z = -t * 0.8; },
    aperture(v) { blades.material.uniforms.uOpen.value = v; },
  };
  return g;
}
