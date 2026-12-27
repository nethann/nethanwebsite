import { useEffect, useState } from 'react';

declare const __PREVIEW__: boolean;

/**
 * Last update of a public repository, asked from GitHub in the visitor's browser.
 * Answers are kept for a day. When GitHub does not answer, or the repository is private, nothing is shown.
 */
export type Repo = { pushed: string };
const DAY = 864e5, asked = new Map<string, Promise<Repo | null>>();
function ask(name: string): Promise<Repo | null> {
  const key = `github:${name}`;
  let kept: { at: number; repo: Repo | null } | null = null;
  try { kept = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* no storage */ }
  if (kept && Date.now() - kept.at < DAY) return Promise.resolve(kept.repo);
  if (!asked.has(name)) asked.set(name, fetch(`https://api.github.com/repos/${name}`, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout?.(6000) })
    .then(async (r) => {
      if (!r.ok && r.status !== 404) throw new Error(String(r.status));
      const j = r.ok ? await r.json() : null, repo = j && { pushed: j.pushed_at };
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), repo })); } catch { /* no storage */ }
      return repo;
    }).catch(() => kept?.repo ?? null)); // an old answer is better than none
  return asked.get(name)!;
}
export function useRepo(name?: string) {
  const [repo, set] = useState<Repo | null>(null);
  useEffect(() => { let on = true; set(null); if (name && !__PREVIEW__) ask(name).then((r) => on && set(r)); return () => { on = false; }; }, [name]);
  return repo;
}
