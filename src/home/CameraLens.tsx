import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { makeLens } from '../models/lens.js';
import { me } from './config';
import { shadowTexture } from './Enclosure';
import { film } from './film';
import { litAll } from './light';
import { picture } from './materials';
import { settings } from './quality';
import { AXIS, IRIS, LENS, MOUNT } from './shots';

type L = THREE.Group & { userData: { explode(t: number): void; aperture(v: number): void } };

/** The lens on the EOS R7. It leaves the mount, opens along its axis and becomes the way in. */
export function CameraLens() {
  const glass = useMemo<THREE.Mesh[]>(() => [], []);
  const lens = useMemo(() => { const g = makeLens() as unknown as L; litAll(g);
    g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial; if (m?.iridescence) { m.color.lerp(new THREE.Color(0xffffff), 0.35); m.opacity = 0.1; m.envMapIntensity = 0.8; m.iridescence = 0.7; glass.push(o as THREE.Mesh); } });
    g.scale.setScalar(LENS); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), AXIS); return g; }, []);
  const home = useMemo(() => MOUNT.clone().addScaledVector(AXIS, 0.72 * LENS), []);
  const shade = useRef<THREE.Mesh>(null!), beam = useRef<THREE.ShaderMaterial>(null!), view = useRef<THREE.ShaderMaterial>(null!);
  const blob = useMemo(() => shadowTexture(0.56), []);
  const gl = useThree((s) => s.gl);
  // Behind the iris is the portrait, drawn as if the camera were already in front of it.
  const first = useMemo(() => picture(`${me.film}-${settings.size}.jpg`, { flip: true }), []);
  const u = useMemo(() => ({ map: { value: first }, uRes: { value: new THREE.Vector2(1, 1) }, uIn: { value: 0 }, uAspect: { value: me.ratio }, uEyes: { value: 0.5 - me.eyes } }), [first]);
  const portal = useMemo(() => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.72, 72), new THREE.ShaderMaterial({
      uniforms: u, vertexShader: 'varying vec2 p; void main(){ p = position.xy / .72; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 uRes; uniform float uIn, uAspect, uEyes; varying vec2 p;
        void main(){ vec2 s = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y; vec2 k = a > uAspect ? vec2(1., uAspect / a) : vec2(a / uAspect, 1.);
          vec2 q = (s - .5) * k + vec2(.5, .5 + min(uEyes, (1. - k.y) * .5)); vec2 inv = vec2(.5, .5 + uEyes) + p * vec2(.46, .46 * uAspect) * (1. + .08 * dot(p, p)); // while small, the face sits in the glass
          vec3 c = texture2D(map, mix(inv, q, uIn)).rgb; c *= mix(1. - .75 * smoothstep(.55, 1., length(p)), 1., uIn);
          gl_FragColor = vec4(c * .9, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.position.z = -0.06; m.renderOrder = 1; return m;
  }, [u]);
  useMemo(() => { lens.add(portal); }, [lens, portal]);
  const v = useMemo(() => new THREE.Vector2(), []);
  useFrame(() => {
    const l = film.lens;
    lens.position.lerpVectors(home, IRIS, l); lens.position.y += Math.sin(l * Math.PI) * 0.12;
    lens.userData.explode(film.glass); lens.userData.aperture(film.iris);
    // The glass clears as the camera passes through it.
    const clear = 1 - THREE.MathUtils.smoothstep(film.t, 72, 73.3);
    for (const g of glass) { (g.material as THREE.MeshPhysicalMaterial).opacity = 0.1 * clear; g.visible = clear > 0.01; }
    portal.visible = film.iris > 0.125 || l > 0.05;
    const t = THREE.MathUtils.clamp((film.t - 70.6) / 2.6, 0, 1); u.uIn.value = t * t * (3 - 2 * t);
    const rt = gl.getRenderTarget(); rt ? u.uRes.value.set(rt.width, rt.height) : u.uRes.value.copy(gl.getDrawingBufferSize(v));
    beam.current.uniforms.uOn.value = film.beam;
    shade.current.position.set(lens.position.x - 0.15, 0.0045, lens.position.z - 0.1);
    (shade.current.material as THREE.MeshBasicMaterial).opacity = 0.85 - 0.5 * l; shade.current.scale.set(1 + film.glass * 1.9, 1, 1);
  });
  void view;
  return (
    <>
      <primitive object={lens} />
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, -Math.PI / 2 + 0.4189]} renderOrder={1} userData={{ noReflect: true }}>
        <planeGeometry args={[1.5, 1.3]} />
        <meshBasicMaterial map={blob} transparent depthWrite={false} color="#000" toneMapped={false} />
      </mesh>
      <Beam mat={beam} />
    </>
  );
}

/** Light entering the front glass, bent by each element and split a little at the edges. */
function Beam({ mat }: { mat: React.RefObject<THREE.ShaderMaterial> }) {
  const g = useMemo(() => {
    // Ray heights along the axis: parallel in, focused through the iris.
    const z = [2.7, 1.14, 0.66, 0, -1.4], r = [0.26, 0.25, 0.17, 0.05, 0.2];
    const P: number[] = [], C: number[] = [], I: number[] = []; let n = 0;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      for (let c = 0; c < 3; c++) for (let s = 0; s < z.length; s++) {
        const spread = s < 1 ? 0 : (c - 1) * 0.007 * s, rr = r[s] + spread, w = 0.0028;
        for (const e of [-1, 1]) { P.push(Math.cos(a) * rr - Math.sin(a) * w * e, Math.sin(a) * rr + Math.cos(a) * w * e, z[s]); C.push(c, s / 4, e); }
        if (s < z.length - 1) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2;
      }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); return b;
  }, []);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), AXIS), []);
  const uniforms = useMemo(() => ({ uOn: { value: 0 } }), []);
  return (
    <mesh geometry={g} position={IRIS} quaternion={q} renderOrder={7} frustumCulled={false} userData={{ noReflect: true }}>
      <shaderMaterial ref={mat} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} uniforms={uniforms}
        vertexShader="attribute vec3 aC; varying vec3 c; void main(){ c = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
        fragmentShader={`uniform float uOn; varying vec3 c; void main(){ vec3 k = c.x < .5 ? vec3(1.,.25,.12) : c.x < 1.5 ? vec3(.3,1.,.4) : vec3(.18,.35,1.);
          float on = smoothstep(c.y, c.y + .25, uOn * 1.25); gl_FragColor = vec4(k * on * smoothstep(1., .1, abs(c.z)) * .36 * smoothstep(0., .25, c.y), 1.); }`} />
    </mesh>
  );
}
