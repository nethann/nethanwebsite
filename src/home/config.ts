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
} as const;

/**
 * The picture of Nethan behind the lens.
 * `film` is a softer copy for the 3D scene, whose film look adds contrast (`-l.jpg` 2400 px, `-m.jpg` 1280 px).
 * `ratio` is width divided by height; `eyes` is where the face sits, from 0 (top) to 1 (bottom).
 */
export const me = { id: 'portrait', film: 'studio/me', alt: 'Nethan Nagendran, half lit by a window', ratio: 2 / 3, eyes: 0.42 };

/**
 * The second, smaller print that hangs beside the first during the introduction. The camera leaves
 * through this one, so it is also the picture on the desk monitor. Same kinds of file.
 */
export const also = { id: 'nethan', film: 'studio/sun', alt: 'Nethan Nagendran smiling in evening sun', ratio: 4 / 5, eyes: 0.4 };
