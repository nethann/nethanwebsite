import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from './asset';
import { collections, photos, type CollectionId } from './photos';
import { gallery, get, mode, select, set, useView } from './state';

const section = (id: string) => document.querySelector<HTMLElement>(`.sheet [data-section="${id}"]`);
/** Until a chosen section has been reached, passing the others does not count. */
let heading: CollectionId | null = null, wait = 0;
export function toSection(id: CollectionId) {
  const box = document.querySelector('.sheet')!; heading = id; set({ collection: id });
  clearTimeout(wait); wait = window.setTimeout(() => { heading = null; }, 1200);
  box.scrollTo({ top: section(id)!.offsetTop - 84, behavior: mode.flat ? 'instant' : 'smooth' });
}

/** Quick browse: all photographs at their own proportions, collection by collection, over the resting gallery. */
export function Sheet() {
  const on = useView((v) => v.sheet), held = useView((v) => v.selected), [made, setMade] = useState(false), box = useRef<HTMLDivElement>(null), last = useRef<string | null>(null);
  useEffect(() => { if (on) setMade(true); }, [on]);
  useEffect(() => {
    if (!on || !made) return;
    // Open at the collection the visitor was walking through; keep the place if it is still the same one.
    const now = get().collection, start = now === collections[0].id && gallery.t < 0.1;
    if (last.current !== now) box.current!.scrollTop = start ? 0 : section(now)!.offsetTop - 84;
    return () => { last.current = get().collection; };
  }, [on, made]);
  // Next and Previous keep their picture on the sheet in view, so closing returns to it.
  useEffect(() => { if (on && held) document.querySelector(`[data-thumb="${held}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }, [on, held]);
  const scroll = () => {
    if (!get().sheet || heading) return;
    const el = box.current!, line = el.scrollTop + el.clientHeight * 0.4; let now = collections[0].id;
    for (const c of collections) if (section(c.id)!.offsetTop < line) now = c.id;
    if (el.scrollTop + el.clientHeight > el.scrollHeight - 4) now = collections[collections.length - 1].id;
    set({ collection: now });
  };
  return (
    <div ref={box} className={`sheet${on && made ? ' on' : ''}${held ? ' held' : ''}`} role="region" aria-label="Quick browse" tabIndex={-1} inert={!on || !!held} onScroll={scroll} data-lenis-prevent>
      {made && collections.map((c) => {
        const list = photos.filter((p) => p.collection === c.id);
        return (
          <section key={c.id} data-section={c.id} aria-labelledby={`q-${c.id}`}>
            <h2 id={`q-${c.id}`}>{c.name}</h2>
            <ul>{list.map((p) => (
              <li key={p.id} style={{ '--r': p.ratio } as CSSProperties}>
                <button type="button" data-thumb={p.id} className={held === p.id ? 'out' : undefined} aria-label={`${p.title}. ${p.alt}`} onClick={() => select(p.id)}>
                  <img src={asset(p.thumbnail)} srcSet={`${asset(p.thumbnail)} ${Math.round(560 * Math.min(1, p.ratio))}w, ${asset(p.medium)} ${Math.round(1280 * Math.min(1, p.ratio))}w`} sizes="(max-width: 760px) 45vw, 24vw" alt="" loading="lazy" decoding="async" />
                  <span>{p.title}</span>
                </button>
              </li>))}
            </ul>
          </section>);
      })}
    </div>
  );
}
