import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { dress, useStudio } from './Environment';
import { film } from './film';
import { HERO } from './shots';

/** Rest height of each part, and how far it travels when the enclosure opens. */
const PARTS = [['proto_bottom', 0, 0], ['proto_battery', 0.06, 0.42], ['proto_board', 0.24, 0.92], ['proto_top', 0.34, 1.5], ['proto_screws', 0.47, 1.86]] as const;
/** Points the notes are tied to, in each part's own space. */
export const anchors: Record<string, THREE.Object3D> = {};

/** The sensor enclosure: lifts off the desk, opens along one axis and closes again. */
export function Enclosure() {
  const g = useStudio();
  const parts = useMemo(() => PARTS.map(([n]) => {
    const o = g.scene.getObjectByName(n)!; dress(o);
    // The model keeps its own transform; a wrapper centred on the enclosure does the moving.
    const w = new THREE.Group(), c = new THREE.Group(); c.position.set(-HERO.x, 0, -HERO.z); c.add(o); w.add(c); return w;
  }), [g]);
  const root = useRef<THREE.Group>(null!), shade = useRef<THREE.Mesh>(null!);
  const blob = useMemo(() => shadowTexture(), []);
  useMemo(() => {
    const at: Record<string, [number, number, number, number]> = { shell: [0, 0.75, 0.18, 0.1], cell: [1, 0.4, 0.08, 0.2], board: [2, 0.65, 0.03, 0.3], lid: [3, 0.74, 0.12, 0.1], module: [2, -0.32, 0.08, -0.2] };
    for (const [k, [i, x, y, z]] of Object.entries(at)) { const p = new THREE.Object3D(); p.position.set(x, y + PARTS[i][1], z); parts[i].add(p); anchors[k] = p; }
  }, [parts]);
  useFrame(({ clock }) => {
    const e = film.explode, l = film.lift;
    root.current.position.set(HERO.x, l * 0.34 + Math.sin(clock.elapsedTime * 0.9) * 0.012 * l, HERO.z);
    root.current.rotation.set(l * 0.1 * (1 - film.turn), film.turn * -0.55 * Math.min(1, l) , 0);
    parts.forEach((p, i) => { p.position.y = PARTS[i][2] * e; });
    const m = shade.current.material as THREE.MeshBasicMaterial;
    m.opacity = 0.9 - 0.35 * l; const s = 1 + l * 0.35; shade.current.scale.set(s, s, 1); shade.current.rotation.z = root.current.rotation.y;
  });
  return (
    <>
      <group ref={root}>{parts.map((p) => <primitive key={p.uuid} object={p} />)}</group>
      <mesh ref={shade} position={[HERO.x + 0.06, 0.004, HERO.z + 0.1]} rotation-x={-Math.PI / 2} renderOrder={1} userData={{ noReflect: true }}>
        <planeGeometry args={[2.3, 1.8]} />
        <meshBasicMaterial map={blob} transparent depthWrite={false} color="#000" toneMapped={false} />
      </mesh>
    </>
  );
}

/** A soft contact shadow for things that move, since the room's own light is baked. */
export function shadowTexture(round = 0.3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const g = c.getContext('2d')!; g.filter = 'blur(16px)'; g.fillStyle = '#fff';
  g.beginPath(); g.roundRect(44, 44, 168, 112, 100 * round); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
