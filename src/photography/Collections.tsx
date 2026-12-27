import { useState } from 'react';
import { startOf } from './layout';
import { collections, type CollectionId } from './photos';
import { travel, useView } from './state';

/** Six words at the foot of the page. Choosing one walks the visitor there through the gallery. */
export function Collections({ onPick }: { onPick?: (id: CollectionId) => void }) {
  const now = useView((v) => v.collection), busy = useView((v) => !!v.selected), [open, setOpen] = useState(false);
  const go = (id: CollectionId) => { setOpen(false); onPick ? onPick(id) : travel.glide(startOf(id)); };
  return (
    <nav className={`collections${open ? ' open' : ''}${busy ? ' away' : ''}`} aria-label="Collections" inert={busy}>
      <button type="button" className="which" aria-expanded={open} onClick={() => setOpen(!open)}>{collections.find((c) => c.id === now)!.name}</button>
      <ul>{collections.map((c) => <li key={c.id}><button type="button" aria-current={c.id === now ? 'true' : undefined} onClick={() => go(c.id)}>{c.name}</button></li>)}</ul>
    </nav>
  );
}
