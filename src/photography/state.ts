import gsap from 'gsap';
import { useSyncExternalStore } from 'react';
import { compose, contact, entrance, hang, scenes, type Place, type Rect } from './compose';
import { mixed, opening } from './opening';
import { photos, type CollectionId } from './photos';

export type Choice = 'all' | CollectionId;
/** Values that change every frame. The 3D reads them directly, without React. */
export const gallery = {
  /** Lights coming up when the visitor enters. */
  awake: 0,
  /** 0 at the opening, 1 inside the gallery. */
  k: 0,
  /** 0 in the gallery, 1 when the selected photograph has settled in front of the visitor. */
  focus: 0,
  /** Turning the selected photograph over to another one, in half turns. */
  flip: 0,
  /** How far the room is blurred and dimmed. */
  veil: 0,
  /** Which way the last change of arrangement went: 1 onward, -1 back. */
  dir: 1,
};
/** Places in the room, and prints that should appear somewhere at once. */
export const walls = { opening: new Map<string, Place>(), room: new Map<string, Place>(), snap: new Map<string, Place>(), at: 0 };

/** Values the page shows. */
type View = { selected: string | null; open: boolean; hover: string | null; collection: Choice; scene: number; look: 'gallery' | 'sheet'; laid: boolean; inside: boolean; past: boolean; w: number; h: number; canvas: number };
let view: View = { selected: null, open: false, hover: null, collection: 'all', scene: 0, look: 'gallery', laid: false, inside: false, past: false, w: 0, h: 0, canvas: 0 };
const heard = new Set<() => void>();
export const get = () => view;
export const set = (v: Partial<View>) => { if (Object.keys(v).every((k) => view[k as keyof View] === v[k as keyof View])) return; view = { ...view, ...v }; heard.forEach((f) => f()); };
export const useView = <T,>(pick: (v: View) => T) => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => pick(view), () => pick(view));
/** Reduced motion or no 3D: the same page with the pictures in the page itself. */
export const mode = { flat: false };
/** Supplied by Page.tsx. */
export const travel = { enter: () => {}, scroll: (_: number) => {}, ground: () => 0 };

