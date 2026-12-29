import { useState } from 'react';
import { startOf } from './layout';
import { collections, type CollectionId } from './photos';
import { toSection } from './Sheet';
import { browse, get, travel, useView } from './state';

/**
 * The foot of the page. Seven words: choosing one walks the visitor there through the gallery,
 * or moves the quick browse view to it. On the right, the change between the two views.
 */
export function Collections({ onPick }: { onPick?: (id: CollectionId) => void }) {
  const now = useView((v) => v.collection), busy = useView((v) => !!v.selected), sheet = useView((v) => v.sheet), [open, setOpen] = useState(false);
  const go = (id: CollectionId) => { setOpen(false); if (get().sheet) toSection(id); else if (onPick) onPick(id); else travel.glide(startOf(id)); };
  return (
    <>
      <nav className={`collections${open ? ' open' : ''}${busy ? ' away' : ''}`} aria-label="Collections" inert={busy}>
        <button type="button" className="which" aria-expanded={open} onClick={() => setOpen(!open)}>{collections.find((c) => c.id === now)!.name}</button>
        <ul>{collections.map((c) => <li key={c.id}><button type="button" aria-current={c.id === now ? 'true' : undefined} onClick={() => go(c.id)}>{c.name}</button></li>)}</ul>
      </nav>
      <div className={`views${busy ? ' away' : ''}`} role="group" aria-label="View" inert={busy}>
        <button type="button" aria-pressed={!sheet} aria-label="Cinematic gallery" title="Cinematic gallery" onClick={() => { setOpen(false); browse(false); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7v9H3zM13 4h8v6h-8zM14 13h5v7h-5z" /></svg></button>
        <button type="button" aria-pressed={sheet} aria-label="Quick browse" title="Quick browse" onClick={() => { setOpen(false); browse(true); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" /></svg></button>
      </div>
    </>
  );
}
