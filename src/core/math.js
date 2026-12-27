export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const out = (t) => 1 - (1 - t) ** 3;
/** Progress of p through the window a..b, eased. */
export const seg = (p, a, b, ease = smooth) => ease(clamp((p - a) / (b - a)));
/** Rises over a..b, holds, falls over c..d. */
export const hold = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));

/**
 * Keyframed value along a scroll timeline. Keys are [time, number | number[]].
 * Tangents are monotone, so the camera glides through a key without
 * overshooting it, and rests where two neighboring keys are equal.
 */
export function track(keys) {
  const T = keys.map((k) => k[0]);
  const V = keys.map((k) => [k[1]].flat());
  const n = T.length;
  const dims = V[0].length;
  const M = V.map(() => new Array(dims).fill(0));
  for (let d = 0; d < dims; d++) {
    const s = [];
    for (let i = 0; i < n - 1; i++) s.push((V[i + 1][d] - V[i][d]) / (T[i + 1] - T[i]));
    for (let i = 1; i < n - 1; i++) M[i][d] = s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  }
  const res = new Array(dims);
  return (p) => {
    let i = 0;
    while (i < n - 2 && p > T[i + 1]) i++;
    const h = T[i + 1] - T[i];
    const t = clamp((p - T[i]) / h);
    const t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dims; d++)
      res[d] =
        (2 * t3 - 3 * t2 + 1) * V[i][d] + (t3 - 2 * t2 + t) * h * M[i][d] +
        (-2 * t3 + 3 * t2) * V[i + 1][d] + (t3 - t2) * h * M[i + 1][d];
    return dims === 1 ? res[0] : res;
  };
}

/** Repeatable random numbers, so the scenes look the same on every visit. */
export function rng(seed = 1) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