/* ---------- what hangs where ----------------------------------------------------- */
const lists = new Map<Choice, string[]>();
export const list = (c: Choice = view.collection) => { let l = lists.get(c); if (!l) lists.set(c, (l = c === 'all' ? mixed(opening()) : photos.filter((p) => p.collection === c).map((p) => p.id))); return l; };
export const rooms = (c: Choice = view.collection) => (view.w ? scenes(list(c), view.w, view.h) : [list(c).slice(0, 5)]);
const sceneOf = (id: string, c: Choice = view.collection) => Math.max(0, rooms(c).findIndex((s) => s.includes(id)));
export const thumb = (id: string) => document.querySelector<HTMLElement>(`[data-thumb="${id}"]`);
const box = (id: string): Rect | null => { const r = thumb(id)?.querySelector('img')?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
const flatPlace = (id: string, r: Rect) => hang(id, r, view.w, view.canvas || view.h, { depth: 9, turn: 0, wait: 0 });

/** Works out every place again. Called when the arrangement, the way of looking or the window changes. */
export function arrange(dir = 0) {
  if (!view.w) return;
  if (dir) gallery.dir = dir;
  const ch = view.canvas || view.h, o = new Map<string, Place>(), r = new Map<string, Place>();
  entrance(opening(), view.w, view.h).forEach((q, id) => o.set(id, hang(id, q, view.w, ch, { dim: 0.72 })));
  if (view.look === 'gallery') compose(rooms()[view.scene] ?? [], view.w, view.h).forEach((q, id) => r.set(id, hang(id, q, view.w, ch)));
  walls.opening = o; walls.room = r; walls.at = performance.now();
}
export function resize(w: number, h: number) {
  if (w === view.w && h === view.h) return;
  const keep = rooms()[view.scene]?.[0]; set({ w, h }); set({ scene: keep ? sceneOf(keep) : 0 }); arrange();
}

export function choose(c: Choice) {
  if (view.selected) return;
  const same = c === view.collection, order = ['all', ...new Set(photos.map((p) => p.collection))];
  const dir = order.indexOf(c) >= order.indexOf(view.collection) ? 1 : -1;
  if (!same) { set({ collection: c, scene: 0, hover: null }); arrange(dir); }
  if (!view.inside || view.past) travel.enter(); else if (view.look === 'sheet') travel.scroll(travel.ground());
}
/** To the next or previous arrangement of the collection. After the last comes the first. */
export function turn(by: 1 | -1) {
  const n = rooms().length; if (view.selected || view.look !== 'gallery' || n < 2) return;
  set({ scene: (view.scene + by + n) % n, hover: null }); arrange(by);
}

/* ---------- two ways of looking --------------------------------------------------- */
let switching: gsap.core.Tween | null = null;
export function look(to: 'gallery' | 'sheet') {
  if (to === view.look || view.selected) return;
  switching?.kill();
  if (!view.inside || view.past) travel.enter();
  if (to === 'sheet') {
    // The sheet opens at the photographs the visitor was looking at, and those prints fly to their cells.
    const here = view.inside ? rooms()[view.scene] : [];
    set({ look: 'sheet', laid: mode.flat, hover: null });
    requestAnimationFrame(() => {
      const cells = contact(list(), document.querySelector<HTMLElement>('.sheet .cells')?.clientWidth ?? view.w).cells, top = Math.min(...here.map((id) => cells.get(id)?.y ?? 0));
      if (view.inside) travel.scroll(travel.ground() + (Number.isFinite(top) ? top : 0));
      if (mode.flat) return;
      requestAnimationFrame(() => {
        walls.room = new Map(here.flatMap((id) => { const r = box(id); return r ? [[id, flatPlace(id, r)] as const] : []; })); walls.at = performance.now();
        switching = gsap.delayedCall(0.62, () => { set({ laid: true }); switching = gsap.delayedCall(0.5, () => { walls.room = new Map(); }); });
      });
    });
    return;
  }
  // Back to the arrangement that holds the first print now on screen.
  const seen = list().filter((id) => { const r = box(id); return r && r.y + r.h * 0.5 > 70 && r.y < view.h - 90; }), near = seen.sort((a, b) => list().indexOf(a) - list().indexOf(b))[0], down = scrollY > travel.ground() + 40;
  if (!mode.flat && view.inside) for (const id of seen) walls.snap.set(id, flatPlace(id, box(id)!));
  set({ look: 'gallery', laid: false, scene: near && down ? sceneOf(near) : view.scene < rooms().length && !down ? 0 : view.scene, hover: null });
  arrange(); travel.scroll(travel.ground());
}

/* ---------- the selection ---------------------------------------------------------- */
let film: gsap.core.Timeline | null = null, turning = false, queued: string | null = null, heading: string | null = null;
const lift = (id: string) => { const r = box(id); if (r) { const p = flatPlace(id, r); walls.snap.set(id, p); walls.room = new Map([[id, p]]); } };

export function select(id: string) {
  if (view.selected) return;
  if (view.look === 'sheet' && !mode.flat) lift(id);
  // At the opening the photograph belongs to All, whatever was chosen last.
  if (!list().includes(id)) { set({ collection: 'all', scene: 0 }); arrange(); }
  set({ selected: id, hover: null });
  if (mode.flat) { set({ open: true }); return; }
  film?.kill(); gallery.flip = 0;
  // The print leaves its place, turns once and comes to rest. Its words follow it.
  film = gsap.timeline({ onReverseComplete: done })
    .fromTo(gallery, { focus: 0 }, { focus: 1, duration: 1.3, ease: 'power3.inOut' }, 0)
    .fromTo(gallery, { veil: 0 }, { veil: 1, duration: 1, ease: 'sine.inOut' }, 0.05)
    .call(() => { if (film && !film.reversed()) set({ open: true }); }, undefined, 0.98);
}
function done() {
  const id = view.selected!; turning = false; queued = heading = null;
  set({ selected: null, open: false });
  if (view.look === 'sheet') walls.room = new Map();
  (thumb(id) ?? document.querySelector<HTMLElement>(`[data-slot="${id}"]`))?.focus({ preventScroll: true });
}
export function close() {
  if (!view.selected || turning) { if (turning) queued = 'close'; return; }
  set({ open: false });
  if (mode.flat || !film) { done(); return; }
  if (view.look === 'sheet') lift(view.selected);
  gsap.delayedCall(film.progress() > 0.8 ? 0.14 : 0, () => film?.timeScale(1.15).reverse()); // the same film, run backwards
}
/** The room, or the sheet, moves to the new photograph behind the blur, so it can be put back there. */
function follow(id: string) {
  if (view.look === 'gallery') { if (view.inside && !rooms()[view.scene]?.includes(id)) { set({ scene: sceneOf(id) }); arrange(1); } return; }
  const r = box(id); if (r && (r.y < 70 || r.y + Math.min(r.h, 200) > view.h - 90)) travel.scroll(scrollY + r.y - view.h * 0.3);
}
/** Turns the photograph over: the other side is the one asked for. */
export function show(id: string) {
  if (!view.selected || id === view.selected) return;
  if (turning || !view.open) { queued = id; return; }
  if (mode.flat) { set({ selected: id }); follow(id); return; }
  const l = list(), a = l.indexOf(view.selected), b = l.indexOf(id), by = (b - a + l.length) % l.length <= l.length / 2 ? 1 : -1;
  turning = true; heading = id; set({ open: false });
  gsap.timeline({ onComplete: () => { turning = false; heading = null; const q = queued; queued = null; if (q === 'close') close(); else if (q) show(q); } })
    .to(gallery, { flip: by, duration: 0.34, ease: 'power2.in' }, 0.04)
    .call(() => { follow(id); if (view.look === 'sheet') lift(id); set({ selected: id }); gallery.flip = -by; })
    .to(gallery, { flip: 0, duration: 0.5, ease: 'power3.out' })
    .call(() => set({ open: true }), undefined, '-=0.2');
}
export function step(by: 1 | -1) { const l = list(), from = queued && queued !== 'close' ? queued : heading ?? view.selected; if (from) show(l[(l.indexOf(from) + by + l.length) % l.length]); }
