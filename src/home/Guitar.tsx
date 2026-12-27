import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { makeGuitar } from '../models/guitar.js';
import { film } from './film';
import { litAll } from './light';

export const GUITAR = new THREE.Vector3(0.9, 5.35, -4.72);
type G = THREE.Group & { userData: { strings: { u: { uAmp: { value: number } }; hit(a: number): void }[]; tick(t: number, dt: number): void } };

/** The koa acoustic from the Music page, hung on the slats. Its strings ring as the camera passes. */
export function Guitar() {
  const guitar = useMemo(() => { const g = makeGuitar() as unknown as G; g.position.copy(GUITAR); litAll(g); return g; }, []);
  const next = useMemo(() => ({ at: 0, i: 0 }), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    // A slow picking pattern: bass, then the upper strings.
    if (film.ring > 0.02 && t > next.at) { const s = [0, 3, 2, 4, 1, 3, 2, 5]; guitar.userData.strings[s[next.i++ % 8]].hit(0.034 * film.ring); next.at = t + 0.34; }
    guitar.userData.tick(t, Math.min(dt, 0.05));
  });
  return <primitive object={guitar} />;
}
