import { Fragment } from 'react';
import { also, links, me } from './config';

const L = ({ children }: { children: string }) => (
  <>{children.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="w">{[...w].map((c, k) => <span className="l" key={k}>{c}</span>)}</span></Fragment>)}</>
);
const notes = [['lid', 'Printed lid', 'held by four screws'], ['module', 'ESP32 module', 'Wi-Fi and Bluetooth'], ['board', 'Custom board', 'USB-C, sensor, charger'], ['cell', 'Li-Po cell', '500 mAh'], ['shell', 'Printed shell', '150 by 100 mm']];

/** All the words on the page. Rendered into the HTML at build time, so it reads without scripts too. */
export function Overlay() {
  const end = [['Résumé', links.resume], ['GitHub', links.github], ['LinkedIn', links.linkedin], ['Email', links.email && `mailto:${links.email}`]].filter(([, h]) => h);
  return (
    <div className="words">
      <section className="scene enter" id="home" aria-label="Introduction">
        <h1 className="name3d" aria-label="Nethan Nagendran"><span className="row" aria-hidden="true"><L>Nethan</L></span><span className="row two" aria-hidden="true"><L>Nagendran</L></span></h1>
        <p className="tagline">Where logic meets imagination.</p>
        <p className="cue" aria-hidden="true"><i></i>Scroll</p>
      </section>
      <section className="scene build" aria-label="Engineering">
        <h2 aria-label="I build."><span aria-hidden="true" className="halves"><span className="top">I build.</span><span className="bot">I build.</span></span></h2>
        <p>Turning ideas into reality through software, electronics, and design.</p>
        <a className="on" href="./engineering/"><span>Explore Engineering</span></a>
        <ul className="notes" aria-label="Parts of a concept sensor enclosure">
          {notes.map(([id, a, b]) => <li key={id} data-note={id}><b>{a}</b><span>{b}</span></li>)}
        </ul>
      </section>
      <section className="scene express" aria-label="Music">
        <h2 aria-label="I express."><span aria-hidden="true"><L>I express.</L></span></h2>
        <p>Finding emotion and connection through melody, rhythm, and sound.</p>
        <a className="on" href="./music/"><span>Explore Music</span></a>
      </section>
      <section className="scene capture" aria-label="Photography">
        <h2>I capture.</h2>
        <p>Finding extraordinary moments in the ordinary.</p>
        <a className="on" href="./photography/"><span>Explore Photography</span></a>
      </section>
      <section className="scene me" aria-label="About Nethan">
        <div className="pictures">
          <img src={`./photos/${me.id}-m.jpg`} alt={me.alt} width="853" height="1280" loading="lazy" />
          <img src={`./photos/${also.id}-l.jpg`} alt={also.alt} width="1080" height="1350" loading="lazy" />
        </div>
        <div className="say">
          <h2>I'm Nethan.</h2>
          <p>A Computer Science student exploring the intersection of engineering, technology, music, and visual storytelling.</p>
        </div>
      </section>
      <section className="scene finish" id="contact" aria-label="Contact">
        <h2><span className="line"><span>Different mediums.</span></span> <span className="line"><span>One curiosity.</span></span></h2>
        <div className="foot">
          <ul className="links">{end.map(([n, h]) => <li key={n}><a href={h} rel="me">{n}</a></li>)}</ul>
        </div>
      </section>
    </div>
  );
}
