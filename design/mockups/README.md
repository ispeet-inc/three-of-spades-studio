# Table mockups

Source for the [design canvas](https://claude.ai/artifact/8EfEKWcmxa5ktthggzvL6a). Mockups only, not app code. This folder is not meant to be merged into `stable`.

## Where we are

Round 6 is the base: the Round 2 club table with only the lamp added. Sky likes it but it is not final. Still to work on: typography, spacing, sizing and smooth animation.

Still to draw after that: start, stats, whitewash, end of game on a phone, and a 6-player table.

## What Sky has asked for

- Minimal, elegant, premium. Smooth interactions and animations.
- Subtle signals with one job, like the lamp. Round 5 (threads, ripples, glows) was rejected as garish.
- Centre cards straight and neatly organised, so it is easy to see who played what.
- Hand cards overlap cleanly and lift on hover, like the live app.
- Everything a little smaller and calmer. "Everything seems to be screaming at me."
- 3♠ is not an odd colour. Round 6 shows a small "30" on it.
- Bids go up by the minimum step (5, or 10 from 200), or a custom bid.
- Scoreboard is hidden until opened.
- From PR 80: ivory card faces with dark red and near-black suits, square corners, the hand in its own tray at the bottom. Fonts there: Fraunces, DM Sans, IBM Plex Mono.
- The live app decides how the game behaves and what the text says. Notice its details, but do not copy its look.
- Desktop (about 70% of players) and phone in landscape (about 30%) are designed together.
- The terracotta "Open fan" theme is on hold as a later theme.
- Later variants: 3 players with 1 deck, and 5 or 6 players with 2 decks.

## Rules for the canvas

- Only add rounds. Never change or remove an older round.
- Update it with only the new boards and `canvas.json`, always on top of the live version.

## Build and check

Run from this folder:

    python3 r6/build6.py            # writes r6/project/ and r6/t-*.js
    node r4/sim.js "$PWD/r6/t-Lamp-play.js"   # plays full games on one board

Each round builds on the last: `r6/build6.py` → `r4/build4.py` → `r3/build3.py` → `build.py`. `r6/table.js` holds the score and lamp logic. Start a new round by copying `r6/` to `r7/` and changing its page name. `r6/look.py` takes pictures of each board, but its viewer paths belong to an old session, so update them first.

Older boards are kept on the canvas, not here. `canvas.json` still lists them.
