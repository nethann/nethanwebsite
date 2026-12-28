# Music

One pinned frame, 4.7 screens of scrolling, one continuous camera move.

| Act | Stop (screens) | What happens |
|---|---|---|
| Introduction | 0 | The guitar can be strummed. Two links lead to the journey or straight to the recordings |
| Journey | 0.8 (2017), 1.6 (2020) | The camera moves up the fretboard. The years along the bottom can be clicked |
| Channels | 2.65 | The camera pulls back into the studio. The two channel photographs hang there as lit prints |
| Performances | 3.7 | The Listening Room: a strip of recordings that open in a player |

`STOPS` at the top of `src/pages/music.js` sets the stops and the page length. `path` is the camera, `glow` the background color.

## Changing things

- **Words, years, channels, recordings:** `music/index.html`.
- **A new recording:** copy a list item in `.strip` and add `NAME.mp4`, `NAME.jpg` (720 × 1280 poster) and `NAME.json` (360 waveform peaks from 0 to 1) to `public/film/`. The strip scrolls sideways once it is wider than its space, and arrows appear. The page gets no longer.
- **A channel photograph:** `public/channels/`. The 3D prints use the same files as the page and take their place from the page layout.

## What it takes care of

- Videos are requested only when a visitor opens one, and nothing makes a sound before a click. The 3D room stops drawing behind the player.
- Escape, the close button and a press outside close the player, stop the sound and return focus to the recording.
- Reduced motion shows one still frame per stop, and jumps instead of scrolling.
- Without WebGL the photographs show in the page itself. Without JavaScript the page is an ordinary document with links to the videos.
