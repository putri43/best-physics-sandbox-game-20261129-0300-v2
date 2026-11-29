// Canyon Crossing v2 — shots: the deterministic autopilot behind ?shot=.
// Each shot plays the real game forward a fixed number of steps and then
// freezes, so the screenshot is the same every run. No wall-clock, no
// Math.random: the seeded RNG decides every particle.
import { PEGS, TRUSS_BEAMS, WORLD } from './config.js';
import { buildTrussStep, buildFullTruss, breakMostStressed, materialLeft } from './bridge.js';
import { driveRover, roverX } from './rover.js';
import { spawnDust, spawnSparks, spawnConfetti } from './particles.js';
import { SCORE, MATERIAL_MAX } from './config.js';

export function createShotDirector(state) {
  const shot = state.shotName;
  return {
    shot,
    frozen: false,
    quakeDone: false,
    deliveredAt: -1,

    // One fixed step of autopilot. Returns true when the frame is frozen.
    step() {
      if (this.frozen || !shot) return false;
      const s = state.step;
      if (shot === 'build') return this.buildShot(s);
      if (shot === 'cross') return this.crossShot(s);
      if (shot === 'collapse') return this.collapseShot(s);
      if (shot === 'result') return this.resultShot(s);
      return false;
    },

    // The truss goes up beam by beam; the rover waits with its cargo.
    buildShot(s) {
      buildTrussStep(state.bridge, s);
      const idx = Math.floor(s / 12);
      if (idx < TRUSS_BEAMS.length) {
        const [ia, ib] = TRUSS_BEAMS[idx];
        state.ghost = { ax: PEGS[ia].x, ay: PEGS[ia].y, bx: PEGS[ib].x, by: PEGS[ib].y };
      } else {
        state.ghost = null;
      }
      if (s >= 240) {
        // Keep the ghost of the next beam: the shot reads as "building".
        this.frozen = true;
        return true;
      }
      return false;
    },

    // Full truss, rover drives; freeze the moment it reaches mid-span,
    // where the loaded bridge sags under it.
    crossShot(s) {
      if (s === 1) {
        buildFullTruss(state.bridge);
        state.mode = 'drive';
        state.tool = 'drive';
      }
      driveRover(state.rover, 1);
      if (state.step % 20 === 0 && state.rover) {
        spawnDust(state.particles, state.rng, roverX(state.rover) - 20, 296, 2);
      }
      if (roverX(state.rover) >= 640 || s >= 600) {
        this.frozen = true;
        return true;
      }
      return false;
    },

    // Full truss, rover drives to mid-span, then the quake snaps the three
    // most-loaded beams and the bridge comes apart around it.
    collapseShot(s) {
      if (s === 1) {
        buildFullTruss(state.bridge);
        state.mode = 'drive';
        state.tool = 'drive';
      }
      driveRover(state.rover, 1);
      if (!this.quakeDone && roverX(state.rover) >= 560) {
        this.quakeDone = true;
        this.quakeAt = s;
        const broken = breakMostStressed(state.bridge, 3, 1);
        for (const b of broken) {
          spawnSparks(state.particles, state.rng, b.body.position.x, b.body.position.y, 16);
          spawnDust(state.particles, state.rng, b.body.position.x, b.body.position.y, 10);
        }
        state.audio.rumble();
      }
      if (this.quakeDone && s >= this.quakeAt + 55) {
        this.frozen = true;
        return true;
      }
      if (s >= 700) {
        this.frozen = true;
        return true;
      }
      return false;
    },

    // Full truss, rover drives the whole crossing; freeze just after the
    // cargo passes the flag, confetti in the air, bridge intact behind.
    resultShot(s) {
      if (s === 1) {
        buildFullTruss(state.bridge);
        state.mode = 'drive';
        state.tool = 'drive';
      }
      if (state.rover.delivered) {
        // Brake at the flag so the rover stays in frame next to it.
        driveRover(state.rover, 0);
        if (this.deliveredAt < 0) this.deliveredAt = s;
      } else {
        driveRover(state.rover, 1);
      }
      if (this.deliveredAt >= 0 && s >= this.deliveredAt + 25) {
        this.frozen = true;
        return true;
      }
      if (s >= 900) {
        this.frozen = true;
        return true;
      }
      return false;
    },
  };
}

export function computeScore(state) {
  const seconds = Math.max(1, Math.round(state.clock));
  const thrift = Math.max(0, MATERIAL_MAX - state.bridge.materialUsed) * SCORE.thriftPerUnit;
  const speed = Math.max(0, SCORE.speedBase - seconds * SCORE.speedPerSec);
  return { cargo: SCORE.cargo, thrift, speed, total: SCORE.cargo + thrift + speed, seconds };
}

export function materialLeftText(state) {
  return materialLeft(state.bridge);
}

export { WORLD };
