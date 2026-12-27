/** Three levels of the same studio. The page starts at a guess and steps down if frames run long. */
export type Tier = 'high' | 'medium' | 'low';
const q = new URLSearchParams(location.search).get('quality') as Tier | null;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(screen.width, screen.height) < 620;
const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
export const tier: Tier = q ?? (small || mem < 4 ? 'low' : matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) < 6 ? 'medium' : 'high');
export const settings = {
  high: { dpr: 1.75, post: true, shadows: true, waves: 40, size: 'l' },
  medium: { dpr: 1.5, post: true, shadows: false, waves: 28, size: 'm' },
  low: { dpr: 1.6, post: false, shadows: false, waves: 18, size: 'm' },
}[tier] as { dpr: number; post: boolean; shadows: boolean; waves: number; size: 'l' | 'm' };
