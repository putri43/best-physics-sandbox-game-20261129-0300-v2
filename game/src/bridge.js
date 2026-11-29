// Canyon Crossing v2 — the bridge: what the player builds, what holds the
// rover up, and what breaks. A truss is beams between pegs; a cable is a
// tension line from a high anchor. Every part costs material.
import { PEGS, ANCHORS, COST, MATERIAL_MAX, TRUSS_BEAMS, TRUSS_CABLES } from './config.js';
import { makeBeam, makeCable, breakBeam, updateBeamStress } from './physics.js';

const { Composite } = globalThis.Matter;

export function createBridge(engine) {
  return {
    engine,
    beams: [],
    cables: [],
    materialUsed: 0,
    // pegs currently occupied by a beam end (a peg takes one beam end each).
    pegUse: new Map(),
  };
}

export function materialLeft(bridge) {
  return MATERIAL_MAX - bridge.materialUsed;
}

function nearestPeg(x, y, maxDist = 34) {
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < PEGS.length; i++) {
    const d = Math.hypot(PEGS[i].x - x, PEGS[i].y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function nearestAnchor(x, y, maxDist = 40) {
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < ANCHORS.length; i++) {
    const d = Math.hypot(ANCHORS[i].x - x, ANCHORS[i].y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// Try to place a beam between the two pegs nearest the drag endpoints.
// Returns the beam, or null when the placement is illegal.
export function placeBeam(bridge, ax, ay, bx, by) {
  const ia = nearestPeg(ax, ay);
  const ib = nearestPeg(bx, by);
  if (ia === null || ib === null || ia === ib) return null;
  const pa = PEGS[ia];
  const pb = PEGS[ib];
  const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
  if (len < 40 || len > 260) return null;
  if (bridge.beams.some((b) => !b.broken && sameSpan(b, pa, pb))) return null;
  if (materialLeft(bridge) < COST.beam) return null;
  const beam = makeBeam(bridge.engine, pa.x, pa.y, pb.x, pb.y);
  beam.pegA = ia;
  beam.pegB = ib;
  bridge.beams.push(beam);
  bridge.materialUsed += COST.beam;
  return beam;
}

function sameSpan(b, pa, pb) {
  return (b.ax === pa.x && b.ay === pa.y && b.bx === pb.x && b.by === pb.y)
    || (b.ax === pb.x && b.ay === pb.y && b.bx === pa.x && b.by === pa.y);
}

export function placeCable(bridge, ax, ay, bx, by) {
  const ia = nearestAnchor(ax, ay);
  const ib = nearestPeg(bx, by);
  const ja = nearestPeg(ax, ay);
  const jb = nearestAnchor(bx, by);
  let from = null;
  let to = null;
  if (ia !== null && ib !== null) {
    from = ANCHORS[ia];
    to = PEGS[ib];
  } else if (ja !== null && jb !== null) {
    from = PEGS[ja];
    to = ANCHORS[jb];
  } else {
    return null;
  }
  if (materialLeft(bridge) < COST.cable) return null;
  const cable = makeCable(bridge.engine, from.x, from.y, to.x, to.y);
  bridge.cables.push(cable);
  bridge.materialUsed += COST.cable;
  return cable;
}

// Erase the beam whose body is nearest the point (only intact beams).
export function eraseAt(bridge, x, y) {
  let best = null;
  let bestD = 30;
  for (const b of bridge.beams) {
    if (b.broken) continue;
    const d = Math.hypot(b.body.position.x - x, b.body.position.y - y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  if (!best) return false;
  best.pins.forEach((p) => Composite.remove(bridge.engine.world, p));
  Composite.remove(bridge.engine.world, best.body);
  bridge.beams = bridge.beams.filter((b) => b !== best);
  bridge.materialUsed = Math.max(0, bridge.materialUsed - COST.beam);
  return true;
}

// Break the N most-stressed beams (the quake / overload path).
export function breakMostStressed(bridge, n, power) {
  const intact = bridge.beams.filter((b) => !b.broken)
    .sort((a, b) => b.stress - a.stress);
  const broken = [];
  for (const b of intact.slice(0, n)) {
    if (breakBeam(bridge.engine, b, power)) broken.push(b);
  }
  return broken;
}

// Refresh every beam's stress from the bodies currently resting on it.
export function refreshStress(bridge, roverBodies) {
  for (const b of bridge.beams) {
    if (b.broken) {
      b.stress = 1;
      continue;
    }
    let contacts = 0;
    for (const rb of roverBodies) {
      const d = Math.hypot(rb.position.x - b.body.position.x, rb.position.y - b.body.position.y);
      if (d < 70) contacts++;
    }
    updateBeamStress(b, contacts);
  }
}

// The autopilot's truss, built beam by beam so the build shot shows progress.
// One beam every 12 steps, starting on step 1.
export function buildTrussStep(bridge, step) {
  if (step % 12 === 1) {
    const idx = Math.floor(step / 12);
    if (idx < TRUSS_BEAMS.length) {
      const [ia, ib] = TRUSS_BEAMS[idx];
      const pa = PEGS[ia];
      const pb = PEGS[ib];
      if (!bridge.beams.some((b) => !b.broken && sameSpan(b, pa, pb))
        && materialLeft(bridge) >= COST.beam) {
        const beam = makeBeam(bridge.engine, pa.x, pa.y, pb.x, pb.y);
        beam.pegA = ia;
        beam.pegB = ib;
        bridge.beams.push(beam);
        bridge.materialUsed += COST.beam;
      }
    }
  }
  // Cables go on once the deck chord is done.
  if (step === TRUSS_BEAMS.length * 12) {
    for (const c of TRUSS_CABLES) {
      if (materialLeft(bridge) >= COST.cable) {
        const cable = makeCable(bridge.engine, c.from.x, c.from.y, PEGS[c.to].x, PEGS[c.to].y);
        bridge.cables.push(cable);
        bridge.materialUsed += COST.cable;
      }
    }
  }
}

// The full truss at once (for the cross / collapse / result shots).
export function buildFullTruss(bridge) {
  for (const [ia, ib] of TRUSS_BEAMS) {
    const pa = PEGS[ia];
    const pb = PEGS[ib];
    const beam = makeBeam(bridge.engine, pa.x, pa.y, pb.x, pb.y);
    beam.pegA = ia;
    beam.pegB = ib;
    bridge.beams.push(beam);
    bridge.materialUsed += COST.beam;
  }
  for (const c of TRUSS_CABLES) {
    const cable = makeCable(bridge.engine, c.from.x, c.from.y, PEGS[c.to].x, PEGS[c.to].y);
    bridge.cables.push(cable);
    bridge.materialUsed += COST.cable;
  }
}

export function bridgeCounts(bridge) {
  return {
    beams: bridge.beams.filter((b) => !b.broken).length,
    broken: bridge.beams.filter((b) => b.broken).length,
    cables: bridge.cables.length,
    materialUsed: bridge.materialUsed,
  };
}
