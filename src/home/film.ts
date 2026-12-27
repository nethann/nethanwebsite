import gsap from 'gsap';

/**
 * The state of the film. One GSAP timeline, scrubbed by the scroll bar, writes to it.
 * Every part of the studio reads from it, so scrolling back simply runs it in reverse.
 * Time runs from 0 to 100; storyboard and camera path in docs/studio.md use the same clock.
 */
export const film = {
  t: 0,
  /** How far the three groups of lights are up. */
  lamp: 0.62, amber: 0.03, cool: 0.1,
  /** Engineering: lift of the enclosure, its parts coming apart, and the notes beside them. */
  lift: 0, explode: 0, turn: 0, notes: 0,
  /** Music: strings ringing, sound travelling out from them, and its brightness. */
  ring: 0, flow: 0, sound: 0,
  /** Photography: the lens leaves the camera, opens up; its iris; light through the glass. */
  lens: 0, glass: 0, iris: 0.12, beam: 0,
  /** The editing panels on the monitor. */
  desktop: 1,
};

/** When the camera is inside the lens, among the photographs. */
export const INSIDE = [74, 85] as const;

export function buildFilm() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const to = (at: number, len: number, v: Partial<typeof film>, ease?: string) => tl.to(film, { ...v, duration: len, ...(ease ? { ease } : {}) }, at);
  tl.to(film, { t: 100, duration: 100, ease: 'none' }, 0);
  // Light: lamp first, amber for the guitar, daylight over the camera, everything at the end.
  to(1, 13, { lamp: 1 }); to(4, 12, { cool: 0.34 });
  to(37, 8, { lamp: 0.34, amber: 1, cool: 0.05 });
  to(59, 7, { amber: 0.22, cool: 1, lamp: 0.2 });
  to(87, 8, { lamp: 0.95, amber: 0.6, cool: 0.5 });
  // Engineering.
  to(15, 6, { lift: 1 });
  to(17.5, 6.5, { explode: 1 }, 'power2.inOut');
  to(15, 18, { turn: 1 });
  to(22.5, 2, { notes: 1 }); to(28, 1.6, { notes: 0 });
  to(29, 5, { explode: 0 }, 'power2.inOut');
  to(31.5, 4, { lift: 0 });
  // Music.
  to(43, 2, { ring: 1 }); to(56, 6, { ring: 0 });
  to(44, 17, { flow: 1 }, 'sine.in');
  to(44, 4, { sound: 1 }); to(58, 5, { sound: 0 });
  // Photography.
  to(62, 5, { lens: 1 }); to(63.5, 5, { glass: 1 }, 'power2.inOut'); to(65, 3, { beam: 1 }); to(69.8, 1.8, { beam: 0 });
  to(69, 4.4, { iris: 1 }, 'power1.in');
  tl.set(film, { lens: 0, glass: 0, iris: 0.12, desktop: 0 }, 79);
  to(85.6, 3, { desktop: 1 });
  return tl;
}
