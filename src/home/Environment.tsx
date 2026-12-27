import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { asset } from '../core/stage.js';
import { film } from './film';
import { lit } from './light';
import { makeMaterial, picture } from './materials';
import scales from './light.json';

declare const __PREVIEW__: boolean;

/** The one model file. Meshopt decoding is bundled, so nothing is fetched from another host. */
const FILE = asset(__PREVIEW__ ? 'studio/studio.json' : 'studio/studio.glb');
export const useStudio = () => useGLTF(FILE, false, true, __PREVIEW__ ? unpack : undefined);
/** The preview host does not serve .glb files, so its build carries the same model as text (scripts/inline.mjs). */
function unpack(loader: { load: unknown; parseAsync(b: ArrayBuffer, path: string): Promise<unknown>; manager: THREE.LoadingManager }) {
  loader.load = (url: string, ok: (g: unknown) => void, _: unknown, bad: (e: unknown) => void) => {
    loader.manager.itemStart(url);
    fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); })
      .then((d: string[]) => loader.parseAsync(Uint8Array.from(atob(d.join('')), (c) => c.charCodeAt(0)).buffer, '')).then(ok, bad).finally(() => loader.manager.itemEnd(url));
  };
}

/** Gives a model its materials and, for what stands still, its baked light. */
export function dress(o: THREE.Object3D, baked?: keyof typeof scales) {
  const light = baked ? picture(`studio/light-${baked}.webp`, { data: true }) : undefined;
  if (light) { light.channel = 1; light.anisotropy = 1; light.generateMipmaps = false; light.minFilter = THREE.LinearFilter; }
  const made: Record<string, THREE.MeshStandardMaterial> = {};
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    m.material = made[name] ??= lit(makeMaterial(name), light, baked && scales[baked]);
    m.castShadow = m.receiveShadow = !baked;
  });
  return made;
}
const find = (g: { scene: THREE.Object3D }, n: string) => { const o = g.scene.getObjectByName(n); if (!o) throw new Error(`studio.glb has no "${n}"`); return o; };
export const usePart = (name: string) => { const g = useStudio(); return useMemo(() => find(g, name), [g, name]); };

/** Desk, wall, slats and floor. */
export function Environment() {
  const desk = usePart('desk'), shell = usePart('shell');
  useMemo(() => { dress(desk, 'desk'); dress(shell, 'shell'); }, [desk, shell]);
  return (<><primitive object={desk} /><primitive object={shell} /></>);
}

/** Everything standing on the desk and hanging on the wall that the film does not move. */
export function Equipment() {
  const still = usePart('still');
  const m = useMemo(() => dress(still, 'still'), [still]);
  useFrame(() => {
    m.screen_photo.userData.ui.value = film.desktop;
    m.lampinner.emissiveIntensity = lampGlow.value * film.lamp * 2.2; m.bulb.emissiveIntensity = lampGlow.value * film.lamp * 9;
  });
  return <primitive object={still} />;
}
/** Follows the lamp as it warms up. Set by the lighting. */
export const lampGlow = { value: 0 };
