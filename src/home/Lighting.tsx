import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lampGlow } from './Environment';
import { film } from './film';
import { setLight, TINT } from './light';
import { settings } from './quality';

const LAMP = [-5.07, 5.62, -3.22] as const;

/**
 * Live lights, one per baked group. They light what moves (the enclosure, guitar and lens)
 * and add highlights everywhere else. The lamp also throws the enclosure's own shadows.
 */
export function Lighting({ on }: { on: { value: number } }) {
  const lamp = useRef<THREE.SpotLight>(null!), amber = useRef<THREE.DirectionalLight>(null!), side = useRef<THREE.DirectionalLight>(null!), cool = useRef<THREE.DirectionalLight>(null!);
  const scene = useThree((s) => s.scene);
  const aim = useMemo(() => { const g = new THREE.Group(); g.position.set(-5.7, 0, 1.2); return g; }, []);
  const strings = useMemo(() => { const g = new THREE.Group(); g.position.set(0.9, 5.4, -4.6); return g; }, []);
  useLayoutEffect(() => { lamp.current.target = aim; amber.current.target = strings; side.current.target = strings; }, [aim, strings]);
  useFrame(() => {
    // The lamp warms up like a filament once the room has loaded.
    const w = on.value, L = film.lamp * w, A = film.amber, C = film.cool * Math.min(1, w * 2);
    setLight([L, A, C]); lampGlow.value = w;
    lamp.current.intensity = 150 * L; amber.current.intensity = 3.2 * A; side.current.intensity = 1.5 * A; cool.current.intensity = 2.5 * C;
    scene.environmentIntensity = 0.75;
  });
  return (
    <>
      <primitive object={aim} /><primitive object={strings} />
      <spotLight ref={lamp} position={LAMP} color={TINT[0]} angle={1.1} penumbra={0.6} decay={2} castShadow={settings.shadows} shadow-mapSize={[1024, 1024]} shadow-camera-near={2} shadow-camera-far={12} shadow-bias={-0.0006} shadow-normalBias={0.01} shadow-radius={5} />
      <directionalLight ref={amber} position={[2.6, 14, 1]} color={TINT[1]} />
      <directionalLight ref={side} position={[9, 9, 6]} color={TINT[1]} />
      <directionalLight ref={cool} position={[15.5, 13, 9]} color={TINT[2]} />
    </>
  );
}
