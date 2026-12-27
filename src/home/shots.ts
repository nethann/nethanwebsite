import * as THREE from 'three';
import { track } from '../core/math.js';
import { INSIDE } from './film';

/** One unit is ten centimetres. The desk is 2.8 m wide, its top is y = 0, the wall is at z = -6. */
export const HERO = new THREE.Vector3(-6.05, 0, 1.75);
/** The camera's lens mount, and the direction it looks in. */
export const MOUNT = new THREE.Vector3(7.55, 0.37, 1.0);
export const AXIS = new THREE.Vector3(Math.sin(0.4189), 0, Math.cos(0.4189));
const SIDE = new THREE.Vector3(AXIS.z, 0, -AXIS.x);
/** Where the iris floats once the lens is open. */
export const LENS = 0.36;
export const IRIS = MOUNT.clone().addScaledVector(AXIS, 1.55).setY(1.2);
/** The monitor's picture. */
export const SCREEN = { w: 5.96, h: 3.3525, at: new THREE.Vector3(10.1, 3.08, -2.7), n: new THREE.Vector3(-0.2414, 0.0698, 0.9679).normalize() };
/** The portrait hangs far below the studio, where nothing else is in view. */
export const HALL = new THREE.Vector3(0, -400, 0);

type V = [number, number, number];
type Shot = { t: number; pos: V; at: V; fov: number; /** Subject offset on wide and tall screens, in half screens. */ wide?: [number, number]; tall?: [number, number]; /** How much to back away on tall screens. */ fit?: number; /** What is sharp, if not the target. */ focus?: V; blur?: number };
const from = (o: THREE.Vector3, along: number, side: number, up: number): V => o.clone().addScaledVector(AXIS, along).addScaledVector(SIDE, side).add(new THREE.Vector3(0, up, 0)).toArray() as V;
const hero = (x: number, y: number, z: number): V => [HERO.x + x, y, HERO.z + z];

