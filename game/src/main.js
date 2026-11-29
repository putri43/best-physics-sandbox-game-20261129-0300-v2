// Canyon Crossing v2 — main: the game loop, the modes, and the state machine.
// Build a bridge of beams and cables across the canyon, then drive the rover
// and its cargo to the green flag. Same twist as v1, staged for the camera.
//
// Shots are staged SYNCHRONOUSLY at load (?shot=): the autopilot steps the
// real game forward in a plain for-loop until the scene is set, then the
// frame freezes. The render loop only paints after that, so the screenshot
// is the same every run whatever the browser does with timers.
import { CANVAS_W, CANVAS_H, WORLD, TOOLS, MATERIAL_MAX } from './config.js';
import { mulberry32 } from './rng.js';
import { createEngine, stepEngine, isOverRiver, breakBeam } from './physics.js';
import { buildTerrain } from './world.js';
import { createBridge, placeBeam, placeCable, eraseAt, breakMostStressed, refreshStress } from './bridge.js';
import { createRover, driveRover, roverBodies, roverX, checkCargo, removeRover } from './rover.js';
import { createParticles, spawnDust, spawnSparks, spawnConfetti, updateParticles } from './particles.js';
import { drawGame } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createShotDirector, computeScore } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const rng = mulberry32(20261129);
const audio = createAudio();
const engine = createEngine();
buildTerrain(engine);
const bridge = createBridge(engine);
const rover = createRover(engine);
const particles = createParticles();

const state = {
  step: 0,
  clock: 0,
  mode: 'build', // build | drive | demolish
  tool: 'beam',
  bridge,
  rover,
  particles,
  rng,
  audio,
  shotName,
  ghost: null,
  banner: null,
  frozen: false,
  driving: false,
  driveStart: 0,
  bombs: [],
};

const director = createShotDirector(state);

// ---- tools ---------------------------------------------------------------
function useTool(id) {
  audio.unlock();
  if (id === 'drive') {
    state.mode = 'drive';
    state.tool = 'drive';
    state.driving = true;
    state.driveStart = state.step;
    return;
  }
  if (id === 'reset') {
    location.reload();
    return;
  }
  if (id === 'quake') {
    quake();
    return;
  }
  state.tool = id;
  state.mode = 'build';
}

function quake() {
  state.mode = 'demolish';
  const broken = breakMostStressed(bridge, 3, 1);
  for (const b of broken) {
    spawnSparks(particles, rng, b.body.position.x, b.body.position.y, 16);
    spawnDust(particles, rng, b.body.position.x, b.body.position.y, 10);
  }
  audio.rumble();
  setTimeout(() => { if (state.mode === 'demolish') state.mode = 'build'; }, 900);
}

function toggleMode() {
  if (state.mode === 'drive') {
    state.mode = 'build';
    state.tool = 'beam';
    state.driving = false;
  } else {
    useTool('drive');
  }
}

const actions = {
  useTool,
  toggleMode,
  reset: () => location.reload(),
  press(p) {
    audio.unlock();
    if (state.mode !== 'build') return;
    if (state.tool === 'rover') {
      // Re-park the rover on the left cliff.
      if (p.x < WORLD.leftCliffRight && p.y < WORLD.groundY + 40) {
        removeRover(engine, state.rover);
        state.rover = createRover(engine, p.x);
      }
      return;
    }
    if (state.tool === 'erase') {
      eraseAt(bridge, p.x, p.y);
      return;
    }
    if (state.tool === 'bomb') {
      dropBomb(p.x, p.y);
      return;
    }
    state._drag = p;
  },
  drag(from, to) {
    if (state.mode !== 'build' || !state._drag) return;
    if (state.tool === 'beam') state.ghost = { ax: from.x, ay: from.y, bx: to.x, by: to.y };
  },
  release(from, to) {
    if (state.mode !== 'build') return;
    if (state.tool === 'beam') {
      const b = placeBeam(bridge, from.x, from.y, to.x, to.y);
      if (b) audio.place();
    } else if (state.tool === 'cable') {
      const c = placeCable(bridge, from.x, from.y, to.x, to.y);
      if (c) audio.place();
    }
    state.ghost = null;
    state._drag = null;
  },
};

