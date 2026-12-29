# The Floating Gallery (`/photography`)

## To change the photographs

Everything about them is in `src/photography/photos.ts`: id, the three image files, title, description,
date, collection, location and optional camera details. Empty fields are not shown.

- **Descriptions** only say what is in the picture. Replace them with the stories behind them.
- **Dates and locations** are empty. The camera files say March 2026 but were edited in October 2025, so the camera's clock was wrong.
- **Added December 2026**: 16 photographs (the green hills, beach, waterfalls, turtle, wooden house, vintage cars, bonfire, burger and monkey) and the Cars collection.
- **Collections**: rename, reorder or extend the `collections` list.
- **A new photograph** needs `public/photos/<id>-l.jpg` (up to 2400 px), `-m.jpg` (1280 px) and `-s.jpg` (560 px), and an entry in `photos.ts`. It gets its place by itself.

## The opening

Five photographs from five collections hang at the entrance, behind the title. `opening.ts` picks them by curated chance: its notes give each
photograph a brightness, a main color and a motif, and an opening never repeats a motif, mixes wide and tall, bright and dark, and leaves out what the last three visits opened with.
The choice is kept in the browser: the same five for the whole visit, others on the next one. A new photograph should get a line in `notes`.

The entrance is 23 units long (`ENTRY`, `slots` and `entrance()` in `layout.ts`). Once the visitor has walked past one of the five it hangs in its own place
further along, so no photograph is ever shown twice and the walk is complete.

## The two views

The two icons at the lower right change between the cinematic gallery (default) and quick browse (`Sheet.tsx`): all 39 photographs in rows,
at their own proportions, collection by collection. The collection names move the view that is open. The walk waits underneath and stops drawing;
returning continues at the same spot, or at another collection if the visitor moved to one meanwhile.
Photographs open in the same viewer from both.

## Space

One dark aisle with a polished floor that bends gently from side to side. The visitor's eye is at about 0.1 and the floor at -3.7.
The photographs hang by turns on the left and right, close to the aisle and 4.3 units apart, in the order of `photos.ts`. Wide prints and new collections get a little more room.
`layout.ts` computes every place and size from the window: from the point where the visitor meets a print (8 units away, 11 for wide ones) it is whole and in view.
`usual` and `special` hold the small differences in size, height and distance that keep the row alive.
Fourteen prints have a pool of light on a wall behind them, which gives them a cast shadow. All of them have a reflection and a pool of light on the floor.

Order: Landscapes, Nature, Architecture, Cars, Street photography, Still life, Portraits, ending at the photographer.

## Camera

The visitor walks along the aisle and looks nine units ahead along it. Scrolling moves evenly; the length of the walk on the page is the height of `.track` in
`photography.css` (17 screens, 15 on phones). A lower number makes the scroll faster.
Tall screens narrow the hall and widen the lens.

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
`FloatingPhotograph.tsx`, `Hall.tsx` environment, `Visitor.tsx` camera and lens, `Collections.tsx` selector and view switch, `opening.ts` the opening, `Sheet.tsx` quick browse, `Detail.tsx` information, `Page.tsx` assembly.

Design aid: open `/photography/#still`, then call `__at(t)` and `__draw()` in the console to see the gallery at scroll position `t` (0 to 1).
