import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { track } from '../core/math.js';
import { also, me } from './config';
import { film, INSIDE } from './film';
import { picture } from './materials';
import { settings } from './quality';
import { HALL, type Frame } from './shots';

export const FOV = 40;
const tan = Math.tan((FOV * Math.PI) / 360);
/** Distance at which a picture just covers the view. */
export const cover = (w: number, h: number, aspect: number) => Math.min(h / 2 / tan, w / 2 / (tan * aspect)) * 0.985;
/** Size of the large print. */
const H = 6, W = H * me.ratio;
/** The second print: smaller, a little nearer, and overlapping the edge of the first. The monitor shows a strip of it. */
const H2 = 3.9, W2 = H2 * also.ratio, STRIP = (W2 * 9) / 16, NEAR = 0.5, LAP = 0.3, RIGHT = W / 2 + W2 - LAP;
const tallness = (aspect: number) => THREE.MathUtils.clamp((1.35 - aspect) / 0.6, 0, 1);
/** Where the middle of the second print hangs. */
const second = (tall: number): [number, number] => [W / 2 + W2 / 2 - THREE.MathUtils.lerp(LAP, 0.75, tall), (H2 - H) / 2];
/** How far above its middle the picture is framed, as a share of its height, when `seen` of that height is in view. */
export const raise = (seen: number) => Math.min(0.5 - me.eyes, Math.max(0, (1 - seen) / 2));

/**
 * Out of the lens the portrait fills the view. The camera backs away until it and a smaller print hang
 * beside the introduction, drifts a little, and goes into the smaller one until it fills the monitor's screen.
 */
export function portraitCamera() {
  let was = 0, k: (t: number) => number[];
  return (t: number, aspect: number): Frame => {
    if (was !== aspect) {
      was = aspect; const [a, b] = INSIDE, tall = tallness(aspect), mix = THREE.MathUtils.lerp;
      const d0 = cover(W, H, aspect), d1 = NEAR + cover(W2, STRIP, aspect), y0 = raise((2 * d0 * tan) / H) * H;
      const [x1, low] = second(tall), y1 = low + (0.5 - also.eyes) * H2;
      // Room for the words: beside the print on a wide screen, below it on a tall one.
      const side = Math.max(H / 2 / tan / 0.8, 6.56 / (tan * aspect)), d = mix(side, H / 2 / tan / 0.5, tall), half = d * tan;
      const x = mix(RIGHT - half * aspect * 0.93, 1.35, tall), y = half * mix(0.02, -0.36, tall);
      k = track([[a, [0, y0, d0, 0, y0]], [a + 2.6, [x + 0.35, y, d * 0.98, x, y]], [b - 2.6, [x - 0.45, y, d * 1.02, x, y]], [b, [x1, y1, d1, x1, y1]]] as never) as never;
    }
    const v = k(t);
    return { pos: [v[0] + HALL.x, v[1] + HALL.y, v[2]], at: [v[3] + HALL.x, v[4] + HALL.y, 0], fov: FOV, shift: [0, 0], focus: [HALL.x, HALL.y, 0], blur: 0 };
  };
}

/** One print in the dark, with its reflection on the floor, which is level with the foot of the large one. */
function Print({ file, w, h, foot = 0.12 }: { file: string; w: number; h: number; foot?: number }) {
  const map = useMemo(() => picture(`${file}-${settings.size}.jpg`, { flip: true }), [file]);
  return (
    <>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} color="#e6e6e6" /></mesh>
      <mesh position={[0, -h - foot, 0]} scale-y={-1}>
        <planeGeometry args={[w, h]} />
        <shaderMaterial side={THREE.DoubleSide} transparent uniforms={{ map: { value: map } }}
          vertexShader="varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader={`uniform sampler2D map; varying vec2 q; void main(){ vec3 c = vec3(0.); for (int i = -3; i <= 3; i++) for (int j = -1; j <= 1; j++) c += texture2D(map, q + vec2(float(i) * .006, float(j) * .008) * (1. + q.y * 3.)).rgb; gl_FragColor = vec4(c / 21. * .2 * pow(1. - q.y, 2.2), 1.); }`} />
      </mesh>
    </>
  );
}

/** The two pictures of Nethan behind the lens. The film comes in through the large one and leaves through the small one. */
export function Portrait() {
  const root = useRef<THREE.Group>(null!), small = useRef<THREE.Group>(null!);
  useFrame(({ size }) => {
    root.current.visible = film.t >= INSIDE[0] && film.t < INSIDE[1];
    const tall = tallness(size.width / size.height);
    small.current.position.set(...second(tall), NEAR);
  });
  return (
    <group ref={root} position={HALL} userData={{ noReflect: true }}>
      <Print file={me.film} w={W} h={H} />
      <group ref={small}><Print file={also.film} w={W2} h={H2} /></group>
    </group>
  );
}
