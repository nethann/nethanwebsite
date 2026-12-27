import { screens as drawn, W, H } from '../models/screens.js';

/** Drawn screens: (context, progress from 0 to 1). Each plays once when its project is chosen. */
type Draw = (g: CanvasRenderingContext2D, p: number) => void;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** RepTrace: the travel of the weight, one mark for each rep, and the lines the clip sends. */
const reptrace: Draw = (g, p) => {
  const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#1d2026'); l.addColorStop(1, '#0f1013'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  const reps = 6, base = 560, x0 = 90, w = (W - 180) / reps, k = clamp(p / 0.9) * reps, high = [250, 232, 240, 246, 268, 300];
  g.strokeStyle = 'rgba(237,237,234,.16)'; g.lineWidth = 2; for (const y of [base, 230]) { g.beginPath(); g.moveTo(x0, y); g.lineTo(W - 90, y); g.stroke(); }
  g.strokeStyle = '#ededea'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, base);
  for (let i = 0; i <= k * 60; i++) { const r = Math.min(reps - 1, Math.floor(i / 60)), f = i / 60 - r; g.lineTo(x0 + (i / 60) * w, base - (base - high[r]) * Math.sin(Math.PI * clamp(f / 0.92)) ** 2); }
  g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let i = 0; i < reps; i++) if (k > i + 0.46) { const x = x0 + (i + 0.46) * w; g.fillStyle = '#a8bcd0'; g.beginPath(); g.arc(x, high[i], 13, 0, 7); g.fill(); g.fillStyle = '#ededea'; g.font = '600 52px "Geist Variable", sans-serif'; g.fillText(String(i + 1), x, high[i] - 34); }
  g.textAlign = 'left'; g.font = '500 30px "Geist Mono Variable", ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace'; g.fillStyle = 'rgba(237,237,234,.72)';
  const n = Math.floor(clamp(k / reps) * reps + 0.54); if (n > 0) g.fillText(`REP ${n}${n > 1 ? ' | 2.4 s' : ''} | 31 cm (LIFT)`, x0, 690);
};
export const screens = { ...drawn, reptrace } as Record<string, Draw>;
export { W, H };