const studioA: Shot[] = [
  { t: 0, pos: [-1.0, 6.6, 19.5], at: [-1.4, 3.7, 0], fov: 36, blur: 0.25 },
  { t: 7, pos: [-1.9, 5.6, 16], at: [-2.4, 3.1, 0], fov: 36, blur: 0.4 },
  { t: 14, pos: [-4.4, 3.6, 9.4], at: [-5.6, 1.5, 0.4], fov: 36, wide: [0.1, 0], focus: hero(0, 0.3, 0) },
  { t: 19, pos: hero(1.0, 3.1, 4.4), at: hero(0, 0.9, 0), fov: 34, wide: [0.27, 0], tall: [0, 0.2], fit: 0.9 },
  { t: 25, pos: hero(0.2, 3.9, 5.2), at: hero(0, 1.25, 0), fov: 34, wide: [0.27, 0], tall: [0, 0.24], fit: 0.9 },
  { t: 29, pos: hero(-1.4, 3.7, 5.0), at: hero(0, 1.2, 0), fov: 34, wide: [0.27, 0], tall: [0, 0.24], fit: 0.9 },
  { t: 34.5, pos: hero(-1.7, 1.9, 3.7), at: hero(0, 0.35, 0), fov: 34, wide: [0.3, -0.05], tall: [0, 0.2], fit: 0.9 },
  { t: 39.5, pos: [-3.6, 3.1, 5.6], at: [-0.9, 3.0, -2], fov: 36, focus: [0.9, 4.6, -4.6] },
  { t: 44, pos: [0.5, 4.0, -1.5], at: [0.9, 4.6, -4.6], fov: 36, wide: [0.3, 0], fit: 0.35, focus: [0.9, 4.7, -4.45], blur: 1.3 },
  { t: 50, pos: [2.2, 6.3, -2.2], at: [0.9, 6.9, -4.5], fov: 36, wide: [0.3, 0], fit: 0.35, focus: [0.9, 6.7, -4.45], blur: 1.3 },
  { t: 55, pos: [4.6, 5.2, 5.2], at: [2.0, 3.6, -2.5], fov: 38, wide: [0.18, 0], tall: [0, 0.16], fit: 0.6, focus: [0.9, 4.6, -4.5], blur: 0.5 },
  { t: 61, pos: [5.4, 3.1, 7.2], at: [6.6, 1.2, 0.4], fov: 36, wide: [0.1, 0], fit: 0.5, focus: from(MOUNT, 0.3, 0, 0) },
  { t: 65.5, pos: from(IRIS, 1.9, 4.2, 0.9), at: from(IRIS, 0.1, 0, -0.15), fov: 34, wide: [0.38, 0], tall: [0, 0.22], fit: 0.8 },
  { t: 68.5, pos: from(IRIS, 3.4, 2.9, 0.5), at: from(IRIS, 0.15, 0, -0.05), fov: 34, wide: [0.38, 0], tall: [0, 0.18], fit: 0.8 },
  { t: 71.4, pos: from(IRIS, 3.0, 0, 0.0), at: from(IRIS, 0, 0, 0), fov: 36, focus: IRIS.toArray() as V },
  { t: INSIDE[0], pos: from(IRIS, 0.16, 0, 0), at: from(IRIS, -1, 0, 0), fov: 40, focus: IRIS.toArray() as V },
];
const m = SCREEN.at, n = SCREEN.n;
const back = (d: number, y = 0): V => m.clone().addScaledVector(n, d).add(new THREE.Vector3(0, y, 0)).toArray() as V;
const studioB = (cover: number): Shot[] => [
  { t: INSIDE[1], pos: back(cover), at: back(0), fov: 40, blur: 0 },
  { t: 88.5, pos: back(8.4, 0.5), at: [9.8, 2.3, -2.2], fov: 40, fit: 0.6, blur: 0.5 },
  { t: 94, pos: [3.2, 9.6, 17.6], at: [0.6, 1.9, -0.6], fov: 40, wide: [0, 0.2], tall: [0, 0.3], fit: 0.62, blur: 0.12 },
  { t: 100, pos: [0, 11.4, 20.6], at: [0, 1.8, -0.6], fov: 40, wide: [0, 0.3], tall: [0, 0.34], fit: 0.62, blur: 0.12 },
];

const compile = (shots: Shot[]) => {
  const k = track(shots.map((s) => [s.t, [...s.pos, ...s.at, s.fov, ...(s.wide ?? [0, 0]), ...(s.tall ?? [0, 0]), s.fit ?? 0.7, ...(s.focus ?? s.at), s.blur ?? 0.8]]) as never) as (t: number) => number[];
  return k;
};
export type Frame = { pos: V; at: V; fov: number; shift: [number, number]; focus: V; blur: number };
export function camera() {
  const a = compile(studioA); let b = compile(studioB(4)), was = 0;
  return (t: number, aspect: number, cover: number): Frame => {
    if (Math.abs(cover - was) > 0.001) { b = compile(studioB(cover)); was = cover; }
    const v = (t < (INSIDE[0] + INSIDE[1]) / 2 ? a : b)(t);
    const near = Math.abs(t - INSIDE[0]) < 2.6 || Math.abs(t - INSIDE[1]) < 0.01;
    const k = 1 + (Math.max(1, 1.5 / aspect) - 1) * (near ? 0 : v[11]) * (t > INSIDE[1] ? Math.min(1, (t - INSIDE[1]) / 3) : 1);
    const tall = THREE.MathUtils.clamp((1.35 - aspect) / 0.6, 0, 1), mix = THREE.MathUtils.lerp;
    return {
      pos: [mix(v[3], v[0], k), mix(v[4], v[1], k), mix(v[5], v[2], k)], at: [v[3], v[4], v[5]], fov: v[6],
      shift: [mix(v[7], v[9], tall), mix(v[8], v[10], tall)], focus: [v[12], v[13], v[14]], blur: v[15],
    };
  };
}
