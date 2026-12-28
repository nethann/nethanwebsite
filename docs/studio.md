# The Creative Workbench

The homepage is one room and one camera move. Scrolling runs a clock from 0 to 100; everything in the film reads that clock, so scrolling back runs it in reverse. Units: 1 = 10 cm, desk top at y = 0, the room faces +z.

## Layout

The desk is 2.8 m of dark walnut, read left to right.

| Zone | What is there |
| --- | --- |
| Left, engineering | Laptop, soldering station, Raspberry Pi, ESP32, caliper on a drawing, earlier prints, the sensor enclosure, shelf with books and filament |
| Centre, music | Koa guitar on walnut slats, stage microphone, monitors, audio interface, looper and pedals, headphones, notebook |
| Right, photography | Canon EOS R7, three lenses, loose prints, monitor with an edit open, two framed photographs |

## Storyboard, camera and light

| Clock | Picture | Camera | Light | Words |
| --- | --- | --- | --- | --- |
| 0 to 14 | Dim studio, silhouettes | Slow push from 2 m toward the desk | Lamp warms up when the room has loaded | Name parts like a doorway; "Where logic meets imagination." |
| 14 to 38 | Enclosure lifts, opens along one axis, is annotated, closes | Arc around the enclosure | Lamp at full, a little daylight | "I build." assembled from two halves |
| 38 to 60 | Along the strings, then back as sound crosses the room | Rises along the neck, 25 cm from the strings | Lamp falls, amber rises | "I express." swings letter by letter |
| 60 to 74 | The sound leads to the camera; lens leaves the mount and opens; light bends through it | Side view, round to the front, through the iris | Amber falls, daylight rises | "I capture." is pulled into focus |
| 74 to 85 | Nethan's portrait, first filling the view, then with a second, smaller print beside a short introduction | Backs out, drifts, goes into the smaller print | The two prints only | "I'm Nethan." is uncovered from the side of the portrait |
| 85 to 100 | The smaller print turns out to be the monitor; pull back to the whole desk | From the screen to a high wide view | All three groups | "Different mediums. One curiosity.", links |

The two joins (into the portrait, out of the smaller print) are matched: the same picture fills the frame on both sides.

## Type

Archivo for the name and headings (heavy to build, light to capture), Bodoni Moda italic for the tagline, music and "One curiosity."

## Files

| File in src/home | Job |
| --- | --- |
| `config.ts` | Links, photographs and the two pictures of Nethan to replace |
| `film.ts` | GSAP timeline: light, lens, enclosure, sound |
| `words.ts` | GSAP timeline: type |
| `shots.ts`, `CameraRig.tsx` | Camera path and focus |
| `Environment.tsx` | Desk, wall, and everything that stands still |
| `Enclosure.tsx`, `Guitar.tsx`, `Waves.tsx`, `CameraLens.tsx`, `Portrait.tsx` | What moves |
| `Lighting.tsx`, `light.ts` | Live lights, baked light, reflections |
| `materials.ts` | Every surface, by name |
| `Post.tsx` | Depth of field, vignette, grain |
| `quality.ts` | High, medium and low settings (try `?quality=low`) |

## Assets: what is temporary

All models were made for this page in Blender from code. None are scans or manufacturer files. These stand in for real objects and can be swapped:

| Model | Status | To replace |
| --- | --- | --- |
| Canon EOS R7 body | Stand-in, shaped by eye | `camera()` in `studio/props.py` |
| Lens | Invented 50 mm, engraved with Nethan's name | `src/models/lens.js` |
| Sensor enclosure, its board and the drawing | Invented concept, not a real project | `proto_*` in `studio/props.py`, artwork in `studio/draw.js` |
| Interface, headphones, speakers, microphone | Generic, unbranded | `studio/props.py`, `studio/build.py` |
| Guitar, looper, pedals | From the Music page, after the listed gear | `src/models/` |
| Photographs | Nethan's own | `src/home/config.ts` |
| Laptop screen | Code from the systemCleaner repository | `screen_code` in `studio/draw.js` |

To use a bought or scanned GLB, import it in `studio/build.py` the way `load('guitar', …)` does, give its materials names, add those names to `materials.ts`, and bake again.

## Rebuilding the studio

Needs Python with `bpy`, `numpy`, `pillow`, `oidn`. The bake takes about seven minutes on four cores.

1. `node studio/make.mjs <dev url> <work>` draws screens, boards and paper, and exports the guitar and pedals.
2. `python studio/wood.py <work>` makes the walnut. `python studio/textures.py <work> public/studio/tex` writes web textures.
3. `python studio/build.py <work> preview` renders stills to check. `python studio/build.py <work> bake` bakes the light and exports the model.
4. `sh studio/finish.sh <work> <python>` packs the light and compresses the model.
5. `node scripts/stills.mjs` takes the five stills used for reduced motion and browsers without 3D.
