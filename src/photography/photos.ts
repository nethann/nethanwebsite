/**
 * The exhibition's catalogue. This is the only file to edit when adding, removing or
 * describing photographs. Anything left empty is simply not shown on the page.
 *
 *  - `description` says what is in the picture. Replace it with the story behind it.
 *  - `date` and `location` are free text, for example 'October 2025' and 'Blue Ridge, Georgia'.
 *  - `exif` comes from the image files themselves.
 *
 * About dates: the camera files say 30 and 31 March 2026, yet the same files were edited in
 * October 2025. The camera's clock was wrong, so every date is left empty for Nethan to fill in.
 */
export type CollectionId = 'landscapes' | 'nature' | 'architecture' | 'street' | 'still-life' | 'portraits';
export type Exif = { camera?: string; lens?: string; focalLength?: string; aperture?: string; shutter?: string; iso?: number };
export type Photo = {
  id: string;
  /** Up to 2400 px. Loaded only when a photograph is selected or fills the screen. */
  src: string;
  /** 1280 px, used while a photograph is near. */
  medium: string;
  /** 560 px, loaded first. */
  thumbnail: string;
  /** Width divided by height. */
  ratio: number;
  title: string;
  /** For people who cannot see the picture. */
  alt: string;
  description: string;
  date: string;
  collection: CollectionId;
  location: string;
  exif?: Exif;
};

/** In the order the visitor meets them. Rename freely; positions are in layout.ts. */
export const collections: { id: CollectionId; name: string }[] = [
  { id: 'landscapes', name: 'Landscapes' },
  { id: 'nature', name: 'Nature' },
  { id: 'architecture', name: 'Architecture' },
  { id: 'street', name: 'Street photography' },
  { id: 'still-life', name: 'Still life' },
  { id: 'portraits', name: 'Portraits' },
];

const R7 = 'Canon EOS R7', ZOOM = 'RF-S18-150mm F3.5-6.3 IS STM', TELE = 'RF100-400mm F5.6-8 IS USM', FIFTY = 'RF50mm F1.8 STM';
const exif = (lens: string, mm: number, f: number, shutter: string, iso: number): Exif => ({ camera: R7, lens, focalLength: `${mm} mm`, aperture: `f/${f}`, shutter: `${shutter} s`, iso });
type Entry = Partial<Photo> & Pick<Photo, 'title' | 'alt' | 'ratio'>;
const add = (collection: CollectionId, id: string, p: Entry): Photo => ({
  id, collection, src: `photos/${id}-l.jpg`, medium: `photos/${id}-m.jpg`, thumbnail: `photos/${id}-s.jpg`, description: '', date: '', location: '', ...p,
});

