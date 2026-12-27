import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type * as THREE from 'three';
import { buildFilm, film } from './film';
import { Overlay } from './Overlay';
import { reduced } from './quality';
import { words } from './words';

const Studio = lazy(() => import('./Studio').then((m) => ({ default: m.Studio })));
const html = () => document.documentElement;
const still = () => location.hash === '#still';

class Guard extends Component<{ onFail: (why: string) => void; children: ReactNode }, { out: boolean }> {
  state = { out: false };
  static getDerivedStateFromError() { return { out: true }; }
  componentDidCatch(e: Error) { console.error(e); this.props.onFail(e.message); }
  render() { return this.state.out ? null : this.props.children; }
}

/** The page: a tall scroll track, the studio fixed behind it and the words pinned over it. */
export function Home() {
  const track = useRef<HTMLDivElement>(null!), notes = useRef<SVGSVGElement>(null!);
  const stop = useRef(() => {});
  const [plain, setPlain] = useState(false), [mounted, setMounted] = useState(false);
  const fail = useCallback((why: string) => { console.warn('studio:', why); stop.current(); html().classList.add('stills'); setPlain(true); }, []);
  const ready = useCallback(() => html().classList.add('lit'), []);

  useEffect(() => {
    if (reduced) { html().classList.add('stills', 'ready'); setPlain(true); return; }
    setMounted(true);
    gsap.registerPlugin(ScrollTrigger);
    let tl!: gsap.core.Timeline;
    const ctx = gsap.context(() => { tl = buildFilm(); words(tl); });
    const st = ScrollTrigger.create({ trigger: track.current, start: 'top top', end: 'bottom bottom', animation: tl, scrub: still() ? true : 0.5 });
    ScrollTrigger.config({ ignoreMobileResize: true });
    const lenis = still() ? null : new Lenis({ lerp: 0.09, anchors: true });
    const tick = (t: number) => lenis?.raf(t * 1000);
    lenis?.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    tl.progress(0.0001).progress(st.progress);
    html().classList.add('ready');
    // Design aid: with #still the loop is off and __at(t) draws the film at time t.
    if (still()) Object.assign(window, { __at: (t: number) => { st.disable(false); tl.progress(t / 100); (window as { __draw?: () => void }).__draw?.(); } });
    // Links inside a scene bring that scene into view when they receive keyboard focus.
    const at: Record<string, number> = { enter: 0, build: 0.255, express: 0.5, capture: 0.665, me: 0.795, finish: 1 };
    const go = (y: number, now = false) => (lenis ? lenis.scrollTo(y, { immediate: now, duration: 1.6 }) : scrollTo(0, y));
    const place = (k: string) => track.current.offsetTop + (track.current.offsetHeight - innerHeight) * at[k];
    const focus = (e: FocusEvent) => { const s = (e.target as HTMLElement).closest?.('.scene'); if (s && (e.target as HTMLElement).matches(':focus-visible')) go(place(s.classList[1]), true); };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href="#contact"], a[data-top]'); if (!a) return;
      e.preventDefault(); e.stopPropagation(); go(place(a.matches('[data-top]') ? 'enter' : 'finish'));
    };
    document.addEventListener('focusin', focus); document.addEventListener('click', click, true);
    if (location.hash === '#contact') requestAnimationFrame(() => go(place('finish'), true));
    const show = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    addEventListener('pageshow', show);
    // Also used when the 3D fails: puts every word back where the plain layout expects it.
    let ended = false;
    stop.current = () => { if (ended) return; ended = true; st.kill(); tl.kill(); ctx.revert(); lenis?.destroy(); gsap.ticker.remove(tick); document.removeEventListener('focusin', focus); document.removeEventListener('click', click, true); removeEventListener('pageshow', show); };
    return () => stop.current();
  }, []);

  return (
    <>
      {mounted && !plain && (
        <div id="studio" aria-hidden="true">
          <Guard onFail={fail}><Suspense fallback={null}><Studio still={still()} onReady={ready} onFail={fail} /></Suspense></Guard>
        </div>
      )}
      <svg id="ties" ref={notes} aria-hidden="true"></svg>
      <div className="track" ref={track}><div className="hold"><Overlay /></div></div>
    </>
  );
}
export type Cam = THREE.PerspectiveCamera;
void film;
