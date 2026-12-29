import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { reduced } from '../home/quality';
import { Collections } from './Collections';
import { Detail } from './Detail';
import { Exhibition, Intro, Outro } from './Exhibition';
import { EXTRA, scrollFor, standFor } from './layout';
import { opening } from './opening';
import { Sheet } from './Sheet';
import { asset } from './asset';
import { byId, photos } from './photos';
import { gallery, get, mode, move, select, set, travel, useView } from './state';

const Gallery = lazy(() => import('./Gallery').then((m) => ({ default: m.Gallery })));
const html = () => document.documentElement;
const still = () => location.hash === '#still';

class Guard extends Component<{ onFail: (why: string) => void; children: ReactNode }, { out: boolean }> {
  state = { out: false };
  static getDerivedStateFromError() { return { out: true }; }
  componentDidCatch(e: Error) { console.error(e); this.props.onFail(e.message); }
  render() { return this.state.out ? null : this.props.children; }
}

/** Length of the scroll film, in its own seconds. */
const END = 192 * (1 + EXTRA);

export function Page() {
  const track = useRef<HTMLDivElement>(null!), stop = useRef(() => {});
  const [flat, setFlat] = useState(reduced), [mounted, setMounted] = useState(false);
  const sheet = useView((v) => v.sheet);
  const fail = useCallback((why: string) => { console.warn('gallery:', why); stop.current(); set({ selected: null, open: false }); setFlat(true); }, []);
  const ready = useCallback(() => html().classList.add('lit'), []);

  useEffect(() => {
    const keys = (e: Event) => html().classList.toggle('keys', e.type === 'keydown');
    addEventListener('keydown', keys, true); addEventListener('pointerdown', keys, true);
    return () => { removeEventListener('keydown', keys, true); removeEventListener('pointerdown', keys, true); };
  }, []);

  useEffect(() => {
    if (!flat) return;
    mode.flat = true; html().classList.add('flat', 'ready');
    const seen = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && !get().sheet && set({ collection: x.target.id as never })), { rootMargin: '-45% 0px -50%' });
    document.querySelectorAll('.hang > section').forEach((s) => seen.observe(s));
    return () => seen.disconnect();
  }, [flat]);

  useEffect(() => {
    if (flat) return;
    setMounted(true);
    gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
    const film = { t: 0 }; let tl!: gsap.core.Timeline, held: number | null = null;
    const ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: true, onUpdate: () => { if (!get().selected && !get().sheet) move(film.t); } });
      tl.to(film, { t: 1, duration: END, ease: 'none' }, 0);
      // The title parts and passes on either side as the visitor steps in.
      tl.to('.intro .a', { xPercent: -26, yPercent: -36, scale: 1.7, opacity: 0, duration: 7, ease: 'power2.in' }, 0.3).to('.intro .b', { xPercent: 22, yPercent: 40, scale: 1.7, opacity: 0, duration: 7, ease: 'power2.in' }, 0.3).to('.intro .sub', { yPercent: 160, opacity: 0, duration: 3.4, ease: 'power1.in' }, 0.3);
      tl.set('.intro', { visibility: 'hidden' }, 7.5);
      gsap.set('.outro', { opacity: 0, pointerEvents: 'none' }); tl.set('.outro', { opacity: 1, pointerEvents: 'auto' }, END - 4.5);
      tl.fromTo('.outro > *', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 2.6, stagger: 0.7, ease: 'power2.out', immediateRender: true }, END - 4.5);
    });
    const st = ScrollTrigger.create({ trigger: track.current, start: 'top top', end: 'bottom bottom', animation: tl, scrub: still() ? true : 0.7 });
    const lenis = still() ? null : new Lenis({ lerp: 0.085 });
    const tick = (t: number) => lenis?.raf(t * 1000);
    lenis?.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    const y = (t: number) => track.current.offsetTop + (track.current.offsetHeight - innerHeight) * t;
    travel.glide = (t) => { const far = Math.abs(t - st.progress); lenis ? lenis.scrollTo(y(t), { duration: 1.4 + far * 5.5, easing: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2) }) : scrollTo(0, y(t)); };
    travel.jump = (t) => { held = y(t); lenis?.scrollTo(held, { immediate: true, force: true }); scrollTo(0, held); };
    travel.lock = (on) => {
      if (on) { held = scrollY; lenis?.stop(); return; }
      // Continue from exactly where the visitor stood.
      if (held !== null) { scrollTo(0, held); lenis?.scrollTo(held, { immediate: true, force: true }); }
      st.update(); st.getTween?.()?.progress(1); held = null; lenis?.start();
    };
    const keep = () => { if (held !== null && Math.abs(scrollY - held) > 1) scrollTo(0, held); };
    addEventListener('scroll', keep, { passive: true });
    const show = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); }; addEventListener('pageshow', show);
    tl.progress(0.0001).progress(st.progress); move(film.t);
    html().classList.add('ready');
    // Design aid: with #still the loop is off and __at(t) draws the gallery at scroll position t.
    if (still()) Object.assign(window, { __at: (t: number, p?: Partial<typeof gallery> & { id?: string }) => { st.disable(false); tl.progress(t); const { id = null, ...rest } = p ?? {}; set({ selected: id, open: !!id && (rest.focus ?? 0) > 0.95 }); Object.assign(gallery, { focus: 0, veil: 0, flip: 0 }, rest); } });
    let ended = false;
    stop.current = () => { if (ended) return; ended = true; st.kill(); tl.kill(); ctx.revert(); lenis?.destroy(); gsap.ticker.remove(tick); removeEventListener('scroll', keep); removeEventListener('pageshow', show); Object.assign(travel, { jump: () => {}, glide: () => {}, lock: () => {} }); };
    return () => stop.current();
  }, [flat]);

  if (flat) return (
    <>
      <div className="room" inert={sheet}>
        <header className="intro"><Intro /></header>
        <ul className="opening" aria-label="Today's opening">{opening().map((id) => <li key={id} style={{ flexGrow: byId[id].ratio }}><button type="button" aria-label={`${byId[id].title}. ${byId[id].alt}`} onClick={() => select(id)}><img src={asset(byId[id].medium)} alt="" style={{ aspectRatio: byId[id].ratio }} /></button></li>)}</ul>
        <Exhibition /><footer className="outro"><Outro /></footer>
      </div>
      <Collections onPick={(id) => document.getElementById(id)?.scrollIntoView()} /><Sheet /><Detail />
    </>
  );
  return (
    <>
      {mounted && <div id="gallery" aria-hidden="true"><Guard onFail={fail}><Suspense fallback={null}><Gallery still={still()} onReady={ready} onFail={fail} /></Suspense></Guard></div>}
      <div className="track" ref={track} inert={sheet}>
        <div className="hold">
          <header className="intro"><Intro /></header>
          {/* The photographs as a list, for the keyboard and for screen readers. Focusing one walks to it. */}
          <ul className="index" aria-label="Photographs">
            {photos.map((p) => (
              <li key={p.id}><button type="button" data-id={p.id} aria-label={`${p.title}. ${p.alt}`}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible') && !get().selected) { travel.glide(scrollFor(standFor(p.id))); set({ hover: p.id }); } }}
                onBlur={() => { if (get().hover === p.id) set({ hover: null }); }}
                onClick={() => select(p.id)} /></li>
            ))}
          </ul>
          <footer className="outro"><Outro /></footer>
        </div>
      </div>
      <p id="hovername" aria-hidden="true" />
      <Collections /><Sheet /><Detail />
    </>
  );
}
