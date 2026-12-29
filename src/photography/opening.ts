import { byId, photos } from './photos';

/**
 * The opening exhibition: five photographs, different on every visit and the same during one visit.
 * Chance picks, these notes curate. For each photograph: how light it is, its main color, and a motif.
 * Two photographs with the same motif never open the page together.
 */
type Note = [light: 'dark' | 'mid' | 'light', color: 'green' | 'blue' | 'orange' | 'gold' | 'gray', motif: string];
const notes: Record<string, Note> = {
  walk1: ['dark', 'green', 'walkway'], walk2: ['dark', 'green', 'walkway'], bridge: ['mid', 'orange', 'walkway'], road: ['light', 'orange', 'autumn'], ridge: ['mid', 'blue', 'hills'],
  viaduct: ['mid', 'green', 'hills'], hillside: ['light', 'green', 'hills'], cliffs: ['light', 'green', 'hills'], beach: ['light', 'blue', 'shore'], seapath: ['mid', 'gold', 'shore'],
  driftwood: ['dark', 'orange', 'water'], elder: ['mid', 'green', 'plants'], clover: ['mid', 'green', 'plants'], ivy: ['dark', 'green', 'forest'], woods1: ['dark', 'green', 'forest'], woods2: ['dark', 'green', 'forest'],
  geese: ['dark', 'green', 'birds'], turtle: ['light', 'gold', 'shore'], falls: ['mid', 'gray', 'waterfall'], stream: ['mid', 'gray', 'waterfall'],
  desk: ['dark', 'orange', 'interior'], deck: ['light', 'blue', 'hills'], pool: ['dark', 'blue', 'night'], house: ['light', 'gray', 'house'],
  tailgate: ['mid', 'gold', 'car'], headlights: ['mid', 'gold', 'car'], dashboard: ['mid', 'gold', 'car'], tailfins: ['mid', 'blue', 'car'],
  strip: ['dark', 'orange', 'night'], carousel: ['dark', 'orange', 'night'], village: ['dark', 'orange', 'night'],
  cologne: ['mid', 'gray', 'interior'], cake: ['dark', 'orange', 'fire'], bonfire: ['dark', 'orange', 'fire'], burger: ['mid', 'gold', 'food'],
  monkey: ['mid', 'gray', 'animal'], mallard: ['light', 'gray', 'birds'], bear: ['dark', 'gray', 'animal'], portrait: ['dark', 'orange', 'person'],
};
const note = (id: string): Note => notes[id] ?? ['mid', 'gray', id];
const count = (a: string[]) => Math.max(...Object.values(a.reduce<Record<string, number>>((n, x) => ({ ...n, [x]: (n[x] ?? 0) + 1 }), {})));

/** 0 is a balanced opening. Anything more says how far off it is. */
export function flaws(ids: string[], seen: string[] = []) {
  const p = ids.map((id) => byId[id]), n = ids.map(note), wide = p.filter((x) => x.ratio > 1).length;
  return (ids.length - new Set(p.map((x) => x.collection)).size) * 50 + (ids.length - new Set(n.map((x) => x[2])).size) * 50
    + ids.filter((id) => seen.includes(id)).length * 10 + (wide === 1 || wide === 2 ? 0 : 6) + Math.max(0, count(n.map((x) => x[1])) - 2) * 4
    + (n.some((x) => x[0] === 'light') ? 0 : 4) + (n.some((x) => x[0] === 'dark') ? 0 : 4) + Math.max(0, count(n.map((x) => x[0])) - 3) * 3;
}
/** The best of many random hangings, leaving out what recent visits opened with. */
export function pick(seen: string[] = [], random = Math.random) {
  let best: string[] = [], low = Infinity;
  for (let i = 0; i < 700 && low > 0; i++) {
    const pool = photos.map((x) => x.id), five = Array.from({ length: 5 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]), f = flaws(five, seen);
    if (f < low) { low = f; best = five; }
  }
  return best;
}

const NOW = 'photography-opening', BEFORE = 'photography-seen', RECENT = 15;
const read = (s: () => Storage, key: string): string[] => { try { const v = JSON.parse(s().getItem(key) ?? '[]'); return Array.isArray(v) ? v.filter((id) => byId[id]) : []; } catch { return []; } };
const write = (s: () => Storage, key: string, v: string[]) => { try { s().setItem(key, JSON.stringify(v)); } catch { /* private window: a new opening on each load */ } };
let now: string[] | null = null;
export function opening() {
  if (now) return now;
  now = read(() => sessionStorage, NOW);
  if (now.length === 5) return now;
  const seen = read(() => localStorage, BEFORE);
  now = pick(seen);
  write(() => sessionStorage, NOW, now); write(() => localStorage, BEFORE, [...now, ...seen].slice(0, RECENT));
  return now;
}
/** Every photograph, beginning with the opening and mixing collections and motifs from there. */
export function mixed(first: string[]) {
  const out = [...first], left = photos.map((p) => p.id).filter((id) => !first.includes(id));
  while (left.length) {
    const near = out.slice(-4), rest = (id: string) => left.filter((x) => byId[x].collection === byId[id].collection).length;
    const cost = (id: string) => near.filter((x) => note(x)[2] === note(id)[2]).length * 9 + near.filter((x) => byId[x].collection === byId[id].collection).length * 4 + near.filter((x) => note(x)[1] === note(id)[1]).length - rest(id) * 1.2;
    left.sort((a, b) => cost(a) - cost(b)); out.push(left.shift()!);
  }
  return out;
}
