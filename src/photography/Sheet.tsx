import { useEffect, useMemo, useRef, useState } from 'react';
import { asset } from './asset';
import { contact } from './compose';
import { byId, collections } from './photos';
import { list, select, useView } from './state';

/** The contact sheet: every photograph of the collection at its own proportions, in three to five columns. */
export function Sheet() {
  const now = useView((v) => v.collection), laid = useView((v) => v.laid), held = useView((v) => v.selected), box = useRef<HTMLUListElement>(null), [w, setW] = useState(0);
  useEffect(() => { const f = () => setW(box.current!.clientWidth), o = new ResizeObserver(f); f(); o.observe(box.current!); return () => o.disconnect(); }, []);
  const ids = list(now), { cells, height } = useMemo(() => contact(ids, w || 1000), [ids, w]);
  return (
    <section className={`sheet${laid ? ' laid' : ''}${held ? ' held' : ''}`} aria-label="Contact sheet">
      <h2>{collections.find((c) => c.id === now)?.name ?? 'All photographs'}</h2>
      <ul className="cells" ref={box} style={{ height }}>
        {ids.map((id) => {
          const p = byId[id], r = cells.get(id)!;
          return (
            <li key={id} style={{ width: r.w, transform: `translate(${r.x}px, ${r.y}px)` }}>
              <button type="button" data-thumb={id} className={held === id ? 'out' : undefined} aria-label={`${p.title}. ${p.alt}`} onClick={() => select(id)}>
                <img src={asset(r.w > 300 ? p.medium : p.thumbnail)} alt="" width={Math.round(1000 * p.ratio)} height={1000} loading="lazy" decoding="async" style={{ height: r.h }} />
                <span>{p.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
