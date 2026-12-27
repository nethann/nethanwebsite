import { track } from '../core/math.js';
import { collections, photos, type CollectionId } from './photos';

/**
 * Where everything hangs. The visitor moves forward along one winding path, 140 units long.
 * Each photograph: [across, height above eye level, distance along the path, printed height, turn in degrees].
 * Every collection mixes small prints near the path with one that fills the screen
 * ahead, which the path then swings around.
 */
type Place = [x: number, y: number, z: number, h: number, turn: number];
const places: Record<string, Place> = {
  walk1: [-3.7, 1.35, 8.6, 1.7, 20], bridge: [2.9, 0.35, 10, 4.5, -14], road: [-4.9, 0.7, 15, 4.1, 16], ridge: [0.6, 0.5, 24, 8.2, 0], walk2: [-8.2, 0.1, 27, 3, 34],
  driftwood: [3.3, 0.2, 37, 4.5, -17], elder: [-3.3, 1.15, 37.5, 1.7, 16], clover: [1.5, -1.1, 43, 1.8, -10], ivy: [-5.4, 0.1, 45, 4.3, 22], woods1: [3.1, 0.7, 50, 3.1, -16], woods2: [6.5, 0.2, 51.5, 3.1, -26], geese: [-1.2, 0.5, 59, 6.4, 4],
  desk: [0.1, -0.35, 70, 2.2, 18], deck: [6.7, 0.5, 72, 4.9, -17], pool: [2.5, 0.6, 82, 6.2, -4],
  strip: [-5.7, 0.9, 94, 2.7, 24], carousel: [1.8, -0.1, 96.5, 3.7, -15], village: [-3, 0.6, 108, 7, 5],
  cologne: [5.8, 0.75, 120, 2.4, -22], cake: [0.6, 0, 122.5, 3.7, 10],
  mallard: [-2, 0.4, 132, 2.9, 18], bear: [4.9, 0.4, 137, 5, -16], portrait: [0.3, 0.15, 151, 5.3, 5],
};
/** A few prints hang in front of a charcoal wall that catches their light and shadow. */
export const walls = new Set(['bridge', 'driftwood', 'ivy', 'deck', 'carousel', 'cake', 'bear', 'portrait']);
/** Prints that fill the view get their largest file while the visitor is near. */
export const large = new Set(['ridge', 'geese', 'pool', 'village']);

export const FLOOR = -3.7;
/** On a tall screen the room is narrower and a little higher, with a wider lens. */
export const shape = (aspect: number) => {
  const tall = Math.min(1, Math.max(0, (1.3 - aspect) / 0.75));
  return { tall, x: 1 - 0.54 * tall, h: 1 - 0.4 * tall, y: 1 + 0.5 * tall, fov: 38 + 15 * tall };
};
export const place = (id: string, aspect: number) => {
  const [x, y, z, h, turn] = places[id], s = shape(aspect);
  return { x: x * s.x, y: y * s.y, z: -z, h: h * s.h, turn: (turn * Math.PI) / 180 };
};

/* The path: position across and up, and the point nine units ahead that the visitor looks toward. */
const X = track([[0, 0], [9, -0.8], [14, -1.6], [24, -4.5], [31, -2], [37, -0.2], [44, -1.4], [50, -0.4], [59, 4.9], [67, 3.4], [72, 3.2], [82, -2.9], [94, -2.2], [98, -1.6], [108, 3.8], [120, 3.2], [126, 2], [133, 0.9], [137, 1.3], [141, 2.7]] as never) as unknown as (s: number) => number;
const Y = track([[0, 0.1], [14, 0.1], [24, 0.6], [37, 0], [59, 0.45], [70, 0], [82, -0.5], [96, 0.1], [108, 0.7], [122, 0], [141, 0.15]] as never) as unknown as (s: number) => number;
const LX = track([[0, 0], [11, 0.3], [18, -0.6], [22, -4.2], [31, -0.4], [44, -0.4], [50, 0], [55, 3.6], [62, 3.8], [70, 3], [76, 0.6], [80, -2.4], [90, -1.8], [98, -1.6], [103, 2.4], [110, 3.4], [120, 2.4], [130, 1.4], [141, 2.7]] as never) as unknown as (s: number) => number;
export const LENGTH = 141;
/** Scroll to distance: slower in front of the largest photographs. */
const PACE: [number, number][] = [[0, 0], [0.1, 12.5], [0.15, 16.5], [0.24, 32], [0.36, 48], [0.41, 52], [0.5, 66], [0.575, 74.5], [0.65, 88], [0.72, 98.5], [0.765, 102], [0.85, 117], [0.93, 131], [1, LENGTH]];
const pace = track(PACE as never) as unknown as (t: number) => number;
export const along = (t: number) => pace(t);
export const scrollFor = (s: number) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (pace(m) < s) a = m; else b = m; } return (a + b) / 2; };

export const eye = (s: number, aspect: number) => {
  const k = shape(aspect);
  return { pos: [X(s) * k.x, Y(s), -s] as const, at: [LX(s) * k.x, Y(s) * 0.5 + 0.18, -s - 9] as const, fov: k.fov };
};
/** A good place to stand for one photograph. */
export const standFor = (id: string) => { const [, , z, h] = places[id]; return Math.max(0, Math.min(LENGTH, z - Math.min(10.5, Math.max(6.4, h * 1.9)))); };
const first: Record<CollectionId, number> = { landscapes: 3, nature: 31, architecture: 64, street: 87.5, 'still-life': 113.5, portraits: 126 };
export const startOf = (id: CollectionId) => scrollFor(first[id]);
export const collectionAt = (s: number) => { let c = collections[0].id; for (const k of collections) if (s >= first[k.id] - 6) c = k.id; return c; };
if (import.meta.env?.DEV) for (const p of photos) if (!places[p.id]) console.warn(`layout.ts has no place for "${p.id}"`);
