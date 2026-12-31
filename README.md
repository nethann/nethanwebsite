# Nethan Nagendran, portfolio

Four pages: `/`, `/engineering/`, `/music/`, `/photography/`.
The homepage, The Creative Workbench, is React, TypeScript, React Three Fiber, GSAP ScrollTrigger and Lenis (`src/home/`). Its storyboard, studio layout and asset list are in `docs/studio.md`. The Photography page, The Floating Gallery, uses the same tools (`src/photography/`, plan in `docs/floating-gallery.md`). Engineering, The Engineering Archive, is React with plain three.js for its studio (`src/archive/`, plan in `docs/engineering-archive.md`). Music, a short film in four acts, is plain three.js (`src/pages/music.js`, guide in `docs/music.md`).

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static site in build/, works on any host

`npm run build:preview` writes links as `music/index.html` and folds the scripts into each page, for simple preview hosts.

## Changing things

- Résumé, LinkedIn and email links, and the photographs on the homepage: `src/home/config.ts`. A link left empty is not shown.
- Engineering projects: `src/archive/projects.ts` (guide: `docs/engineering-archive.md`)
- Other copy: `src/home/Overlay.tsx` for the homepage, the `index.html` of the other pages
- Photographs, their words, dates, places and collections: `src/photography/photos.ts`. Positions in the gallery: `src/photography/layout.ts`. See `docs/floating-gallery.md`.
- Music timeline, YouTube channels and recordings: `music/index.html` (guide: `docs/music.md`)
- The Engineering Archive is in `src/archive/`; the Music film is `src/pages/music.js`; the scroll engine is `src/core/stage.js`; the 3D models are in `src/models/`

Nothing plays sound until a visitor asks. With reduced motion turned on, scenes step between still frames.
The screens beside the software projects are illustrations, except systemCleaner, which shows code from its repository, and Random Key, which is redrawn from the app's window. Joe's case, the planter, organizer, bust and pedalboard are Nethan's own 3D models.
