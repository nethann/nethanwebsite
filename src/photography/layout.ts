import { track } from '../core/math.js';
import { light, opening } from './opening';
import { byId, collections, photos, type CollectionId } from './photos';

/**
 * Where everything hangs. The visitor moves forward along one winding path, 275 units long,
 * after an entrance of ENTRY units where five photographs hang that differ on every visit.
 * Each photograph: [across, height above eye level, distance along the path after the entrance, printed height, turn in degrees].
 * Every collection mixes small prints near the path with one that fills the screen
 * ahead, which the path then swings around.
 */
type Place = [x: number, y: number, z: number, h: number, turn: number];
const places: Record<string, Place> = {
  walk1: [-3.7, 1.35, 8.6, 1.7, 20], bridge: [2.9, 0.35, 10, 4.5, -14], road: [-4.9, 0.7, 15, 4.1, 16], ridge: [0.6, 0.5, 24, 8.2, 0], walk2: [-8.2, 0.1, 27, 3, 34],
  viaduct: [3.4, 0.4, 42, 5.4, -16], hillside: [-5.2, 0.7, 46, 3.4, 20], beach: [-0.6, 0.55, 56, 8.2, 2], seapath: [8.6, 0.1, 60, 3.6, -26], cliffs: [-3.8, 0.5, 66, 5, 18],
  driftwood: [3.3, 0.2, 77, 4.5, -17], elder: [-3.3, 1.15, 77.5, 1.7, 16], clover: [1.5, -1.1, 83, 1.8, -10], ivy: [-5.4, 0.1, 85, 4.3, 22], woods1: [3.1, 0.7, 90, 3.1, -16], woods2: [6.5, 0.2, 91.5, 3.1, -26], geese: [-1.2, 0.5, 99, 6.4, 4],
  turtle: [-3.8, 0, 110, 3.2, 22], falls: [2.6, 0.5, 116, 7.6, -4], stream: [-6.2, 0.4, 122, 4.4, 24],
  desk: [0.1, -0.35, 136, 2.2, 18], deck: [6.7, 0.5, 138, 4.9, -17], pool: [2.5, 0.6, 148, 6.2, -4], house: [1.9, 0.5, 162, 5.4, -13],
  tailgate: [-5.8, 0.2, 172, 3.8, 20], headlights: [-1.4, 0.5, 180, 7.4, 3], dashboard: [7.4, 0.3, 184, 3.4, -25], tailfins: [-3, 0.4, 192, 5, 16],
  strip: [-5.7, 0.9, 204, 2.7, 24], carousel: [1.8, -0.1, 206.5, 3.7, -15], village: [-3, 0.6, 218, 7, 5],
  cologne: [5.8, 0.75, 230, 2.4, -22], cake: [0.6, 0, 232.5, 3.7, 10], bonfire: [2, 0.5, 246, 6.8, -4], burger: [-5.8, -0.2, 249, 3.2, 24],
  monkey: [5, 0.3, 258, 5, -16], mallard: [-2, 0.4, 266, 2.9, 18], bear: [4.9, 0.4, 271, 5, -16], portrait: [0.3, 0.15, 285, 5.3, 5],
};
export const ENTRY = 32;
/** The five places of the entrance: [inner edge, height, distance, tallest, widest, turn]. A print keeps its proportions inside them. */
const slots = [[-3.1, 1.35, 8.6, 1.7, 1.5, 20], [1.4, 0.35, 10, 4.5, 3.9, -14], [-3.5, 0.7, 15, 4.1, 4.4, 16], [0.3, 0.5, 23, 6.8, 6.4, -4], [-3.1, 0.4, 29, 3.6, 3.8, 14]];
/** A few prints hang in front of a charcoal wall that catches their light and shadow. */
export const walls = new Set(['bridge', 'driftwood', 'ivy', 'deck', 'carousel', 'cake', 'viaduct', 'cliffs', 'stream', 'house', 'tailfins', 'monkey', 'bear', 'portrait']);
/** Prints that fill the view get their largest file while the visitor is near. */
export const large = new Set(['ridge', 'beach', 'geese', 'falls', 'pool', 'headlights', 'village', 'bonfire']);

export const FLOOR = -3.7;
/** On a tall screen the room is narrower and a little higher, with a wider lens. */
export const shape = (aspect: number) => {
  const tall = Math.min(1, Math.max(0, (1.3 - aspect) / 0.75));
  return { tall, x: 1 - 0.54 * tall, h: 1 - 0.4 * tall, y: 1 + 0.5 * tall, fov: 38 + 15 * tall };
};
export const place = (id: string, aspect: number) => {
  const [x, y, z, h, turn] = places[id], s = shape(aspect);
  return { x: x * s.x, y: y * s.y, z: -z - ENTRY, h: h * s.h, turn: (turn * Math.PI) / 180 };
};
export type Spot = ReturnType<typeof place>;
/** Where a photograph of the opening hangs until the visitor has walked past it. After that it is in its own place. */
export const entrance = (id: string, aspect: number): Spot | null => {
  const five = opening(); if (!five.includes(id)) return null;
  // A wide photograph takes the large place. Bright ones hang where the title does not cross them.
  const wide = five.find((k) => byId[k].ratio > 1) ?? five.find((k) => light(k) === 1) ?? five[3];
  const rest = five.filter((k) => k !== wide).sort((a, b) => light(b) - light(a)), k = id === wide ? 3 : [0, 4, 2, 1][rest.indexOf(id)];
  const [edge, y, z, tall, broad, turn] = slots[k], s = shape(aspect), r = byId[id].ratio, h = Math.min(tall, broad / r) * s.h;
  return { x: edge * s.x + (Math.sign(edge) * h * r) / 2, y: y * s.y, z: -z, h, turn: (turn * Math.PI) / 180 };
};
/** 0 while a photograph of the opening is still at the entrance, then rising as its own place lights up. */
export const home = (first: Spot | null, s: number) => (first ? Math.min(1, Math.max(0, (s + first.z - 2.6) / 4)) : 1);

