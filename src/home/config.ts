/** Everything on the homepage that is meant to be swapped lives here. */

/** Leave a link empty and it is left out of the closing row. */
export const links = {
  resume: '', // e.g. './resume.pdf' (put the file in public/)
  github: 'https://github.com/nethann',
  linkedin: '', // e.g. 'https://www.linkedin.com/in/…'
  email: '', // e.g. 'name@example.com'
};

/** Photographs, by file name in public/photos/. Replace any of them freely. */
export const pictures = {
  /** Loose prints on the desk. */
  prints: { photo_carousel: 'carousel', photo_road: 'road', photo_geese: 'geese', photo_ridge: 'ridge', photo_elder: 'elder' },
  /** Framed on the wall. */
  frames: { photo_bridge: 'bridge', photo_village: 'village' },
  /** Seen through the lens, in order. The last one becomes the picture on the monitor. */
  gallery: ['carousel', 'bridge', 'pool', 'bear', 'ridge', 'strip', 'driftwood', 'village'],
} as const;
