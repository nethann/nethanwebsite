import { asset } from './asset';
import { collections, photos } from './photos';
import { select } from './state';

/**
 * The exhibition as a page: written into the HTML for search engines and visitors without scripts,
 * and used in place of the 3D when motion is reduced or graphics are unavailable.
 */
export function Exhibition() {
  return (
    <div className="hang">
      {collections.map((c) => (
        <section key={c.id} id={c.id} aria-labelledby={`h-${c.id}`}>
          <h2 id={`h-${c.id}`}>{c.name}</h2>
          {photos.filter((p) => p.collection === c.id).map((p) => (
            <figure key={p.id} style={{ '--r': p.ratio } as React.CSSProperties}>
              <a href={asset(p.src)} onClick={(e) => { e.preventDefault(); select(p.id); }}><img src={asset(p.medium)} alt={p.alt} width={Math.round(1000 * p.ratio)} height={1000} loading="lazy" /></a>
              <figcaption><b>{p.title}</b> {p.description}</figcaption>
            </figure>
          ))}
        </section>
      ))}
    </div>
  );
}
export function Intro() {
  return (<><h1><span className="a">Through My</span> <span className="b">Perspective.</span></h1><p className="sub">A collection of moments, perspectives, and stories captured through light.</p></>);
}
export function Outro() {
  return (
    <>
      <h2>Behind the camera</h2>
      <p>Nethan Nagendran photographs with a Canon EOS R7 and an iPhone 14 Pro.</p>
      <nav aria-label="Continue"><a href="../engineering/">Engineering</a><a href="../music/">Music</a><a href="../">Home</a></nav>
    </>
  );
}
