/* A plucked string, synthesised (Karplus-Strong). Nothing sounds until the
   visitor touches a string or presses a button. */
let ctx, bus;
const cache = new Map();
export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = ctx.createGain();
    bus.gain.value = 0.55;
    const c = ctx.createDynamicsCompressor();
    bus.connect(c).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return { ctx, bus };
}
function buffer(f) {
  if (cache.has(f)) return cache.get(f);
  const sr = ctx.sampleRate, n = Math.floor(sr * 2.6), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  const N = Math.round(sr / f), ring = new Float32Array(N);
  let lp = 0;
  for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.45; ring[i] = lp; }
  const keep = Math.pow(0.001, 1 / (f * 3.2));
  for (let i = 0; i < n; i++) {
    const k = i % N, v = ring[k];
    ring[k] = keep * (0.5 * v + 0.5 * ring[(k + 1) % N]);
    d[i] = v * Math.min(1, i / 60) * Math.min(1, (n - i) / 4000);
  }
  cache.set(f, b);
  return b;
}
export function pluck(freq, gain = 0.5, when = 0, pan = 0) {
  audio();
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = buffer(freq);
  g.gain.value = gain;
  p.pan.value = pan;
  s.connect(g).connect(p).connect(bus);
  s.start(ctx.currentTime + when);
}
export const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];
