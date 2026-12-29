# The Floating Gallery (`/photography`)

An opening, one gallery that changes in place, and a short ending. About two screens in all.

## To change the photographs

Everything about them is in `src/photography/photos.ts`: id, the three image files, title, description,
date, collection, location and optional camera details. Empty fields are not shown.

- **Descriptions** only say what is in the picture. Replace them with the stories behind them.
- **Dates and locations** are empty. The camera files say March 2026 but were edited in October 2025, so the camera's clock was wrong.
- **Collections**: rename, reorder or extend the `collections` list. Counts and arrangements follow by themselves.
- **A new photograph** needs `public/photos/<id>-l.jpg` (up to 2400 px), `-m.jpg` (1280 px) and `-s.jpg` (560 px) and an entry in `photos.ts`. A line in `opening.ts` (light, main color, motif) helps the opening choose well.

## The opening

`opening.ts` picks five photographs (four are shown on tall screens). They always come from different collections and never share a
motif, such as two waterfalls. It prefers one or two wide prints, light and dark together, and no color more than twice.
The choice stays for the visit (`sessionStorage`). The last fifteen photographs shown are avoided next time (`localStorage`, in the visitor's own browser only).
The same five are the first arrangement of All, so entering the gallery moves them and swaps nothing.

## Two ways of looking

- **Cinematic gallery** (first): arrangements of three to six floating prints. The arrows, arrow keys, a swipe or a sideways wheel lead to the next one.
- **Contact sheet**: two columns on phones, three to five elsewhere, at the original proportions. Changing the view keeps the collection and returns to the photographs last seen.

## Where prints hang

`compose.ts` works in screen pixels. It tries every order of an arrangement in columns (wide screens) or rows (tall ones), and keeps
the one with the largest smallest print and no print that takes over. Results always lie between the site's bar and the selector, with space between them,
at the photographs' own proportions, and are worked out again when the window changes. `hang()` then finds the point in the 3D room, 8 to 11 units away,
that shows exactly that rectangle. The buttons over the prints use the same rectangles, so pointer, touch and keyboard always match the picture.

## Selecting a photograph

| Time | What happens |
| --- | --- |
| 0 to 1.3 s | The print leaves its place or its cell, turns once, and comes to rest whole, facing the visitor. |
| 0.05 to 1.05 s | The room or the sheet loses focus and dims. |
| from 1 s | Title, description and details arrive. |

Previous, Next, the arrow keys, a swipe and the strip of thumbnails turn the print over to another one. Behind the blur the gallery moves to where
that photograph hangs. Close, Escape or a press beside the photograph puts it back.

## Performance

- 560 px files first, 1280 px for what is hanging, 2400 px only for a selected photograph. Sharper files are released a few seconds after a print leaves.
- Nothing is drawn while the prints are out of sight. Resolution steps down by itself if frames run long.

## Other visitors

With reduced motion or without WebGL the same page shows the pictures themselves, with short fades and no flight. Without scripts all photographs are on a plain page (`Exhibition.tsx`).

## Files

`photos.ts` catalogue, `opening.ts` choice for a visit, `compose.ts` places, `state.ts` what is shown and its choreography, `Page.tsx` assembly and prints' buttons,
`Dock.tsx` collections, arrows and views, `Sheet.tsx` contact sheet, `Detail.tsx` viewer, `Gallery.tsx`, `FloatingPhotograph.tsx`, `Hall.tsx`, `Visitor.tsx` the 3D room, `textures.ts` loading.
