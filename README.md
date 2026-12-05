# Starfarer — Deep Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/leondazzle614/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/leondazzle614/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete space exploration game that plays offline in a desktop browser from its own
files. Pilot a survey ship across a 2D star map, scan 7 invented planets for resources,
and mind your fuel: thrust burns it, docking at Homestead Station refuels it, and running
dry far from home strands you. A 3-minute mission clock makes every route a decision;
further planets pay more.

## How to play

- **Turn** with ← → or A D, **thrust** with ↑ or W — the ship drifts, so plan your burns.
- **Scan** a nearby planet with E or Space (or click the planet) to log its resource and
  earn credits. Scan all 7 for a survey bonus.
- **Click** anywhere to set a gold waypoint marker.
- **Pause** with P or Esc. Your best credits total is kept in the browser.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or build the hand-in the same way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Screenshots

Staged from the game's own code (`?shot=start|play|end&seed=1`):

- `1-start.jpg` — the ship at Homestead, the map and an empty log
- `2-play.jpg` — mid-flight, 3 planets surveyed, 220 credits, 72% fuel
- `3-end.jpg` — stranded out of fuel with 5 of 7 planets surveyed

---

<sub>Entered on [make.fun](https://make.fun/?ref=w6xx5t3a&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