export const photos: Photo[] = [
  add('landscapes', 'walk1', { title: 'Where it bends', ratio: 2 / 3, alt: 'A curving boardwalk through green woodland', description: 'A boardwalk curves out of sight between railings and summer leaves.' }),
  add('landscapes', 'bridge', { title: 'Into the fog', ratio: 2 / 3, alt: 'A wooden footbridge leading toward autumn trees under heavy fog', description: 'A wooden footbridge runs toward autumn trees while fog takes the hill above them.', exif: exif(TELE, 100, 5.6, '1/3200', 200) }),
  add('landscapes', 'road', { title: 'Road under cloud', ratio: 2 / 3, alt: 'A road curving into orange autumn trees below a bank of cloud', description: 'The road bends into orange trees. A bank of cloud sits on everything beyond them.', exif: exif(TELE, 100, 5.6, '1/500', 200) }),
  add('landscapes', 'ridge', { title: 'Four ridges', ratio: 2 / 3, alt: 'Blue mountain ridges receding behind a dark wooded hill', description: 'Each ridge is a paler blue than the one in front. A single building holds the near hill.', exif: exif(ZOOM, 100, 6.3, '1/500', 100) }),
  add('landscapes', 'walk2', { title: 'Boardwalk', ratio: 2 / 3, alt: 'A boardwalk disappearing into dark green trees', description: 'The planks run straight into the trees and the light runs out before they do.' }),

  add('nature', 'driftwood', { title: 'Uprooted', ratio: 2 / 3, alt: 'A dead tree lying in golden grass beside misty water', description: 'A fallen tree, roots and all, in golden grass beside water covered with mist.', exif: exif(TELE, 100, 5.6, '1/1600', 800) }),
  add('nature', 'elder', { title: 'White blossom', ratio: 1.25, alt: 'A cluster of small white flowers against deep green leaves', description: 'Hundreds of tiny white flowers held up against dark leaves.' }),
  add('nature', 'clover', { title: 'Clover', ratio: 2 / 3, alt: 'White clover scattered through grass, from above', description: 'White clover in grass, seen from directly above.' }),
  add('nature', 'ivy', { title: 'Ivy', ratio: 0.8, alt: 'Tree trunks covered with ivy', description: 'Ivy has climbed every trunk it could reach.' }),
  add('nature', 'woods1', { title: 'Last light', ratio: 0.8, alt: 'Low sun catching trunks deep in a forest', description: 'Low sun finds a few trunks deep in the forest and leaves the rest dark.' }),
  add('nature', 'woods2', { title: 'Fallen branch', ratio: 0.8, alt: 'A fallen branch on the forest floor at dusk', description: 'The same quiet woods, with a branch across the forest floor.' }),
  add('nature', 'geese', { title: 'Two geese', ratio: 1.25, alt: 'Two geese and their reflections on dark water', description: 'Two geese cross dark water, each with a reflection for company.' }),

  add('architecture', 'desk', { title: 'Desk lamp', ratio: 2 / 3, alt: 'A desk lamp lighting a leather chair in a dark room', description: 'One lamp, one leather chair and a hexagonal mirror in an otherwise dark room.', exif: exif(ZOOM, 18, 5.6, '1/60', 800) }),
  add('architecture', 'deck', { title: 'Canopy', ratio: 2 / 3, alt: 'Blue fabric canopies over a deck with mountains behind', description: 'Blue canopies on steel arms, a timber deck, and mountains past the railing.', exif: exif(ZOOM, 18, 5.6, '1/250', 100) }),
  add('architecture', 'pool', { title: 'Pool at night', ratio: 1.25, alt: 'A glowing blue pool surrounded by lit buildings at night, from above', description: 'Seen from above at night, a pool is the brightest thing among the rooftops.', exif: exif(FIFTY, 50, 1.8, '1/125', 1600) }),

  add('street', 'strip', { title: 'Shopfronts', ratio: 1.5, alt: 'Neon signs and outlined roofs along a street at night', description: 'Roofs outlined in light and signs still on along a street at night.', exif: exif(FIFTY, 50, 1.8, '1/125', 640) }),
  add('street', 'carousel', { title: 'Carousel', ratio: 1.25, alt: 'A carousel lit with hundreds of warm bulbs, seen from above at night', description: 'Hundreds of warm bulbs keep a carousel glowing after dark.', exif: exif(FIFTY, 50, 1.8, '1/125', 500) }),
  add('street', 'village', { title: 'String lights', ratio: 1.5, alt: 'A lit village street seen from above at night', description: 'String lights cross a small street, with people walking home beneath them.', exif: exif(FIFTY, 50, 1.8, '1/60', 800) }),

  add('still-life', 'cologne', { title: 'Glass and leaves', ratio: 2 / 3, alt: 'A cut-glass bottle beside an hourglass and a dark plant', description: 'A cut-glass bottle, an hourglass and a plant share the light from one window.' }),
  add('still-life', 'cake', { title: 'Candles', ratio: 2 / 3, alt: 'Lit candles on a birthday cake in the dark', description: 'Five candles on a birthday cake, and nothing else lit in the room.' }),

  add('portraits', 'mallard', { title: 'Mallard', ratio: 2 / 3, alt: 'A mallard on rippled water', description: 'A mallard on water that ripples like cloth.' }),
  add('portraits', 'bear', { title: 'Black bear', ratio: 2 / 3, alt: 'A black bear sitting upright on rock, looking up', description: 'A black bear sits upright on the rock and looks at something above the frame.', exif: exif(ZOOM, 150, 6.3, '1/160', 400) }),
  add('portraits', 'portrait', { title: 'Half light', ratio: 2 / 3, alt: 'Nethan Nagendran, half lit by a window', description: 'Nethan, lit by one strip of window light.' }),
];
export const byId = Object.fromEntries(photos.map((p) => [p.id, p])) as Record<string, Photo>;
