import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from './asset';
import { byId, collections } from './photos';
import { close, frame, mode, step, useView } from './state';

/** What is known about the selected photograph, beside it or below it. Empty fields are left out. */
export function Detail() {
  const id = useView((v) => v.selected), open = useView((v) => v.open);
  const [size, setSize] = useState(() => [innerWidth, innerHeight]);
  const [kept, setKept] = useState(id), box = useRef<HTMLDivElement>(null), shut = useRef<HTMLButtonElement>(null);
  useEffect(() => { const f = () => setSize([innerWidth, innerHeight]); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { if (id) setKept(id); }, [id]);
  useEffect(() => { if (id) shut.current?.focus({ preventScroll: true }); }, [!!id]); // eslint-disable-line
  useEffect(() => {
    if (!id) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Tab') { // stay with the photograph until it is put back
        const b = [...box.current!.querySelectorAll<HTMLElement>('button')], i = b.indexOf(document.activeElement as HTMLElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [id]);
  // A sideways swipe on the photograph turns it over.
  const touch = useRef(0);
  const p = byId[id ?? kept ?? ''];
  if (!p) return null;
  const r = frame(size[0], size[1], p.ratio), x = p.exif ?? {};
  const px = (o: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: o.x, top: o.y, width: o.w, height: o.h });
  const settings = [x.focalLength, x.aperture, x.shutter, x.iso && `ISO\u00a0${x.iso}`].filter(Boolean).map((t) => String(t).replace(' ', '\u00a0')).join('   ');
  return (
    <div ref={box} className={`detail${open ? ' open' : ''}${id ? ' on' : ''}${r.side ? ' side' : ''}`} role="dialog" aria-modal="true" aria-label={p.title} aria-hidden={!id} inert={!id} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="print" role="img" aria-label={p.alt} style={px(r)}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); }}>
        {mode.flat && id && <img key={id} src={asset(p.src)} alt="" style={{ backgroundImage: `url(${asset(p.thumbnail)})` }} />}
      </div>
      <div className="info" style={px(r.info)} data-lenis-prevent key={p.id}>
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
      <div className="turn"><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button></div>
      <button type="button" className="shut" ref={shut} onClick={close}>Close</button>
    </div>
  );
}
