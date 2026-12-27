import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { track } from '../core/math.js';
import { me } from './config';
import { film, INSIDE } from './film';
import { picture } from './materials';
import { settings } from './quality';
import { HALL, type Frame } from './shots';

export const FOV = 40;
const tan = Math.tan((FOV * Math.PI) / 360);
/** Distance at which a picture just covers the view. */
export const cover = (w: number, h: number, aspect: number) => Math.min(h / 2 / tan, w / 2 / (tan * aspect)) * 0.985;
/** Size of the print, and the part of it that the monitor shows. */
const H = 6, W = H * me.ratio, STRIP = (W * 9) / 16;
/** How far above its middle the picture is framed, as a share of its height, when `seen` of that height is in view. */
export const raise = (seen: number) => Math.min(0.5 - me.eyes, Math.max(0, (1 - seen) / 2));

/**
 * Out of the lens the portrait fills the view. The camera backs away until it hangs beside the
 * introduction, drifts a little, and goes in again until it fills the monitor's screen.
 */
export function portraitCamera() {
  let was = 0, k: (t: number) => number[];
  return (t: number, aspect: number): Frame => {
    if (was !== aspect) {
      was = aspect; const [a, b] = INSIDE, tall = THREE.MathUtils.clamp((1.35 - aspect) / 0.6, 0, 1), mix = THREE.MathUtils.lerp;
      const d0 = cover(W, H, aspect), d1 = cover(W, STRIP, aspect), y0 = raise((2 * d0 * tan) / H) * H, y1 = (0.5 - me.eyes) * H;
      // Room for the words: beside the print on a wide screen, below it on a tall one.
      const d = H / 2 / tan / mix(0.98, 0.6, tall), half = d * tan, x = -half * aspect * mix(0.4, 0, tall), y = half * mix(0.04, -0.3, tall);
      k = track([[a, [0, y0, d0, 0, y0]], [a + 2.6, [x + 1.1, y, d * 0.97, x, y]], [b - 2.6, [x - 0.9, y, d * 1.03, x, y]], [b, [0, y1, d1, 0, y1]]] as never) as never;
    }
    const v = k(t);
    return { pos: [v[0] + HALL.x, v[1] + HALL.y, v[2]], at: [v[3] + HALL.x, v[4] + HALL.y, 0], fov: FOV, shift: [0, 0], focus: [HALL.x, HALL.y, 0], blur: 0 };
  };
}

/** The portrait behind the lens: one large print in the dark, with its reflection on the floor. */
export function Portrait() {
  const root = useRef<THREE.Group>(null!);
  const map = useMemo(() => picture(`${me.film}-${settings.size}.jpg`, { flip: true }), []);
  useFrame(() => { root.current.visible = film.t >= INSIDE[0] && film.t < INSIDE[1]; });
  return (
    <group ref={root} position={HALL} userData={{ noReflect: true }}>
      <mesh><planeGeometry args={[W, H]} /><meshBasicMaterial map={map} color="#e6e6e6" /></mesh>
      <mesh position={[0, -H - 0.12, 0]} scale-y={-1}>
        <planeGeometry args={[W, H]} />
        <shaderMaterial side={THREE.DoubleSide} transparent uniforms={{ map: { value: map } }}
          vertexShader="varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader={`uniform sampler2D map; varying vec2 q; void main(){ vec3 c = vec3(0.); for (int i = -3; i <= 3; i++) for (int j = -1; j <= 1; j++) c += texture2D(map, q + vec2(float(i) * .006, float(j) * .008) * (1. + q.y * 3.)).rgb; gl_FragColor = vec4(c / 21. * .2 * pow(1. - q.y, 2.2), 1.); }`} />
      </mesh>
    </group>
  );
}
