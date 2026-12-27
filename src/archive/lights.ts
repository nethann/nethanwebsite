/**
 * Lighting set-ups for the showcase, as a photographer would plan them: a painted backdrop, one lamp on
 * the backdrop, one large key light with soft shadows, and one light from behind to draw the edge.
 * Pick one with `light` in projects.ts. All are close to neutral, so the object keeps its own colors.
 *
 * Positions are in units of the studio: the object stands at 0, 0, 0 and is about 3 across,
 * x is right, y is up, z is toward the camera, and the backdrop is at z = -8.
 */
type Lamp = { color: number; power: number; at: [number, number, number] };
export type Light = {
  /** Color of the seamless paper behind and below the object. */
  paper: number;
  key: Lamp;
  /** From behind the object. */
  rim: Lamp;
  /** Shines on the backdrop. `aim` is the middle of its pool on the wall. */
  back: Lamp & { aim: [number, number]; spread: number };
  /** Strength of the soft boxes that metal and gloss reflect, which also fill the shadows. */
  fill: number;
};

export const lights = {
  /** Even, cool gray. The starting point. */
  slate: { paper: 0x101215, key: { color: 0xf6f8ff, power: 330, at: [-5.5, 8.5, 6.5] }, rim: { color: 0xcfe0f4, power: 190, at: [4.6, 5.6, -6] }, back: { color: 0xc3d3e6, power: 210, at: [2.6, 7.5, -2], aim: [1.2, 2.6], spread: 0.72 }, fill: 0.6 },
  /** The lamp stands low behind the object, like a horizon. */
  horizon: { paper: 0x0d1216, key: { color: 0xffffff, power: 230, at: [-6, 7, 5.5] }, rim: { color: 0xbcd6f0, power: 230, at: [-4.8, 5, -6] }, back: { color: 0xa9c6e2, power: 170, at: [0, 0.6, -3], aim: [0, 1.6], spread: 1.05 }, fill: 0.55 },
  /** Gray with a little green, broad light from the left. */
  sage: { paper: 0x0f1311, key: { color: 0xfffaf2, power: 370, at: [-6.5, 8, 5] }, rim: { color: 0xe4efe6, power: 170, at: [5, 5, -5.5] }, back: { color: 0xc6d8cc, power: 210, at: [-3, 7.5, -2], aim: [-1.6, 2.8], spread: 0.75 }, fill: 0.62 },
  /** One hard side light and a bright wall: for sculpture. */
  gallery: { paper: 0x151617, key: { color: 0xffffff, power: 400, at: [-8, 6, 3.2] }, rim: { color: 0xe8ecf2, power: 120, at: [5.5, 4.5, -5] }, back: { color: 0xe6e8ee, power: 230, at: [3.4, 6.5, -2.2], aim: [2.4, 2.4], spread: 0.66 }, fill: 0.36 },
  /** Mauve gray, brighter behind than in front: lifts dark objects off the wall. */
  dusk: { paper: 0x121115, key: { color: 0xf8f4ff, power: 430, at: [5.6, 8.6, 6] }, rim: { color: 0xe3d8f2, power: 330, at: [-4.8, 5.4, -6] }, back: { color: 0xcfc4e0, power: 260, at: [-1.5, 7, -2.4], aim: [-0.8, 2.2], spread: 0.8 }, fill: 0.7 },
  /** The room is almost dark, for objects that glow. */
  night: { paper: 0x090d12, key: { color: 0xe4ecfa, power: 130, at: [-5, 8.5, 5.5] }, rim: { color: 0x9fc0ea, power: 230, at: [4.8, 5.2, -6] }, back: { color: 0x8fafd6, power: 90, at: [2.8, 6.8, -2.4], aim: [2, 2.2], spread: 0.7 }, fill: 0.34 },
  /** Gray with a little rose, from the right. */
  rose: { paper: 0x141012, key: { color: 0xfff6f6, power: 260, at: [5.5, 8, 6] }, rim: { color: 0xf0d6dc, power: 170, at: [-4.6, 5.6, -6] }, back: { color: 0xdcc3ca, power: 170, at: [-2.6, 7, -2.2], aim: [-1.8, 2.6], spread: 0.74 }, fill: 0.5 },
  /** Overcast daylight: pale wall, open shadows. */
  daylight: { paper: 0x161819, key: { color: 0xffffff, power: 260, at: [-3, 10, 6] }, rim: { color: 0xffffff, power: 120, at: [4.6, 5.6, -6] }, back: { color: 0xdde6ea, power: 300, at: [0, 8.5, -1.6], aim: [0, 3.4], spread: 0.95 }, fill: 0.72 },
  /** Deep gray with a little teal. */
  lagoon: { paper: 0x0d1212, key: { color: 0xf4fffd, power: 300, at: [5.8, 8, 6] }, rim: { color: 0xc4e6e2, power: 200, at: [-4.8, 5.4, -6] }, back: { color: 0xa9cfcb, power: 170, at: [-2.8, 7, -2.2], aim: [-1.4, 2.4], spread: 0.78 }, fill: 0.55 },
} satisfies Record<string, Light>;
export type LightName = keyof typeof lights;