/* The path: position across and up, and the point nine units ahead that the visitor looks toward. */
/** The walk's own curves begin after the entrance. */
const after = (keys: number[][], first: number[][]) => [...first, ...keys.map(([s, v]) => [s + ENTRY, v])];
const X = track(after([[9, -0.8], [14, -1.6], [24, -4.5], [31, -2], [38, -1], [46, 0.4], [56, 4.7], [64, 2.4], [71, 0.4], [77, -0.2], [84, -1.4], [90, -0.4], [99, 4.9], [105, 3.4], [116, -2.8], [122, -1.4], [131, 2.8], [138, 3.2], [148, -2.9], [162, -2.4], [170, -0.6], [180, 3.8], [186, 2.8], [196, 0.6], [204, -2.2], [208, -1.6], [218, 3.8], [230, 3.2], [236, 1.6], [246, -2.6], [252, -1.4], [260, 1.4], [267, 0.9], [271, 1.3], [275, 2.7]], [[0, 0], [9, -0.7], [16, -1.7], [23, -2.6], [30, -1.6]]) as never) as unknown as (s: number) => number;
const Y = track(after([[14, 0.1], [24, 0.6], [40, 0.1], [56, 0.6], [77, 0], [99, 0.45], [116, 0.5], [136, 0], [148, -0.5], [162, 0], [180, 0.4], [206, 0.1], [218, 0.7], [232, 0], [246, 0.3], [275, 0.15]], [[0, 0.1], [12, 0.3], [24, 0.1]]) as never) as unknown as (s: number) => number;
const LX = track(after([[11, 0.3], [18, -0.6], [22, -4.2], [31, -0.4], [40, 0], [46, 0.4], [51, 3.8], [58, 3], [66, -0.2], [84, -0.4], [90, 0], [95, 3.6], [100, 3.6], [106, 1.6], [111, -2], [118, -1.6], [126, 2.4], [136, 3], [142, 0.6], [146, -2.4], [156, -1.6], [164, -1], [170, -0.2], [175, 3], [181, 2.6], [188, -0.2], [200, -1.8], [208, -1.6], [213, 2.4], [220, 3.4], [230, 2.2], [236, 1.2], [241, -1.8], [248, -1.2], [256, 1.6], [264, 1.4], [275, 2.7]], [[0, 0], [8, 0.4], [14, 0.6], [20, -2], [27, -1]]) as never) as unknown as (s: number) => number;
export const LENGTH = 275 + ENTRY;
/** Scroll to distance: slower in front of the largest photographs. */
const PACE: [number, number][] = [[0, 0], [0.0522, 12.5], [0.0783, 16.5], [0.1227, 31], [0.1749, 44], [0.2037, 48.5], [0.2637, 71], [0.329, 88], [0.3551, 92], [0.3916, 102], [0.4151, 107], [0.4856, 129], [0.5352, 140.5], [0.5718, 153], [0.624, 167.5], [0.6527, 172], [0.7285, 197], [0.7676, 208.5], [0.7911, 212], [0.8355, 227], [0.859, 235], [0.8877, 239], [0.9452, 259], [0.9634, 265], [1, 275]];
/** The entrance adds this much scrolling to the walk. */
export const EXTRA = 0.1;
const pace = track([[0, 0], ...PACE.map(([t, s]) => [(t + EXTRA) / (1 + EXTRA), s + ENTRY])] as never) as unknown as (t: number) => number;
export const along = (t: number) => pace(t);
export const scrollFor = (s: number) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (pace(m) < s) a = m; else b = m; } return (a + b) / 2; };

export const eye = (s: number, aspect: number) => {
  const k = shape(aspect);
  return { pos: [X(s) * k.x, Y(s), -s] as const, at: [LX(s) * k.x, Y(s) * 0.5 + 0.18, -s - 9] as const, fov: k.fov };
};
/** A good place to stand for one photograph. */
export const standFor = (id: string) => { const [, , z, h] = places[id]; return Math.min(LENGTH, ENTRY + z - Math.min(10.5, Math.max(6.4, h * 1.9))); };
const first: Record<CollectionId, number> = { landscapes: 3, nature: 71, architecture: 130, cars: 163, street: 197.5, 'still-life': 223.5, portraits: 250 };
export const startOf = (id: CollectionId) => scrollFor(first[id] + ENTRY);
export const collectionAt = (s: number) => { let c = collections[0].id; for (const k of collections) if (s >= first[k.id] + ENTRY - 6) c = k.id; return c; };
if (import.meta.env?.DEV) for (const p of photos) if (!places[p.id]) console.warn(`layout.ts has no place for "${p.id}"`);
