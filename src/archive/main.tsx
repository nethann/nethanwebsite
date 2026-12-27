import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Archive } from './Archive';
import { Plain } from './Plain';
import { start } from './state';

/** If the page breaks while running, the same projects appear as an ordinary document. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: Error) { console.error(e); document.documentElement.classList.add('plain'); }
  render() { return this.state.broken ? <Plain /> : this.props.children; }
}
// Focus rings are drawn for keyboard users only, also where the page moves the focus itself.
addEventListener('keydown', (e) => { if (/^(Tab|Arrow|Home|End|Enter|Escape|\/)/.test(e.key)) document.documentElement.classList.add('keys'); }, true);
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);

start();
createRoot(document.getElementById('root')!).render(<Guard><Archive /></Guard>);
