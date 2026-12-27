import { asset } from '../photography/asset';
import { Story } from './Detail';
import { poster, projects } from './projects';

/** The whole archive as one document: written into the HTML for search engines and visitors without scripts. */
export function Plain() {
  return (
    <div className="paper">
      <h1>Engineering Archive</h1>
      <ul className="contents">{projects.map((p) => <li key={p.id}><a href={`#${p.id}`}>{p.title}</a></li>)}</ul>
      {projects.map((p) => <article key={p.id} id={p.id}><h2>{p.title}</h2><img src={asset(poster(p.id))} alt="" width={1200} height={900} loading="lazy" /><Story p={p} still /></article>)}
    </div>
  );
}
