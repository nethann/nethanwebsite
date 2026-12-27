import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { film } from './film';
import { settings } from './quality';

/** Sound leaving the strings: a sheaf of fine lines that crosses the room to the camera. */
const PATH = new THREE.CatmullRomCurve3([[0.9, 9.4, -4.3], [0.9, 6.4, -4.3], [1.1, 4.4, -4.0], [2.2, 3.3, -1.6], [4.0, 3.6, 1.4], [6.6, 3.4, 1.0], [8.4, 2.0, 1.6], [9.4, 1.35, 3.6]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, 'centripetal');
const STEPS = 320;

export function Waves() {
  const mat = useRef<THREE.ShaderMaterial>(null!), mesh = useRef<THREE.Mesh>(null!);
  const size = useThree((s) => s.size);
  const geometry = useMemo(() => {
    const n = settings.waves, P: number[] = [], T: number[] = [], N: number[] = [], A: number[] = [], I: number[] = [];
    const at = PATH.getSpacedPoints(STEPS), up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), b = new THREE.Vector3();
    const tan = at.map((_, i) => t.subVectors(at[Math.min(STEPS, i + 1)], at[Math.max(0, i - 1)]).normalize().clone());
    const nor: THREE.Vector3[] = []; let last = new THREE.Vector3(1, 0, 0);
    for (const v of tan) { last = last.clone().addScaledVector(v, -last.dot(v)).normalize(); nor.push(last); }
    void up; void b;
    for (let k = 0; k < n; k++) for (let i = 0; i <= STEPS; i++) for (const s of [-1, 1]) {
      const p = at[i], v = tan[i], m = nor[i]; P.push(p.x, p.y, p.z); T.push(v.x, v.y, v.z); N.push(m.x, m.y, m.z); A.push(i / STEPS, k / (n - 1), s);
    }
    for (let k = 0; k < n; k++) for (let i = 0; i < STEPS; i++) { const q = (k * (STEPS + 1) + i) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
    return g;
  }, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uFlow: { value: 0 }, uOn: { value: 0 }, uPx: { value: 0.002 } }), []);
  useFrame(({ clock }) => {
    const u = mat.current.uniforms;
    u.uTime.value = clock.elapsedTime; u.uFlow.value = film.flow; u.uOn.value = film.sound; u.uPx.value = 1.5 / size.height;
    mesh.current.visible = film.sound > 0.01;
  });
  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false} renderOrder={8} userData={{ noReflect: true }}>
      <shaderMaterial ref={mat} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} uniforms={uniforms}
        vertexShader={`
          attribute vec3 aT, aN, aA; uniform float uTime, uFlow, uPx; varying float vL, vS, vK, vH;
          void main(){
            float s = aA.x, k = aA.y - .5; vec3 b = cross(aT, aN);
            // Lines start as six strings and fan out into a sheet that turns as it travels.
            float open = smoothstep(.2, .55, s) ; float six = (floor(aA.y * 5.99) - 2.5) / 5.;
            float turn = s * 4.2 + .35 * sin(uTime * .12);
            vec3 across = aN * cos(turn * open) + b * sin(turn * open), off = cross(aT, across);
            float env = open * (1. - .45 * smoothstep(.7, 1., s)), ph = s * 46. - uTime * 2.6;
            float beat = .55 + .45 * sin(s * 9. - uTime * 1.1);
            float w = sin(ph + k * 2.4) * .30 * beat + sin(ph * 2.03 + k * 7.) * .1 + sin(ph * .37 - k * 4.) * .26;
            vec3 p = position + across * mix(six * .168, k * 1.9, open) + off * w * env * (1. - 1.1 * abs(k)) ;
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            vec4 c = projectionMatrix * mv, d = projectionMatrix * modelViewMatrix * vec4(p + aT * .02, 1.);
            vec2 dir = normalize(d.xy / d.w - c.xy / c.w + 1e-6); 
            float width = max(uPx, .006 / -mv.z * projectionMatrix[1][1]);
            c.xy += vec2(-dir.y, dir.x) * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.) * aA.z * width * c.w;
            gl_Position = c; vS = aA.z; vK = aA.y; vL = s; vH = w * beat; gl_Position.z -= .0004 * c.w;
          }`}
        fragmentShader={`
          uniform float uFlow, uOn, uTime; varying float vL, vS, vK, vH;
          void main(){
            float front = uFlow * 1.25 , a = smoothstep(front, front - .22, vL) * smoothstep(.12, .3, vL) * (1. - smoothstep(.86, 1., vL));
            a *= smoothstep(1., .2, abs(vS)) * (.35 + .65 * pow(1. - abs(vK - .5) * 2., .6));
            float pulse = .45 + .55 * pow(.5 + .5 * sin(vL * 21. - uTime * 2.2 + vK * 1.6), 3.);
            vec3 c = mix(vec3(.85, .3, .1), vec3(1.4, .82, .46), smoothstep(-.2, .35, vH) * .7 + pulse * .3);
            gl_FragColor = vec4(c * a * pulse * uOn * 1.15, 1.);
          }`} />
    </mesh>
  );
}