function dropBomb(x, y) {
  const { Bodies, Composite } = globalThis.Matter;
  const bomb = Bodies.circle(x, y, 12, {
    density: 0.004, friction: 0.4, restitution: 0.3, label: 'bomb',
  });
  Composite.add(engine.world, bomb);
  state.bombs.push({ body: bomb, fuse: 90 });
}

const input = createInput(canvas, state, actions);

// ---- one fixed step of the game -------------------------------------------
function stepGame() {
  state.step++;
  state.clock = Math.floor(state.step / 60);
  // Shot autopilot drives the sim; interactive play reads the input.
  if (shotName) {
    director.step();
  } else if (state.mode === 'drive') {
    driveRover(state.rover, input.gas() || 1);
  }
  stepEngine(engine);
  refreshStress(bridge, roverBodies(state.rover));
  updateParticles(particles);
  // Wheel dust while driving.
  if (!shotName && state.mode === 'drive' && state.step % 15 === 0 && state.rover) {
    spawnDust(particles, rng, roverX(state.rover) - 24, 296, 2);
  }
  // Bombs: explode on contact with a beam or after the fuse.
  for (let i = state.bombs.length - 1; i >= 0; i--) {
    const bomb = state.bombs[i];
    bomb.fuse--;
    let boom = bomb.fuse <= 0;
    if (!boom) {
      for (const b of bridge.beams) {
        if (b.broken) continue;
        if (Math.hypot(b.body.position.x - bomb.body.position.x, b.body.position.y - bomb.body.position.y) < 46) {
          boom = true;
          break;
        }
      }
    }
    if (boom) {
      const { Composite } = globalThis.Matter;
      Composite.remove(engine.world, bomb.body);
      state.bombs.splice(i, 1);
      const broken = breakMostStressed(bridge, 2, 1);
      for (const b of broken) {
        spawnSparks(particles, rng, b.body.position.x, b.body.position.y, 16);
      }
      spawnDust(particles, rng, bomb.body.position.x, bomb.body.position.y, 12);
      audio.snap();
    }
  }
  // Beams overloaded by the rover snap on their own — but only after a
  // sustained overload, so a single noisy step never snaps a beam.
  for (const b of bridge.beams) {
    if (b.broken) continue;
    if (b.stress >= 0.98) {
      b.overload = (b.overload || 0) + 1;
    } else {
      b.overload = 0;
    }
    if (b.overload >= 30) {
      if (breakBeam(engine, b, 1)) {
        spawnSparks(particles, rng, b.body.position.x, b.body.position.y, 12);
        audio.snap();
      }
    }
  }
  // Delivery + cargo checks.
  checkCargo(state.rover);
  if (state.rover && !state.rover.delivered && state.rover.cargoAboard
    && roverX(state.rover) >= WORLD.flagX - 30) {
    state.rover.delivered = true;
    const sc = computeScore(state);
    state.banner = {
      title: 'CARGO DELIVERED!',
      sub: `Cargo safe: ${sc.cargo} pts · Thrift: ${sc.thrift} pts · Speed: ${sc.speed} pts — SCORE ${sc.total}`,
    };
    spawnConfetti(particles, rng, WORLD.flagX, 120, 50);
    audio.chime();
  }
  if (state.rover && state.rover.lost && !state.banner) {
    state.banner = {
      title: 'CARGO LOST',
      sub: 'The river took it. Press R and build a stronger bridge.',
    };
  }
  // A broken beam's debris that sinks below the river is gone for good.
  for (const b of bridge.beams) {
    if (b.broken && isOverRiver(b.body.position.x, b.body.position.y) && b.body.position.y > 470) {
      const { Composite } = globalThis.Matter;
      Composite.remove(engine.world, b.body);
    }
  }
}

// ---- staging: shots play the real game forward before the first paint -----
if (shotName) {
  for (let i = 0; i < 1200; i++) {
    stepGame();
    if (director.frozen) break;
  }
  state.frozen = true;
}

// ---- render loop: paints what is there, steps only when live --------------
function tick() {
  if (!state.frozen) stepGame();
  drawGame(ctx, state);
  requestAnimationFrame(tick);
}

// Expose a handle for the test harness.
window.__canyon = { state, engine, bridge };
requestAnimationFrame(tick);
