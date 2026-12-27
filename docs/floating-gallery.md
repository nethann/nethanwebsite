# The Floating Gallery (`/photography`)

## To change the photographs

Everything about them is in `src/photography/photos.ts`: id, the three image files, title, description,
date, collection, location and optional camera details. Empty fields are not shown.

- **Descriptions** only say what is in the picture. Replace them with the stories behind them.
- **Dates and locations** are empty. The camera files say March 2026 but were edited in October 2025, so the camera's clock was wrong.
- **Added December 2026**: 16 photographs (the green hills, beach, waterfalls, turtle, wooden house, vintage cars, bonfire, burger and monkey) and the Cars collection.
- **Collections**: rename, reorder or extend the `collections` list. A new collection also needs a start distance in `layout.ts` (`first`).
- **A new photograph** needs `public/photos/<id>-l.jpg` (up to 2400 px), `-m.jpg` (1280 px) and `-s.jpg` (560 px), an entry in `photos.ts`, and a place in `layout.ts`. In development the console names any photograph without a place.

## Space

One dark hall, 275 units long, with a polished floor. The visitor's eye is at 0 and the floor at -3.7.
Each photograph has `[across, height, distance, printed height, turn]` in `layout.ts`. Printed heights run from 1.7
(intimate, close to the path) to 8.2 (fills the screen). Every collection has small prints near the path and at least one large
one that the path is aimed at and then swings around, so the scene is composed at each stop and not scattered.
Fourteen prints have a pool of light on a wall behind them, which gives them a cast shadow. All of them have a reflection and a pool of light on the floor.

Order: Landscapes, Nature, Architecture, Cars, Street photography, Still life, Portraits, ending at the photographer.

## Camera

Three smooth curves over distance (position across, height, and a point nine units ahead to look toward), so the camera
never jerks. A fourth curve turns scroll into distance and slows down in front of the largest photographs.
Tall screens narrow the hall, shrink the prints a little and widen the lens.

## Selecting a photograph

| Time | What happens |
| --- | --- |
| 0 to 1.9 s | The print leaves its place, turns once around its vertical axis, grows steadily and comes to rest facing the visitor. The path is computed in the visitor's own space, on a slight arc. |
| 0.05 to 1.55 s | The room loses focus and dims. The selected print is drawn after the blur, so it is never softened. |
| from 1.5 s | Title, description and details arrive one after another. |

Closing hides the words and runs the same film backwards. Scroll is held while a photograph is open and continues from the same pixel.
Previous and Next turn the print over; the other side is the next photograph, and the room moves to its place behind the blur.

## Type

Bodoni Moda for the headline and titles (italic on hover and closing words), Archivo for everything else. No text covers a selected photograph.

## Performance

- 560 px files first, 1280 px within 30 units, 2400 px only for a selected photograph or the eight that fill the screen. Large files are released afterwards.
- Photographs are not lit or tone mapped: light only lowers brightness in the gallery, and a selected photograph shows its file's own colors.
- One blur pass. Resolution steps down by itself if frames run long. Phones start with smaller files and fewer samples.

## Other visitors

Keyboard: Tab walks from photograph to photograph, Enter opens, arrows go to the previous and next, Escape closes.
With reduced motion, without WebGL or without scripts, the same photographs hang on a plain page (`Exhibition.tsx`), and details open without the flight.

## Files

`photos.ts` catalogue, `layout.ts` places and path, `state.ts` selection and its choreography, `textures.ts` loading,
`FloatingPhotograph.tsx`, `Hall.tsx` environment, `Visitor.tsx` camera and lens, `Collections.tsx` selector, `Detail.tsx` information, `Page.tsx` assembly.

Design aid: open `/photography/#still`, then call `__at(t)` and `__draw()` in the console to see the gallery at scroll position `t` (0 to 1).
