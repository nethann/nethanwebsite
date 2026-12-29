import { useEffect, useRef } from 'react';
import { collections } from './photos';
import { choose, list, look, rooms, turn, useView, type Choice } from './state';

const all: { id: Choice; name: string }[] = [{ id: 'all', name: 'All' }, ...collections];
export const Arrow = ({ back = false }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? 'M15 4 7 12l8 8' : 'm9 4 8 8-8 8'} /></svg>;

/** The foot of the page: which arrangement, which collection, and the two ways of looking. */
export function Dock() {
  const now = useView((v) => v.collection), busy = useView((v) => !!v.selected || v.past), scene = useView((v) => v.scene), kind = useView((v) => v.look), inside = useView((v) => v.inside);
  const n = useView((v) => (v.w ? rooms().length : 1)), row = useRef<HTMLUListElement>(null);
  // On narrow screens the names slide sideways; the chosen one is always in view.
  useEffect(() => { const ul = row.current!, b = ul.querySelector<HTMLElement>('[aria-pressed="true"]')!; ul.scrollTo({ left: b.offsetLeft - (ul.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [now]);
  useEffect(() => { const ul = row.current!, f = () => { ul.dataset.more = `${ul.scrollLeft > 6 ? 'l' : ''}${ul.scrollLeft < ul.scrollWidth - ul.clientWidth - 6 ? 'r' : ''}`; }; f(); ul.addEventListener('scroll', f, { passive: true }); const o = new ResizeObserver(f); o.observe(ul); return () => { ul.removeEventListener('scroll', f); o.disconnect(); }; }, []);
  const paged = inside && kind === 'gallery' && n > 1;
  return (
    <nav className={`dock${busy ? ' away' : ''}`} aria-label="Gallery" inert={busy}>
      <div className={`pages${paged ? ' on' : ''}`} inert={!paged}>
        <button type="button" onClick={() => turn(-1)} aria-label="Previous photographs"><Arrow back /></button>
        <span aria-live="polite"><span className="sr">Arrangement </span>{scene + 1} of {n}</span>
        <button type="button" onClick={() => turn(1)} aria-label="More photographs"><Arrow /></button>
      </div>
      <ul ref={row}>{all.map((c) => <li key={c.id}><button type="button" aria-pressed={c.id === now} onClick={() => choose(c.id)}>{c.name}<small><span className="sr">, </span>{list(c.id).length}<span className="sr"> photographs</span></small></button></li>)}</ul>
      <div className="looks" role="group" aria-label="View">
        <button type="button" aria-pressed={kind === 'gallery'} aria-label="Cinematic gallery" title="Cinematic gallery" onClick={() => look('gallery')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7v9H3zM13 4h8v6h-8zM14 13h5v7h-5z" /></svg></button>
        <button type="button" aria-pressed={kind === 'sheet'} aria-label="Contact sheet" title="Contact sheet" onClick={() => look('sheet')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" /></svg></button>
      </div>
    </nav>
  );
}
