import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { track } from '../core/math.js';
import { byId } from '../photography/photos';
import { pictures } from './config';
import { film, INSIDE } from './film';
import { picture } from './materials';
import { settings } from './quality';
import { HALL, type Frame } from './shots';

const R = (id: string) => byId[id].ratio;
/** Placement of each photograph: x, y, z, turn, height. Order follows config.pictures.gallery. */
const HANG = [[0, 0, 0, 0, 4], [6.6, 0.5, 1.6, -0.22, 5.4], [13.2, -0.5, -0.6, 0.12, 4.2], [18.6, 0.35, 2.2, -0.2, 5.2], [24.4, -0.3, 0.2, 0.16, 5.8], [31.6, 0.4, 1.8, -0.12, 4], [37.4, -0.2, -0.4, 0.2, 5.6], [45.5, 0, 0, 0, 5]];
export const FOV = 40;
const tan = Math.tan((FOV * Math.PI) / 360);
/** Distance at which a picture just covers the view. */
export const cover = (w: number, h: number, aspect: number) => Math.min(h / 2 / tan, w / 2 / (tan * aspect)) * 0.985;
const last = HANG.length - 1, W = (i: number) => (i === last ? (HANG[i][4] * 16) / 9 : HANG[i][4] * R(pictures.gallery[i]));

export function hallCamera() {
  let was = 0, k: (t: number) => number[];
  return (t: number, aspect: number): Frame => {
    if (was !== aspect) {
      was = aspect; const a = INSIDE[0], d0 = cover(W(0), HANG[0][4], aspect), d1 = cover(W(last), HANG[last][4], aspect), d = 8.6 * Math.max(1, Math.min(1.5, 0.9 / aspect)), x1 = HANG[last][0];
      k = track([[a, [0, 0, d0, 0, 0, 0]], [a + 1.4, [1.6, 0.05, d * 0.86, 1.2, 0, 0]], [a + 5.4, [20, 0.2, d + 0.8, 21.6, 0, 0]], [a + 8.6, [x1 - 5, 0.1, d * 0.98, x1 - 2.4, 0, 0]], [INSIDE[1], [x1, 0, d1, x1, 0, 0]]] as never) as never;
    }
    const v = k(t);
    return { pos: [v[0] + HALL.x, v[1] + HALL.y, v[2]], at: [v[3] + HALL.x, v[4] + HALL.y, v[5]], fov: FOV, shift: [0, 0], focus: [v[3], HALL.y, 0.6], blur: 0.35 };
  };
}

/** The photographs behind the lens: large prints in the dark, each with its own light. */
export function Gallery() {
  const root = useRef<THREE.Group>(null!), gl = useThree((s) => s.gl);
  void gl;
  const items = useMemo(() => pictures.gallery.map((id, i) => {
    const [x, y, z, r, h] = HANG[i], w = W(i);
    const big = i === 0 || i === last;
    const map = picture(`photos/${id}-${big ? settings.size : 'm'}.jpg`, { flip: true });
    if (i === last) { map.repeat.set(1, 0.84375); map.offset.set(0, 0.078125); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; }
    return { id, x, y, z, r, w, h, map };
  }), []);
  useFrame(() => { root.current.visible = film.t >= INSIDE[0] && film.t < INSIDE[1]; });
  return (
    <group ref={root} position={HALL} userData={{ noReflect: true }}>
      {items.map((p) => (
        <group key={p.id} position={[p.x, p.y, p.z]} rotation-y={p.r}>
          <mesh><planeGeometry args={[p.w, p.h]} /><meshBasicMaterial map={p.map} color="#e6e6e6" /></mesh>
          {/* Its reflection on the dark floor. */}
          <mesh position={[0, -p.h - 0.35, 0]} scale-y={-1}>
            <planeGeometry args={[p.w, p.h]} />
            <shaderMaterial side={THREE.DoubleSide} transparent uniforms={{ map: { value: p.map }, k: { value: p.map.repeat.y } }}
              vertexShader="varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
              fragmentShader={`uniform sampler2D map; varying vec2 q; void main(){ vec3 c = vec3(0.); for (int i = -3; i <= 3; i++) for (int j = -1; j <= 1; j++) c += texture2D(map, q + vec2(float(i) * .006, float(j) * .008) * (1. + q.y * 3.)).rgb; gl_FragColor = vec4(c / 21. * .16 * pow(1. - q.y, 2.2), 1.); }`} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
