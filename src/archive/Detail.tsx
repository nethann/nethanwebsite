import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from '../photography/asset';
import { useRepo } from './github';
import type { Picture, Project, Film } from './projects';
import { close, open } from './state';
import type { Stage } from './Stage';

const Part = ({ name, children, wide }: { name: string; children: ReactNode; wide?: boolean }) => <section className={wide ? 'part wide' : 'part'}><h3>{name}</h3><div>{children}</div></section>;
const Figure = ({ f, still }: { f: Picture | (Film & { film: true }); still: boolean }) => (
  <figure className={'diagram' in f && f.diagram ? 'diagram' : undefined}>
    {'film' in f ? <video src={asset(f.src)} poster={asset(f.poster)} aria-label={f.alt} className={f.sound ? "heard" : undefined} controls playsInline muted={!f.sound} loop={!f.sound} autoPlay={!still && !f.sound} preload={f.sound ? 'none' : 'metadata'} /> : <img src={asset(f.src)} alt={f.alt} loading="lazy" />}
    {f.caption && <figcaption>{f.caption}</figcaption>}
  </figure>
);

/** The technologies, each on its own small plate. */
export const Tags = ({ p }: { p: Project }) => (p.technologies?.length ? <ul className="tags" aria-label="Technologies">{p.technologies.map((t) => <li key={t}>{t}</li>)}</ul> : null);
/** Where to find it: the live site, the source, downloads. */
export function Links({ p }: { p: Project }) {
  const links = [...(p.live ? [p.live] : []), ...(p.repo && !p.repoPrivate ? [{ url: `https://github.com/${p.repo}`, label: 'Source on GitHub' }] : []), ...(p.links ?? [])];
  if (!links.length && !p.files) return null;
  return <p className="links">{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener">{l.label}</a>)}{p.files?.map((f) => <a key={f.file} href={asset(f.file)} download>{f.label}</a>)}</p>;
}
/** The button and slider that separate an object into its parts. */
export function Apart({ p, stage }: { p: Project; stage: Stage | null }) {
  const slider = useRef<HTMLInputElement>(null), [open, setOpen] = useState(false), [able, setAble] = useState(false);
  useEffect(() => {
    setAble(false); if (p.exhibit.kind !== 'model' || !stage) return;
    const t = setInterval(() => { if (stage.ready(p.id)) { setAble(!!stage.model?.explode); clearInterval(t); } }, 60); return () => clearInterval(t);
  }, [p.id, stage]);
  useEffect(() => { if (!able || !stage) return; const f = (t: number) => { if (slider.current) slider.current.value = String(t); if (t === 0) setOpen(false); if (t === 1) setOpen(true); }; f(stage.apartness); stage.watch.add(f); return () => { stage.watch.delete(f); }; }, [able, stage]);
  if (!able || !stage) return null;
  return <div className="apart"><button type="button" onClick={() => { stage.apart(open ? 0 : 1, true); setOpen(!open); }}>{open ? 'Put together' : 'Take apart'}</button><input ref={slider} type="range" min={0} max={1} step={0.01} defaultValue={0} aria-label="How far the parts are separated" onChange={(e) => { stage.apart(+e.target.value); setOpen(+e.target.value > 0.5); }} /></div>;
}

/** Everything said about a project, apart from its hero. Sections without content are left out. */
export function Story({ p, still = false }: { p: Project; still?: boolean }) {
  const source = p.repoPrivate ? undefined : p.repo, repo = useRepo(source);
  const pushed = repo && new Date(repo.pushed).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const pictures = [...(p.exhibit.kind === 'picture' ? p.exhibit.pictures.filter((x, _, all) => x.caption && all.length > 1) : []), ...(p.gallery ?? [])];
  const specs = [...(p.year ? [['Year', p.year]] : []), ...(p.status ? [['Status', p.status]] : []), ...(p.technologies?.length ? [['Made with', p.technologies.join(', ')]] : []), ...(p.specs ?? []), ...(repo ? [['Last update', pushed!]] : [])] as [string, string][];
  return (
    <>
      <div className="lead">
        <div><p>{p.overview ?? p.summary}</p>
          <Links p={p} />
        </div>
        <dl>{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
      {p.objective && <Part name="Objective"><p>{p.objective}</p></Part>}
      {p.architecture && <Part name="How it works" wide><ol className="flow">{p.architecture.map((s) => <li key={s.step}><b>{s.step}</b>{s.detail && <span>{s.detail}</span>}</li>)}</ol></Part>}
      {p.process && <Part name="Process"><ol className="steps">{p.process.map((s) => <li key={s}>{s}</li>)}</ol></Part>}
      {p.challenges && <Part name="Challenges">{p.challenges.map((c) => <div className="snag" key={c.problem}><p>{c.problem}</p><p>{c.solution}</p></div>)}</Part>}
      {p.parts && <Part name="Parts"><ul className="bom">{p.parts.map((x) => <li key={x}>{x}</li>)}</ul></Part>}
      {p.outcome && <Part name="Outcome"><p>{p.outcome}</p></Part>}
      {pictures.length > 0 && <div className="figures">{pictures.map((f) => <Figure key={f.src} f={f} still={still} />)}</div>}
    </>
  );
}

/** The opened project. Its hero is a window onto the stage behind; the story scrolls over it. */
export function Detail({ p, list, stage, leaving, still }: { p: Project; list: Project[]; stage: Stage | null; leaving: boolean; still: boolean }) {
  const box = useRef<HTMLDivElement>(null!), back = useRef<HTMLButtonElement>(null!);
  const i = list.findIndex((x) => x.id === p.id), at = (d: number) => list[(i + d + list.length) % list.length];
  useEffect(() => { back.current.focus({ preventScroll: true }); }, []);
  useEffect(() => { box.current.scrollTop = 0; }, [p.id]);
  useEffect(() => { const el = box.current, f = () => { const h = el.clientHeight, y = el.scrollTop; document.documentElement.style.setProperty('--lift', `${-Math.min(y, h) * 0.4}px`); document.documentElement.classList.toggle('scrolled', y > h * 0.3); if (stage) stage.running = y < h * 1.05; }; f(); el.addEventListener('scroll', f, { passive: true }); return () => { el.removeEventListener('scroll', f); document.documentElement.style.setProperty('--lift', '0px'); document.documentElement.classList.remove('scrolled'); if (stage) { stage.running = true; stage.wake(); } }; }, [stage]);
  const note = 'note' in p.exhibit ? p.exhibit.note : p.exhibit.kind === 'film' ? 'Footage of the real build' : undefined;
  return (
    <div className={`detail${leaving ? ' leaving' : ''}`} ref={box} role="region" aria-label={p.title} inert={leaving}>
      <button type="button" className="back" ref={back} onClick={close}><svg viewBox="0 0 28 12" aria-hidden="true"><path d="M27 6H1.5M6.5 1 1.5 6l5 5" /></svg>Back to Archive</button>
      <div className="veil" />
      <div className="hero">
        <div className="space" />
        {!stage && <img className="flatart" src={asset(`archive/poster/${p.id}.jpg`)} alt="" />}
        <div className="title" key={p.id}><h2>{p.title}</h2>{p.subtitle && <p>{p.subtitle}</p>}</div>
        <div className="tools">
          <Apart p={p} stage={stage} />
          {stage && <div className="zoom"><button type="button" aria-label="Zoom out" onClick={() => stage.zoom(1 / 1.25)}>−</button><button type="button" aria-label="Zoom in" onClick={() => stage.zoom(1.25)}>+</button><button type="button" onClick={() => stage.reset()}>Reset</button></div>}
          {note && <p className="note">{note}</p>}
        </div>
      </div>
      <article className="sheet" key={p.id}>
        <Story p={p} still={still} />
        {list.length > 1 && i >= 0 && <nav className="turnover" aria-label="More projects"><button type="button" onClick={() => open(at(-1).id)}><small>Previous</small>{at(-1).title}</button><button type="button" onClick={() => open(at(1).id)}><small>Next</small>{at(1).title}</button></nav>}
      </article>
    </div>
  );
}
