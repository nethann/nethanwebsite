import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as P } from 'react';
import { asset } from '../photography/asset';
import { Apart, Detail, Links, Tags } from './Detail';
import { Index } from './Index';
import { byId, poster, projects } from './projects';
import { close, get, matching, open as openProject, set, useView } from './state';
import type { Rect, Stage } from './Stage';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 859px)');
const rect = (el: Element | null | undefined): Rect | null => { const r = el?.getBoundingClientRect(); return r && r.width > 1 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; };

/** The page: index on the left, exhibit on the right, and the opened project over both. */
export function Archive() {
  const selected = useView((v) => v.selected), open = useView((v) => v.open), category = useView((v) => v.category), query = useView((v) => v.query), tech = useView((v) => v.tech);
  const list = useMemo(() => matching({ category, query, tech }), [category, query, tech]);
  const [small, setSmall] = useState(narrow.matches), [stage, setStage] = useState<Stage | null>(null), [shown, setShown] = useState(open), [flat, setFlat] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null!), fade = useRef<HTMLCanvasElement>(null!), root = useRef<HTMLDivElement>(null!), labels = useRef<HTMLDivElement>(null!), was = useRef<string | null>(null), split = useRef(false);
  const p = byId[selected] ?? list[0] ?? projects[0];
  useEffect(() => { const f = () => setSmall(narrow.matches); narrow.addEventListener('change', f); return () => narrow.removeEventListener('change', f); }, []);

  // The studio arrives after the list, which works without it. A small screen only needs it for an opened project.
  const need = !small || !!open;
  useEffect(() => {
    if (!need || stage || flat) return;
    let on = true;
    import('./Stage').then((m) => { if (!on) return; const s = new m.Stage(canvas.current, fade.current, reduced, () => { setStage(null); setFlat(true); }); setStage(s); Object.assign(window, { __stage: s }); }).catch((e) => { console.warn('no 3D graphics:', e.message); setFlat(true); });
    return () => { on = false; };
  }, [need, stage, flat]);
  useEffect(() => { document.documentElement.classList.toggle('flat', flat); }, [flat]);

  const place = useCallback(() => {
    if (!stage) return;
    stage.from = rect(root.current.querySelector('.index .slot') ?? root.current.querySelector('.preview .space')) ?? stage.from;
    const hero = root.current.querySelector('.detail:not(.leaving) .hero .space'), r = rect(hero); if (r) stage.to = { ...r, y: r.y + (hero!.closest('.detail') as HTMLElement).scrollTop };
    stage.wake();
  }, [stage]);
  useEffect(() => { const f = () => requestAnimationFrame(place); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [place]);

  // The caption is taller for some projects than for others, which moves the space above it.
  useEffect(() => { const el = root.current.querySelector('.preview .space'); if (!stage || !el) return; const o = new ResizeObserver(() => place()); o.observe(el); return () => o.disconnect(); }, [stage, small, place]);

  // What is in the studio, and what will probably be asked for next.
  useEffect(() => {
    if (!stage || (small && !open)) return;
    let on = true; place();
    stage.show(p.id).then(() => { if (!on) return; if (split.current) { split.current = false; stage.apart(1, true); } document.documentElement.classList.add('lit'); setTimeout(() => { if (!on) return; const i = list.findIndex((x) => x.id === p.id); for (const d of [1, -1, 2]) stage.preload(list[i + d]?.id); }, 250); });
    return () => { on = false; };
  }, [stage, p.id, small, open, list, place]);

  // Opening and closing: the exhibit travels, the index steps aside, and everything returns where it was.
  useLayoutEffect(() => {
    const before = was.current; was.current = open;
    if (open) { setShown(open); return; }
    if (!before) return;
    const row = document.getElementById(`row-${selected}`), box = row?.closest('.list');
    if (row && box) { const a = row.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) row.scrollIntoView({ block: 'center' }); row.focus({ preventScroll: true }); }
    const t = setTimeout(() => setShown(null), reduced ? 0 : 620); place(); stage?.openTo(0);
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line
  useLayoutEffect(() => { if (open && shown && stage) { place(); stage.openTo(1); } }, [!!open, !!shown, stage]); // eslint-disable-line
  useEffect(() => { document.documentElement.classList.toggle('opened', !!open); document.title = open ? `${byId[open].title}, engineering by Nethan Nagendran` : 'Engineering by Nethan Nagendran'; }, [open]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && get().open) { e.preventDefault(); close(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  useEffect(() => { if (!small && !byId[selected]) set({ selected: list[0]?.id ?? projects[0].id }); }, [small, selected, list]);
  useEffect(() => { document.documentElement.classList.add('ready'); }, []);
  useEffect(() => { if (stage) stage.labels = [...labels.current.children] as HTMLElement[]; }, [stage]);

  // Turn with one finger or the mouse, pinch or Ctrl and wheel to zoom.
  const held = useRef(new Map<number, { x: number; y: number; t: number }>()), gap = useRef(0), moved = useRef(0);
  const down = (e: P) => { if (!stage || (e.target as Element).closest('button, a, input, label') || !(e.target as Element).closest('.preview, .hero')) return; held.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); (e.target as Element).setPointerCapture(e.pointerId); moved.current = 0; stage.hold(true); };
  const move = (e: P) => {
    const h = held.current.get(e.pointerId); if (!h || !stage) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y, dt = (e.timeStamp - h.t) / 1000; held.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); moved.current += Math.abs(dx) + Math.abs(dy);
    if (held.current.size === 2) { const [a, b] = [...held.current.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (gap.current) stage.zoom(d / gap.current); gap.current = d; return; }
    stage.drag(dx, dy, dt);
  };
  const up = (e: P) => { if (!held.current.delete(e.pointerId)) return; gap.current = 0; if (!held.current.size) stage?.hold(false); if (e.type === 'pointerup' && moved.current < 6 && (e.target as Element).closest('.hero')) stage?.poke(); };
  useEffect(() => { const el = root.current, f = (e: WheelEvent) => { if (!stage) return; const t = e.target as Element; if (t.closest('.preview') || (e.ctrlKey && t.closest('.hero'))) { e.preventDefault(); stage.zoom(Math.exp(-e.deltaY * 0.0011)); } }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, [stage]);

  const d = byId[open ?? shown ?? ''];
  return (
    <div className={`archive${open ? ' open' : ''}`} ref={root} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={(e) => { if ((e.target as Element).closest('.preview .space, .hero .space')) stage?.reset(); }}>
      <div className="stage" aria-hidden="true"><canvas ref={canvas} /><canvas ref={fade} className="fade" /></div>
      <div className="front" inert={!!open}>
        <Index list={list} small={small} apart={(id) => { split.current = true; openProject(id); }} />
        {!small && (
          <section className="preview" aria-label="Preview">
            <div className="space" onClick={() => { if (moved.current < 5) openProject(p.id); }} />
            {flat && <img className="flatart" key={p.id} src={asset(poster(p.id))} alt="" />}
            <div className="caption" key={`c${p.id}`}>
              <h2>{p.title}</h2>
              <div className="about"><p>{p.summary}</p><Tags p={p} /></div>
              <div className="more"><button type="button" className="view" onClick={() => openProject(p.id)}>View Project</button><Links p={p} /><Apart p={p} stage={stage} /></div>
            </div>
          </section>
        )}
      </div>
      <div className="names" ref={labels} aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i}><b /></span>)}</div>
      {d && <Detail p={d} list={list.some((x) => x.id === d.id) ? list : projects} stage={stage} leaving={!open} still={reduced} />}
    </div>
  );
}
