# Starwarden Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/konzlodon74-dot/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/konzlodon74-dot/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A 2D canvas space-exploration game. You pilot the survey ship **SV Wanderer**
across an uncharted sector under a Starwarden charting contract: chart 6
bodies, collect 4 samples from planets and derelict sites, and dock back at
Haven Station — all before your fuel runs out.

Bounty page: https://make.fun/bounty/best-space-exploration-game-20261204-1200

## How to play

- **WASD / Arrow keys** — turn and thrust. The ship keeps its momentum:
  coasting is free, braking (S / Down) costs fuel like any burn.
- **SPACE / E** — fire a scan pulse (small fuel cost) that reveals nearby
  planets, derelicts and depots on your chart.
- **F** — dock at a nearby planet, site or depot (slow down first).
  Docking at planets/sites collects a sample; depots refuel and patch hull.
- **Mouse click** — drop a navigation waypoint; the nav arrow points to it.
- **M** — full star map. **R** — fly again after the voyage ends.

Asteroid fields damage your hull on impact. Fuel is the real enemy: plan
routes between depots, scan before you burn, and never drift dry.

Win: chart 6 bodies + hold 4 samples, then dock at Haven Station.
Lose: hull reaches zero, or you run out of fuel adrift.

## Tech

Static files only — open `game/index.html` in a browser (or serve `game/`
with any static server). No network, no external assets. The entry program
`main.ts` (Node 22, standard library only) assembles `game/` and
`screenshots/` and writes `dossier.json` via the vendored makefun-game
library.

## License

MIT — see LICENSE.
