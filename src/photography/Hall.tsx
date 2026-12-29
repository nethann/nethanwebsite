import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { floorAt } from './compose';
import { gallery } from './state';

/** The room itself: a dark polished floor, a warm haze low in the distance and a little dust. */
export function Hall({ dust }: { dust: number }) {
  const size = useThree((s) => s.size), FLOOR = floorAt(size.width, size.height);
  const floor = useRef<THREE.Mesh>(null!), haze = useRef<THREE.Mesh>(null!), motes = useRef<THREE.ShaderMaterial>(null!);
  const points = useMemo(() => {
    const p: number[] = [], k: number[] = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < dust; i++) { p.push((r() - 0.5) * 16, -3.4 + r() * 7, -2 - r() * 18); k.push(r()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); return g;
  }, [dust]);
  useFrame(({ camera, clock }) => {
    floor.current.position.z = camera.position.z - 40; floor.current.position.x = camera.position.x;
    haze.current.position.set(camera.position.x, 0, camera.position.z - 58);
    (haze.current.material as THREE.ShaderMaterial).uniforms.uOn.value = gallery.awake;
    motes.current.uniforms.uT.value = clock.elapsedTime; motes.current.uniforms.uOn.value = gallery.awake;
  });
  return (
    <>
      <mesh ref={haze} raycast={() => null} renderOrder={-3}>
        <planeGeometry args={[150, 80]} />
        <shaderMaterial depthWrite={false} uniforms={{ uOn: { value: 0 } }} vertexShader="varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader={`uniform float uOn; varying vec2 q; void main(){ float a = exp(-pow(abs(q.y + .02) * 4.6, 1.5)) * exp(-q.x * q.x * 3.2); gl_FragColor = vec4(mix(vec3(.0035,.0036,.004), vec3(.024,.0195,.016), a * (.3 + .7 * uOn)), 1.);
#include <colorspace_fragment>
}`} />
      </mesh>
      <mesh ref={floor} position-y={FLOOR} rotation-x={-Math.PI / 2} raycast={() => null} renderOrder={-2}>
        <planeGeometry args={[150, 100]} />
        <shaderMaterial transparent depthWrite={false} vertexShader="varying vec3 w; void main(){ vec4 m = modelMatrix * vec4(position, 1.); w = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }"
          fragmentShader={`varying vec3 w; void main(){ float d = distance(w, cameraPosition); gl_FragColor = vec4(vec3(.0058,.0055,.0054), 1. - smoothstep(20., 56., d));
#include <colorspace_fragment>
}`} />
      </mesh>
      <points geometry={points} raycast={() => null} frustumCulled={false} renderOrder={4}>
        <shaderMaterial ref={motes} transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uT: { value: 0 }, uOn: { value: 0 } }}
          vertexShader="attribute float k; uniform float uT; varying float a; void main(){ vec3 p = position; p.y += sin(uT * .13 + k * 40.) * .4; p.x += sin(uT * .09 + k * 70.) * .5; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(9. * (.5 + k) / -m.z, 1., 5.); a = smoothstep(22., 6., -m.z) * smoothstep(.8, 2.5, -m.z) * (.4 + .6 * k); }"
          fragmentShader="uniform float uOn; varying float a; void main(){ gl_FragColor = vec4(vec3(1., .82, .62) * .2 * a * uOn * smoothstep(.5, .1, length(gl_PointCoord - .5)), 1.); }" />
      </points>
    </>
  );
}
