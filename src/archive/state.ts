import { useSyncExternalStore } from 'react';
import { byId, category, projects, type CategoryId, type Project } from './projects';

/**
 * Everything the visitor has chosen. The open project is in the address (#id), so it can be
 * shared and the browser's Back button closes it. The rest is kept for the length of the visit.
 */
export type View = { selected: string; open: string | null; category: CategoryId | 'all'; query: string; tech: string; scroll: number };
const KEY = 'engineering-archive';
const fresh: View = { selected: projects[0].id, open: null, category: 'all', query: '', tech: '', scroll: 0 };
let view: View = fresh;
const heard = new Set<() => void>();
export const get = () => view;
export function set(v: Partial<View>) {
  view = { ...view, ...v }; heard.forEach((f) => f());
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...view, open: null })); } catch { /* private window */ }
}
export const useView = <T,>(pick: (v: View) => T) => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => pick(view), () => pick(fresh));

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const haystack = new Map(projects.map((p) => [p.id, fold([p.title, p.subtitle, category(p), p.year, p.status, p.summary, ...(p.technologies ?? []), ...(p.parts ?? [])].join(' '))]));
export function matching({ category, query, tech }: Pick<View, 'category' | 'query' | 'tech'>): Project[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return projects.filter((p) => (category === 'all' || p.categories.includes(category)) && (!tech || p.technologies?.includes(tech)) && words.every((w) => haystack.get(p.id)!.includes(w)));
}
/** Changes the filters. The preview moves on only if the project it shows is no longer listed. */
export function filter(v: Partial<Pick<View, 'category' | 'query' | 'tech'>>) {
  const next = { ...view, ...v }, list = matching(next);
  set({ ...v, scroll: 0, ...(list.length && !list.some((p) => p.id === view.selected) ? { selected: list[0].id } : {}) });
}

/* ---------- the address ------------------------------------------------------- */
const inAddress = () => { const id = decodeURIComponent(location.hash.slice(1)); return byId[id] ? id : null; };
const bare = () => location.pathname + location.search;
export function open(id: string) {
  if (view.open === id) return;
  // From the archive a project is a new step in the history. From project to project it is not,
  // so one press of Back always leads to the archive.
  if (view.open) history.replaceState(history.state, '', `#${id}`); else history.pushState({ archive: true }, '', `#${id}`);
  set({ selected: id, open: id });
}
export function close() {
  if (!view.open) return;
  if (history.state?.archive) history.back(); // popstate does the rest
  else { history.replaceState(null, '', bare()); set({ open: null }); }
}
export function start() {
  try { const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); if (kept && byId[kept.selected]) view = { ...fresh, ...kept, open: null }; } catch { /* first visit */ }
  const id = inAddress(); if (id) view = { ...view, selected: id, open: id };
  const follow = () => { const at = inAddress(); if (at !== view.open) set(at ? { open: at, selected: at } : { open: null }); };
  addEventListener('popstate', follow); addEventListener('hashchange', follow);
}
