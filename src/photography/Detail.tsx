import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from './asset';
import { frame } from './compose';
import { Arrow } from './Dock';
import { byId, collections } from './photos';
import { close, list, mode, show, step, useView } from './state';

/** What is known about the selected photograph, beside it or below it. Empty fields are left out. */
export function Detail() {
  const id = useView((v) => v.selected), open = useView((v) => v.open);
  const w = useView((v) => v.w), h = useView((v) => v.h), now = useView((v) => v.collection), film = useRef<HTMLUListElement>(null);
  const [kept, setKept] = useState(id), box = useRef<HTMLDivElement>(null), shut = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (id) setKept(id); }, [id]);
  useEffect(() => { if (id) shut.current?.focus({ preventScroll: true }); }, [!!id]); // eslint-disable-line
  useEffect(() => {
    if (!id) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key) || (e.key === ' ' && !(e.target as Element).closest('button'))) e.preventDefault(); // the page behind stays where it is
      else if (e.key === 'Tab') { // stay with the photograph until it is put back
        const b = [...box.current!.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])')], i = b.indexOf(document.activeElement as HTMLElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [id]);
  // The page behind does not scroll while a photograph is up.
  useEffect(() => {
    const el = box.current; if (!el || !id) return;
    const stay = (e: Event) => { if (!(e.target as Element).closest('.film, .info')) e.preventDefault(); };
    el.addEventListener('wheel', stay, { passive: false }); el.addEventListener('touchmove', stay, { passive: false });
    return () => { el.removeEventListener('wheel', stay); el.removeEventListener('touchmove', stay); };
  }, [id]);
  // The strip follows the photograph.
  const was = useRef(false);
  useEffect(() => { const ul = film.current, b = id && ul?.querySelector<HTMLElement>(`[data-film="${id}"]`); if (ul && b) ul.scrollTo({ left: b.offsetLeft - (ul.clientWidth - b.offsetWidth) / 2, behavior: was.current && !mode.flat ? 'smooth' : 'instant' }); was.current = !!id; }, [id]);
  // A sideways swipe on the photograph turns it over.
  const touch = useRef([0, 0]);
  const p = byId[id ?? kept ?? ''];
  if (!p || !w) return null;
  const r = frame(w, h, p.ratio), ids = list(now), at = Math.max(0, ids.indexOf(p.id)), x = p.exif ?? {};
  const px = (o: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: o.x, top: o.y, width: o.w, height: o.h });
  const settings = [x.focalLength, x.aperture, x.shutter, x.iso && `ISO\u00a0${x.iso}`].filter(Boolean).map((t) => String(t).replace(' ', '\u00a0')).join('   ');
  return (
    <div ref={box} className={`detail${open ? ' open' : ''}${id ? ' on' : ''}${r.side ? ' side' : ''}`} role="dialog" aria-modal="true" aria-label={p.title} aria-hidden={!id} inert={!id} onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={(e) => { if ((e.target as Element).closest('.film')) return; const t = e.changedTouches[0], d = t.clientX - touch.current[0]; if (Math.abs(d) > 45 && Math.abs(d) > 1.5 * Math.abs(t.clientY - touch.current[1])) step(d < 0 ? 1 : -1); }}>
      <div className="print" role="img" aria-label={p.alt} style={px(r)}
        >
        {mode.flat && id && <img key={id} src={asset(p.src)} alt="" style={{ backgroundImage: `url(${asset(p.thumbnail)})` }} />}
      </div>
      <div className="info" style={px(r.info)} key={p.id}>
        <div className="words" aria-live="polite">
          <h2>{p.title}</h2>
          {p.description && <p className="story">{p.description}</p>}
          <dl>
            {p.date && <div><dt>Taken</dt><dd>{p.date}</dd></div>}
            {p.location && <div><dt>Place</dt><dd>{p.location}</dd></div>}
            <div><dt>Collection</dt><dd>{collections.find((c) => c.id === p.collection)!.name}</dd></div>
            {x.camera && <div><dt>Camera</dt><dd>{x.camera}</dd></div>}
            {x.lens && <div><dt>Lens</dt><dd>{x.lens}</dd></div>}
            {settings && <div><dt>Settings</dt><dd className="set">{settings}</dd></div>}
          </dl>
        </div>
      </div>
      <button type="button" className="go-back" onClick={() => step(-1)} aria-label="Previous photograph"><Arrow back /></button>
      <button type="button" className="go-on" onClick={() => step(1)} aria-label="Next photograph"><Arrow /></button>
      <p className="count" aria-live="polite">{at + 1} of {ids.length}</p>
      <ul className="film" ref={film} aria-label="Photographs in this collection">
        {id && ids.map((k) => <li key={k}><button type="button" tabIndex={-1} data-film={k} aria-label={byId[k].title} aria-current={k === id ? 'true' : undefined} onClick={() => show(k)}><img src={asset(byId[k].thumbnail)} alt="" loading="lazy" decoding="async" style={{ aspectRatio: byId[k].ratio }} /></button></li>)}
      </ul>
      <button type="button" className="shut" ref={shut} onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" /></svg>Close</button>
    </div>
  );
}
