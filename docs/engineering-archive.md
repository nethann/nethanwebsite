# The Engineering Archive

The page at `/engineering`. An index on the left, one studio on the right, and any project one press away.

## Decisions

**Layout.** The window never scrolls. The index takes 30% (at least 330 px) and scrolls on its own, the showcase takes the rest, with title, text, technologies and buttons under the exhibit. Rows are 43 px; in a narrow index the category moves under the name. Below 860 px the showcase goes away and a tapped row opens in place.

**Look.** One dark graphite room with no panel: the list stands in the same light as the exhibit, like the other pages of the site. Warm white text, `#EFE8DE`, as on the homepage. Bodoni Moda italic for the page heading, Archivo for everything else. The chosen project is marked by its lettering alone (white, heavier, wider), with no box, border or accent color. A flag in the studio (`uFlag` in `Stage.ts`) keeps the lamps off the wall behind the list, so names stay readable over every set-up.

**Light.** The showcase is a photographer's studio, not a colored gradient: seamless paper that curves from floor to wall, a key lamp with soft shadows, a rim lamp from behind and a lamp on the wall. `lights.ts` holds nine set-ups (paper color, lamp positions, colors and strengths) and each project names one with `light`. They stay close to gray so that an object keeps its own colors. The list and the navigation keep their colors.

**Choreography.**

| Action | What happens | Time |
| --- | --- | --- |
| Click a row | the old exhibit and its light cross-fade into the new one, which turns into place | 760 ms |
| Click a row whose model comes apart | the model arrives in pieces and assembles itself | 1.7 s |
| Double-click a row, press Enter on it again, or View Project | the project opens | 850 ms |
| Back to Archive | the reverse, and focus returns to the row | 650 ms |
| Take apart | the parts separate, their names appear | 1.1 s, or by hand with the slider |

Opening moves the same object to the middle while the index slides aside. Pointing at a row changes nothing. Links and Take apart are in the preview and in the opened project (`Links` and `Apart` in `Detail.tsx`).

With reduced motion everything changes at once.

**State** (`state.ts`). Selected project, category, search, technology and list position live in one place and in `sessionStorage`. The open project is in the address (`/engineering/#reptrace`), so it can be shared. Opening from the index adds one history step and moving between projects replaces it, so browser Back always returns to the archive.

## Files

| File | Holds |
| --- | --- |
| `src/archive/projects.ts` | every project, in the order shown. **This is the file to edit.** |
| `src/archive/Stage.ts` | the studio: lamps, paper, camera, exhibits, fades |
| `src/archive/lights.ts` | the lighting set-ups |
| `src/archive/models.ts` | the interactive models, and their exploded views |
| `public/archive/model/` | viewing copies of Nethan's own 3D models |
| `src/archive/screens.ts` | the moving illustrations shown on the software screens |
| `src/archive/Archive.tsx`, `Index.tsx`, `Detail.tsx` | the page, the list, the opened project |
| `src/archive/github.ts` | date of the last update from GitHub, kept for a day, left out if GitHub does not answer |
| `src/archive/Plain.tsx` | the same content as a document, written into the HTML at build time |

## Adding a project

Add an object to `projects` in `projects.ts`. Only these are required:

```ts
{
  id: 'lamp', title: 'Desk Lamp', categories: ['fabrication'],
  summary: 'One sentence for the preview.',
  exhibit: { kind: 'picture', pictures: [{ src: 'archive/lamp.jpg', alt: 'What the picture shows' }] },
}
```

Everything else (`light`, `subtitle`, `year`, `overview`, `objective`, `process`, `challenges`, `architecture`, `parts`, `outcome`, `specs`, `gallery`, `repo`, `live`, `links`, `files`) is optional, and a section without content does not appear. Use `specs` for print time, filament or dimensions, and `files` for STL, STEP or 3MF downloads placed in `public/`.

An exhibit is one of four kinds: `picture`, `film`, `screen` (a drawing function in `screens.ts`) or `model` (a function in `models.ts`).

For a printable model, export it as `.glb`, pack it with `node scripts/pack-model.mjs lamp.glb public/archive/model/lamp.json 120` (120 is its width in millimeters) and add a line like `organizer` to `models.ts`. Keep it under about 60,000 triangles. The original STL or 3MF file does not belong in this public repository unless it should be downloadable.

Then photograph it for phones: run `npm run dev`, and in another window `node scripts/posters.mjs lamp`. This needs `npm i -D playwright-core` and Chrome.

To reorder or remove, move or delete the object. The list was tried with 143 projects.

## What is real

Texts, photos and films come from Nethan's repositories and earlier site. The Kintsugi planter, organizer, bust and pedalboard are Nethan's own models, simplified where needed; their sizes, filaments and print settings were read from the files. Joe's case is the preview mesh of his 3D Builds design (`node scripts/pack-joe.mjs preview.mesh.txt public/archive/model/joe.json`), and his face is redrawn from Nethan's photograph in `paintJoe` in `models.ts`; clicking the opened model pokes him and a quick shake makes him dizzy (`poke` and `shake` of a model). His text is Nethan's own description. The robot, pyramid, and AIY box are redrawn in code from those photos and diagrams, and say so on the page. The software screens are illustrations, except systemCleaner, which shows its own code. No print times, materials or results were made up: those fields are empty until they are known.
