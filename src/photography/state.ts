import gsap from 'gsap';
import { useSyncExternalStore } from 'react';
import { photos, type CollectionId } from './photos';
import { collectionAt, along, scrollFor, standFor, startOf } from './layout';

/** Values that change every frame. The 3D reads them directly, without React. */
export const gallery = {
  /** Scroll position, 0 to 1, after smoothing. */
  t: 0,
  /** Lights coming up when the visitor enters. */
  awake: 0,
  /** 0 in the gallery, 1 when the selected photograph has settled in front of the visitor. */
  focus: 0,
  /** Turning the selected photograph over to the next one, in half turns. */
  flip: 0,
  /** How far the room is blurred and dimmed. */
  veil: 0,
};

/** Values the page shows. */
type View = { selected: string | null; open: boolean; hover: string | null; collection: CollectionId; /** Quick browse is open. */ sheet: boolean };
let view: View = { selected: null, open: false, hover: null, collection: 'landscapes', sheet: false };
const heard = new Set<() => void>();
export const get = () => view;
export const set = (v: Partial<View>) => { if (Object.keys(v).every((k) => view[k as keyof View] === v[k as keyof View])) return; view = { ...view, ...v }; heard.forEach((f) => f()); };
export const useView = <T,>(pick: (v: View) => T) => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => pick(view), () => pick(view));

/** The page's scroll, supplied by Page.tsx. `jump` moves without animation, `glide` travels there. */
export const travel = { jump: (_: number) => {}, glide: (_: number) => {}, lock: (_: boolean) => {} };
export const move = (t: number) => { gallery.t = t; set({ collection: collectionAt(along(t)) }); };

/* ---------- the two views ------------------------------------------------------ */
/** The collection the visitor stood in when quick browse opened. */
let left: CollectionId = 'landscapes';
/** Changes between the cinematic gallery and quick browse. The walk waits where the visitor left it, or continues at the collection chosen meanwhile. */
export function browse(on: boolean) {
  if (view.selected || view.sheet === on) return;
  if (on) { left = view.collection; travel.lock(true); set({ sheet: true, hover: null }); return; }
  const to = view.collection;
  if (to !== left) { if (mode.flat) document.getElementById(to)?.scrollIntoView(); else { const t = startOf(to); travel.jump(t); move(t); } }
  set({ sheet: false }); travel.lock(false);
}
/** Pictures lie flat on the page, without the 3D flight. */
export const plain = () => mode.flat || view.sheet;

/* ---------- the selection ----------------------------------------------------- */
let film: gsap.core.Timeline | null = null, turning = false, from: HTMLElement | null = null;

/** Flat pages (reduced motion, no 3D) use the same state without the flight. */
export const mode = { flat: false };

export function select(id: string) {
  if (view.selected) return;
  from = document.activeElement as HTMLElement | null;
  travel.lock(true);
  set({ selected: id, hover: null });
  if (plain()) { set({ open: true }); return; }
  film?.kill(); gallery.flip = 0;
  // The print leaves its place, turns once and comes to rest. Its words follow it.
  film = gsap.timeline({ onReverseComplete: done })
    .fromTo(gallery, { focus: 0 }, { focus: 1, duration: 1.9, ease: 'power3.inOut' }, 0)
    .fromTo(gallery, { veil: 0 }, { veil: 1, duration: 1.5, ease: 'sine.inOut' }, 0.05)
    .call(() => { if (film && !film.reversed()) set({ open: true }); }, undefined, 1.5);
}
function done() {
  // Focus returns to the photograph's own entry when it was opened with the keyboard, also after Next.
  const entry = (from?.dataset?.id || from?.dataset?.thumb) && view.selected ? document.querySelector<HTMLElement>(view.sheet ? `[data-thumb="${view.selected}"]` : `.index [data-id="${view.selected}"]`) : from;
  from = null;
  set({ selected: null, open: false }); if (!view.sheet) travel.lock(false);
  requestAnimationFrame(() => entry?.focus?.({ preventScroll: true })); // once the page behind can take it again
}

export function close() {
  if (!view.selected || turning) return;
  set({ open: false });
  if (view.sheet && !mode.flat) { flight.back(done); return; }
  if (mode.flat || !film) { done(); return; }
  // The same film, run backwards.
  gsap.delayedCall(film.progress() > 0.8 ? 0.22 : 0, () => film?.timeScale(1.12).reverse());
}

/** Supplied by Detail.tsx: carries a photograph of quick browse back to its place. */
export const flight = { back: (then: () => void) => then() };

/** Turns the photograph over: the other side is the next one. The room follows behind the blur. */
export function step(by: 1 | -1) {
  if (!view.selected || !view.open || turning) return;
  const i = photos.findIndex((p) => p.id === view.selected), next = photos[(i + by + photos.length) % photos.length].id;
  if (plain()) { set({ selected: next }); return; }
  turning = true; set({ open: false });
  const t = scrollFor(standFor(next)); travel.jump(t);
  gsap.timeline({ onComplete: () => { turning = false; gallery.flip = 0; } })
    .to(gallery, { t, duration: 1.3, ease: 'sine.inOut', onUpdate: () => move(gallery.t) }, 0)
    .to(gallery, { flip: by, duration: 0.62, ease: 'power2.in' }, 0.12)
    .call(() => { set({ selected: next }); gallery.flip = -by; })
    .to(gallery, { flip: 0, duration: 0.8, ease: 'power3.out' })
    .call(() => set({ open: true }), undefined, '-=0.3');
}

/** The rectangle the selected photograph settles into, and the space beside or below it for its words. */
export function frame(w: number, h: number, ratio: number) {
  if (w / h > 1.05 && w >= 760) {
    const info = Math.min(400, Math.max(250, w * 0.24)), gap = w * 0.045, room = w - 2 * w * 0.045 - info - gap, tall = h - 2 * Math.max(66, h * 0.085);
    const ph = Math.min(tall, room / ratio), pw = ph * ratio, x = (w - pw - gap - info) / 2;
    return { side: true, x, y: (h - ph) / 2 + 6, w: pw, h: ph, info: { x: x + pw + gap, y: (h - ph) / 2 + 6, w: info, h: ph } };
  }
  const top = 66, ph = Math.min(h * 0.55, (w - 32) / ratio), pw = ph * ratio;
  return { side: false, x: (w - pw) / 2, y: top, w: pw, h: ph, info: { x: 20, y: top + ph + 22, w: w - 40, h: h - top - ph - 22 } };
}
