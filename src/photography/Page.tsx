import gsap from 'gsap';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { reduced } from '../home/quality';
import { asset } from './asset';
import { compose, entrance, type Rect } from './compose';
import { Detail } from './Detail';
import { Arrow, Dock } from './Dock';
import { Intro, Outro } from './Exhibition';
import { opening } from './opening';
import { byId } from './photos';
import { Sheet } from './Sheet';
import { arrange, gallery, get, mode, resize, rooms, select, set, travel, turn, useView } from './state';
import { load } from './textures';

const Gallery = lazy(() => import('./Gallery').then((m) => ({ default: m.Gallery })));
const html = () => document.documentElement;
const still = () => location.hash === '#still';

class Guard extends Component<{ onFail: (why: string) => void; children: ReactNode }, { out: boolean }> {
  state = { out: false };
  static getDerivedStateFromError() { return { out: true }; }
  componentDidCatch(e: Error) { console.error(e); this.props.onFail(e.message); }
  render() { return this.state.out ? null : this.props.children; }
}

/**
 * A button exactly where each photograph rests: what the pointer, a finger, the keyboard and a screen
 * reader use. Without 3D the picture itself is in it.
 */
function Slots({ flat }: { flat: boolean }) {
  const w = useView((v) => v.w), h = useView((v) => v.h), inside = useView((v) => v.inside), scene = useView((v) => v.scene), now = useView((v) => v.collection), hover = useView((v) => v.hover);
  if (!w) return null;
  const at: Map<string, Rect> = inside ? compose(rooms(now)[scene] ?? [], w, h) : entrance(opening(), w, h);
  return (
    <ul className={`slots${inside ? '' : ' dim'}`} aria-label="Photographs">
      {[...at].map(([id, r]) => {
        const p = byId[id];
        return (
          <li key={id} style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
            <button type="button" data-slot={id} aria-label={`${p.title}. ${p.alt}`} onClick={() => select(id)} onPointerDown={() => { if (!flat) load(p, 'src'); }}
              onPointerEnter={(e) => e.pointerType !== 'touch' && set({ hover: id })} onPointerLeave={() => get().hover === id && set({ hover: null })} onFocus={(e) => e.currentTarget.matches(':focus-visible') && set({ hover: id })} onBlur={() => get().hover === id && set({ hover: null })}>
              {flat && <img src={asset(p.medium)} alt="" decoding="async" />}
              <span className={hover === id ? 'on' : undefined}>{p.title}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Page() {
  const track = useRef<HTMLDivElement>(null!), hold = useRef<HTMLDivElement>(null!), intro = useRef<HTMLElement>(null!), ending = useRef<HTMLElement>(null!), stop = useRef(() => {});
  const [flat, setFlat] = useState(reduced), [mounted, setMounted] = useState(false);
  const kind = useView((v) => v.look), inside = useView((v) => v.inside), held = useView((v) => !!v.selected), many = useView((v) => (v.w ? rooms().length > 1 : false));
  const fail = useCallback((why: string) => { console.warn('gallery:', why); stop.current(); set({ selected: null, open: false }); mode.flat = true; setFlat(true); }, []);
  const ready = useCallback(() => html().classList.add('lit'), []);

  useEffect(() => {
    const keys = (e: Event) => html().classList.toggle('keys', e.type === 'keydown');
    addEventListener('keydown', keys, true); addEventListener('pointerdown', keys, true);
    return () => { removeEventListener('keydown', keys, true); removeEventListener('pointerdown', keys, true); };
  }, []);

  // The two stops of the page: the opening, and the gallery half a screen further down.
  useEffect(() => {
    mode.flat = flat; html().classList.toggle('flat', flat);
    const ground = () => track.current.offsetTop + track.current.offsetHeight - hold.current.offsetHeight, glide = (y: number) => scrollTo({ top: y, behavior: flat ? 'instant' : 'smooth' });
    travel.ground = ground; travel.enter = () => glide(ground()); travel.scroll = (y) => scrollTo({ top: y, behavior: 'instant' });
    let going: gsap.core.Tween | null = null;
    const read = () => {
      const y = scrollY, i = y > ground() * 0.45, past = ending.current.getBoundingClientRect().top < innerHeight * 0.75;
      if (i !== get().inside) { set({ inside: i, hover: null }); if (flat || still()) gallery.k = +i; else { going?.kill(); going = gsap.to(gallery, { k: +i, duration: 1.25, ease: 'sine.inOut' }); } }
      if (past !== get().past) set({ past });
    };
    // When the window changes, a visitor standing in the gallery stays there.
    let was = ground();
    const fit = () => { const there = get().inside && !get().past && get().look === 'gallery' && ground() !== was; resize(hold.current.clientWidth, hold.current.clientHeight); was = ground(); if (there) travel.scroll(was); read(); };
    const o = new ResizeObserver(fit); o.observe(hold.current); fit(); arrange();
    addEventListener('scroll', read, { passive: true });
    html().classList.add('ready');
    return () => { o.disconnect(); removeEventListener('scroll', read); going?.kill(); };
  }, [flat]);

  // To the side: arrow keys, a swipe, or a sideways wheel.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (get().selected || !get().inside || get().past || e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); };
    let last = 0; const wheel = (e: WheelEvent) => { if (!get().inside || get().selected || get().look !== 'gallery' || Math.abs(e.deltaX) < 14 || Math.abs(e.deltaX) < 1.4 * Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp - last > 650) turn(e.deltaX > 0 ? 1 : -1); last = e.timeStamp; };
    const el = hold.current; addEventListener('keydown', key); el.addEventListener('wheel', wheel, { passive: false });
    return () => { removeEventListener('keydown', key); el.removeEventListener('wheel', wheel); };
  }, []);
  const touch = useRef([0, 0]);

  useEffect(() => {
    if (flat) return;
    setMounted(true);
    const back = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); }; addEventListener('pageshow', back);
    // Design aid: with #still the loop is off; __draw(n, dt) draws frames.
    if (still()) Object.assign(window, { __g: gallery, __set: set, __arrange: arrange });
    stop.current = () => removeEventListener('pageshow', back);
    return () => stop.current();
  }, [flat]);

  return (
    <>
      <div className={`track${kind === 'sheet' ? ' as-sheet' : ''}${inside ? ' inside' : ''}`} ref={track}>
        <div className="hold" ref={hold} onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
          onTouchEnd={(e) => { const t = e.changedTouches[0], d = t.clientX - touch.current[0]; if (inside && Math.abs(d) > 45 && Math.abs(d) > 1.6 * Math.abs(t.clientY - touch.current[1])) turn(d < 0 ? 1 : -1); }}>
          {mounted && !flat && <div id="gallery" className={kind === 'sheet' ? (held ? 'fixed over' : 'fixed') : undefined} aria-hidden="true"><Guard onFail={fail}><Suspense fallback={null}><Gallery still={still()} onReady={ready} onFail={fail} /></Suspense></Guard></div>}
          {(kind === 'gallery' || !inside) && <Slots flat={flat} />}
          <header className="intro" ref={intro} inert={inside}><Intro /><button type="button" className="enter" onClick={() => travel.enter()}>Enter the gallery</button></header>
          {many && kind === 'gallery' && inside && <><button type="button" className="edge back" tabIndex={-1} aria-hidden="true" onClick={() => turn(-1)}><Arrow back /></button><button type="button" className="edge on" tabIndex={-1} aria-hidden="true" onClick={() => turn(1)}><Arrow /></button></>}
        </div>
      </div>
      <Dock />
      {kind === 'sheet' && <Sheet />}
      <footer className="outro" ref={ending}><Outro /></footer>
      <Detail />
    </>
  );
}
