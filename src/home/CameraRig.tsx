import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { pointer } from '../core/stage.js';
import { film, INSIDE } from './film';
import { cover, FOV, hallCamera } from './Gallery';
import { camera, SCREEN } from './shots';

/** Where the lens is focused and how strongly the rest falls away. Read by Post. */
export const focus = { distance: 10, blur: 0.5, off: false };
/** Runs after the camera has moved, for labels tied to objects. */
export const afterCamera = new Set<(c: THREE.PerspectiveCamera) => void>();

/** One camera for the whole film. Scroll time in, position, aim, focal length and focus out. */
export function CameraRig({ room, still }: { room: React.RefObject<THREE.Group | null>; still: boolean }) {
  const studio = useMemo(camera, []), hall = useMemo(hallCamera, []);
  const v = useMemo(() => ({ at: new THREE.Vector3(), f: new THREE.Vector3(), d: new THREE.Vector3(), x: 0, y: 0 }), []);
  useFrame(({ camera: cam, size, scene }, dt) => {
    const c = cam as THREE.PerspectiveCamera, t = film.t, aspect = size.width / size.height, inside = t >= INSIDE[0] && t < INSIDE[1];
    const f = inside ? hall(t, aspect) : studio(t, aspect, cover(SCREEN.w, SCREEN.h, aspect));
    if (room.current) room.current.visible = !inside;
    (scene.background as THREE.Color)?.set(inside ? 0x030303 : 0x060606);
    v.at.set(...f.at); c.position.set(...f.pos);
    // A little give when the pointer moves, none at the two places where the spaces join.
    const near = Math.min(Math.abs(t - INSIDE[0]), Math.abs(t - INSIDE[1])), give = still ? 0 : THREE.MathUtils.smoothstep(near, 0.3, 4);
    v.x += (pointer.x - v.x) * (1 - Math.exp(-dt * 2.4)); v.y += (pointer.y - v.y) * (1 - Math.exp(-dt * 2.4));
    const reach = c.position.distanceTo(v.at) * 0.035 * give;
    v.d.subVectors(v.at, c.position).normalize();
    c.position.x -= v.d.z * v.x * reach; c.position.z += v.d.x * v.x * reach; c.position.y += v.y * reach * 0.6;
    c.lookAt(v.at);
    if (c.fov !== f.fov || c.aspect !== aspect) { c.fov = f.fov; c.aspect = aspect; }
    // Place the subject off centre without turning the camera, so verticals stay true.
    const [sx, sy] = f.shift;
    if (Math.abs(sx) + Math.abs(sy) > 0.0005) c.setViewOffset(size.width, size.height, (-sx * size.width) / 2, (sy * size.height) / 2, size.width, size.height); else if (c.view) c.clearViewOffset();
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    v.f.set(...f.focus); focus.distance = Math.max(0.05, v.f.sub(c.position).dot(c.getWorldDirection(v.d))); focus.blur = focus.off ? 0 : f.blur;
    afterCamera.forEach((fn) => fn(c));
  }, -1);
  void FOV;
  return null;
}
