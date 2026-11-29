# Canyon Crossing — Bridge the Gap, Drive the Rover

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/putri43/best-physics-sandbox-game-20261129-0300-v2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/putri43/best-physics-sandbox-game-20261129-0300-v2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Build a bridge of beams and cables across the canyon, then drive the rover
and its cargo to the green flag — or watch the bridge come apart trying.

## How to play

- **Build** (tools 1–4): snap beams peg-to-peg, run cables from the gold
  anchors, erase mistakes, park the rover. Every beam costs material; a
  truss holds more than a line.
- **Drive** (▶ or Space): gas and brake with ◀ ▶. The bridge sags under the
  load — beams glow as they strain, and overloaded beams snap.
- **Demolish** (5 / Q): drop a bomb or shake the canyon with a quake and
  watch the whole thing come down.
- **Goal**: get the cargo to the green flag. Score = cargo safe (500) +
  material saved + speed bonus.

## Run it

```sh
# play in a browser
python3 -m http.server 8080
# open http://localhost:8080/game/index.html

# hand it in (writes dossier.json to out/)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Physics: [matter-js](https://brm.io/matter-js/) 0.20.0, vendored under
`game/vendor/`. Everything else is original code written for this entry.
