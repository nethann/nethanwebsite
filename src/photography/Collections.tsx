import { useEffect, useRef } from 'react';
import { startOf } from './layout';
import { collections, type CollectionId } from './photos';
import { toSection } from './Sheet';
import { browse, get, mode, travel, useView } from './state';

/**
 * The foot of the page. Seven words: choosing one walks the visitor there through the gallery,
 * or moves the quick browse view to it. On the right, the change between the two views.
 */
export function Collections({ onPick }: { onPick?: (id: CollectionId) => void }) {
  const now = useView((v) => v.collection), busy = useView((v) => !!v.selected), sheet = useView((v) => v.sheet), row = useRef<HTMLUListElement>(null);
  // Where the line is wider than the window, the current name stays in view and the ends fade.
  useEffect(() => { const ul = row.current!, b = ul.querySelector<HTMLElement>('[aria-current]'); if (b) ul.scrollTo({ left: b.offsetLeft - (ul.clientWidth - b.offsetWidth) / 2, behavior: mode.flat ? 'instant' : 'smooth' }); }, [now]);
  useEffect(() => { const ul = row.current!, f = () => { ul.dataset.more = `${ul.scrollLeft > 6 ? 'l' : ''}${ul.scrollLeft < ul.scrollWidth - ul.clientWidth - 6 ? 'r' : ''}`; }; f(); ul.addEventListener('scroll', f, { passive: true }); const o = new ResizeObserver(f); o.observe(ul); return () => { ul.removeEventListener('scroll', f); o.disconnect(); }; }, []);
  const go = (id: CollectionId) => { if (get().sheet) toSection(id); else if (onPick) onPick(id); else travel.glide(startOf(id)); };
  return (
    <>
      <nav className={`collections${busy ? ' away' : ''}`} aria-label="Collections" inert={busy}>
        <ul ref={row}>{collections.map((c) => <li key={c.id}><button type="button" aria-current={c.id === now ? 'true' : undefined} onClick={() => go(c.id)}>{c.name}</button></li>)}</ul>
      </nav>
      <div className={`views${busy ? ' away' : ''}`} role="group" aria-label="View" inert={busy}>
        <button type="button" aria-pressed={!sheet} aria-label="Cinematic gallery" title="Cinematic gallery" onClick={() => browse(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7v9H3zM13 4h8v6h-8zM14 13h5v7h-5z" /></svg></button>
        <button type="button" aria-pressed={sheet} aria-label="Quick browse" title="Quick browse" onClick={() => browse(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" /></svg></button>
      </div>
    </>
  );
}
