import { light, opening } from './opening';
import { byId, collections, photos, type CollectionId } from './photos';

/**
 * Where everything hangs. The visitor walks an aisle that bends gently from side to side. After an entrance of ENTRY units,
 * where five photographs hang that differ on every visit, the prints follow in the order of photos.ts, by turns on the left
 * and on the right of the aisle and close to it. Their size follows from the window, so that each one is whole and in view
 * from the place where the visitor meets it. A new photograph needs no entry here.
 */
export const ENTRY = 23;
/** Units from one print to the next, and what a wide print and a new collection add. */
const STEP = 4.3, WIDE = 1.4, PAUSE = 2.2;
/** Small differences that keep the row alive: [printed height, height above eye level, distance from the middle of the aisle]. */
type Hang = [h: number, y: number, gap: number];
const usual: Hang[] = [[4.5, 0.15, 0.85], [4, 0.35, 1], [4.6, 0.1, 0.8], [3.8, 0, 1.05], [4.3, 0.25, 0.9]];
const special: Record<string, Hang> = {
  walk1: [3.6, 0.45, 1], ridge: [4.7, 0.1, 0.8], beach: [4.7, 0.1, 0.8], clover: [3.2, -0.3, 0.95], elder: [3, 0.45, 0.9], geese: [3.7, 0.2, 0.75], falls: [4.7, 0.1, 0.8],
  desk: [3.5, 0, 0.95], pool: [3.8, 0.2, 0.8], headlights: [4.7, 0.1, 0.8], village: [3.8, 0.2, 0.8], bonfire: [4.6, 0.1, 0.8], cologne: [3.5, 0.3, 1], mallard: [3.6, 0.2, 0.95],
};
/** Distance from which a print is met: wide ones from a little further away. */
const meet = (ratio: number) => (ratio > 1 ? 11 : 8);
const spots: Record<string, { z: number; side: 1 | -1; hang: Hang }> = {};
let z = ENTRY + 9, was = photos[0]?.collection;
photos.forEach((p, i) => {
  if (p.collection !== was) { z += PAUSE; was = p.collection; }
  if (p.ratio > 1) z += WIDE;
  spots[p.id] = { z, side: i % 2 ? 1 : -1, hang: special[p.id] ?? usual[i % usual.length] };
  z += STEP + (p.ratio > 1 ? WIDE : 0);
});
/** The last photograph hangs alone at the end of the aisle, beside the closing words. */
const last = photos[photos.length - 1].id;
spots[last].z += 7;
export const LENGTH = spots[last].z - 10;

/** The five places of the entrance: [inner edge, height, distance, tallest, widest, turn]. A print keeps its proportions inside them. */
const slots = [[-3.1, 1.35, 8.6, 1.7, 1.5, 20], [1.4, 0.35, 10, 4.5, 3.9, -14], [-3.5, 0.7, 14.5, 4.1, 4.4, 16], [-1.2, 0.4, 19, 5, 5, -4], [-3.4, 0.4, 23.5, 3.6, 3.8, 14]];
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
/* The aisle: how far it has bent to the side, and the visitor's height, at a distance along it. */
const bend = (s: number) => -2.2 * Math.sin((s * s) / (s + 8) / 13) + 0.9 * (1 - Math.cos(s / 31));
const rise = (s: number) => 0.12 + 0.14 * Math.sin(s / 17);
export const place = (id: string, aspect: number) => {
  const { z, side, hang: [tallest, y, gap] } = spots[id], r = byId[id].ratio, k = shape(aspect), half = Math.tan((k.fov * Math.PI) / 360);
  if (id === last) { const c = bend(LENGTH + 10) * k.x; return { x: c - 2.4 * k.x, y: 0.15 * k.y, z: -z, h: 5.3 * k.h, turn: 0.09 }; }
  // From where it is met, its outer edge stays inside the window.
  const near = gap * (1 - 0.6 * k.tall), h = Math.min(tallest, (meet(r) * half * aspect * 0.9 - near) / r);
  return { x: bend(z) * k.x + side * (near + (h * r) / 2), y: y * k.y, z: -z, h, turn: -side * 0.2 };
};
export type Spot = ReturnType<typeof place>;
/** Where a photograph of the opening hangs until the visitor has walked past it. After that it is in its own place. */
export const entrance = (id: string, aspect: number): Spot | null => {
  const five = opening(); if (!five.includes(id)) return null;
  // A wide photograph takes the large place. Bright ones hang where the title does not cross them.
  const wide = five.find((k) => byId[k].ratio > 1) ?? five.find((k) => light(k) === 1) ?? five[3];
  const rest = five.filter((k) => k !== wide).sort((a, b) => light(b) - light(a)), k = id === wide ? 3 : [0, 4, 2, 1][rest.indexOf(id)];
  const [edge, y, z, tall, broad, turn] = slots[k], s = shape(aspect), r = byId[id].ratio, side = -Math.sign(turn);
  // Narrow windows draw the five together, so that the opening is in view as a whole.
  const c = bend(z) * s.x, inner = c + (edge - bend(z)) * Math.min(1, aspect / 1.78), look = (z / 9) * bend(9) * s.x;
  const room = z * Math.tan((s.fov * Math.PI) / 360) * aspect * 0.93 - side * (inner - look), h = Math.min(tall * s.h, (broad * s.h) / r, Math.max(room, 0.9) / r);
  return { x: inner + (side * h * r) / 2, y: y * s.y, z: -z, h, turn: (turn * Math.PI) / 180 };
};
/** 0 while a photograph of the opening is still at the entrance, then rising as its own place lights up. */
export const home = (first: Spot | null, s: number) => (first ? Math.min(1, Math.max(0, (s + first.z - 2.6) / 4)) : 1);

/** Scroll to distance: an even walk. */
export const along = (t: number) => t * LENGTH;
export const scrollFor = (s: number) => Math.min(1, Math.max(0, s / LENGTH));

export const eye = (s: number, aspect: number) => {
  const k = shape(aspect);
  return { pos: [bend(s) * k.x, rise(s), -s] as const, at: [bend(s + 9) * k.x, rise(s) * 0.5 + 0.12, -s - 9] as const, fov: k.fov };
};
/** A good place to stand for one photograph. */
export const standFor = (id: string) => Math.min(LENGTH, spots[id].z - meet(byId[id].ratio) - 0.4);
const start = (id: CollectionId) => standFor(photos.find((p) => p.collection === id)!.id) - 1;
export const startOf = (id: CollectionId) => scrollFor(start(id));
export const collectionAt = (s: number) => { let c = collections[0].id; for (const k of collections) if (s >= start(k.id) - 1.5) c = k.id; return c; };
