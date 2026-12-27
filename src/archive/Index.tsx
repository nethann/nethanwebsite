import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { asset } from '../photography/asset';
import { Links, Tags } from './Detail';
import { categories, category as categoryName, poster, technologies, type Project } from './projects';
import { filter, get, open, set, useView } from './state';

/** The list of projects. It scrolls on its own and remembers where it was. */
export function Index({ list, small, apart }: { list: Project[]; small: boolean; apart: (id: string) => void }) {
  const { selected, category, query, tech } = { selected: useView((v) => v.selected), category: useView((v) => v.category), query: useView((v) => v.query), tech: useView((v) => v.tech) };
  const box = useRef<HTMLDivElement>(null!), search = useRef<HTMLInputElement>(null!);
  useLayoutEffect(() => { box.current.scrollTop = get().scroll; }, []);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } box.current.scrollTop = 0; }, [category, query, tech]);
  useEffect(() => { let t = 0, u = 0; const el = box.current, f = () => { el.classList.add('moving'); clearTimeout(t); clearTimeout(u); t = window.setTimeout(() => set({ scroll: el.scrollTop }), 120); u = window.setTimeout(() => el.classList.remove('moving'), 900); }; el.addEventListener('scroll', f, { passive: true }); return () => el.removeEventListener('scroll', f); }, []);
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => { if (e.key === '/' && !get().open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) { e.preventDefault(); search.current.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  // Arrow keys walk through the list from anywhere in it, and from the search field into it.
  const keys = (e: KeyboardEvent) => {
    const rows = [...box.current.querySelectorAll<HTMLElement>('.row')], i = rows.indexOf(document.activeElement as HTMLElement);
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' && i >= 0 ? 0 : e.key === 'End' && i >= 0 ? rows.length - 1 : null;
    if (to === null || (i < 0 && document.activeElement !== search.current)) return;
    e.preventDefault(); if (to < 0) search.current.focus(); else rows[Math.min(to, rows.length - 1)]?.focus();
  };

  return (
    <section className="index" aria-label="Project index" onKeyDown={keys}>
      <div className="head">
        <h1>Engineering Archive</h1>
        <div className="cats" role="group" aria-label="Category">
          {[{ id: 'all' as const, name: 'All' }, ...categories].map((c) => <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => filter({ category: c.id })}>{c.name}</button>)}
        </div>
        <div className="find">
          <input ref={search} type="search" placeholder="Search projects" aria-label="Search projects" value={query} onChange={(e) => filter({ query: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) open(list.find((p) => p.id === selected)?.id ?? list[0].id); if (e.key === 'Escape' && query) { e.stopPropagation(); filter({ query: '' }); } }} />
          <select aria-label="Technology" value={tech} onChange={(e) => filter({ tech: e.target.value })}><option value="">Any technology</option>{technologies.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
      </div>
      <div className="list" ref={box}>
        <ul>
          {list.map((p) => {
            const on = p.id === selected;
            return (
              <li key={p.id} className={on ? 'on' : undefined}>
                <a className="row" id={`row-${p.id}`} href={`#${p.id}`} aria-current={on ? 'true' : undefined} aria-expanded={small ? on : undefined}
                  onFocus={(e) => { if (!small && e.currentTarget.matches(':focus-visible')) set({ selected: p.id }); }}
                  onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (small) set({ selected: on ? '' : p.id }); else if (on && !e.detail) open(p.id); /* Enter */ else set({ selected: p.id }); }}
                  onDoubleClick={() => { if (!small) open(p.id); }}>
                  <span className="name">{p.title}</span><span className="kind">{categoryName(p)}</span><span className="year">{p.year}</span>
                </a>
                {small && on && (
                  <div className="peek">
                    <img className="slot" src={asset(poster(p.id))} alt="" width={1200} height={900} />
                    <p>{p.summary}</p><Tags p={p} />
                    <div className="more"><button type="button" className="view" onClick={() => open(p.id)}>View Project</button>{p.exhibit.kind === 'model' && <button type="button" className="view" onClick={() => apart(p.id)}>Take apart</button>}<Links p={p} /></div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {!list.length && <div className="none"><p>Nothing matches these filters.</p><button type="button" className="view" onClick={() => { filter({ query: '', tech: '', category: 'all' }); }}>Show every project</button></div>}
      </div>
      <p className="count" aria-live="polite">{list.length === 1 ? '1 project' : `${list.length} projects`}</p>
    </section>
  );
}
