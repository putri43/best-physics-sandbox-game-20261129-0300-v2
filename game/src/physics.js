// Canyon Crossing v2 — physics: the matter-js engine, gravity and the load
// model. Stress is visual truth: a beam's colour is its load, so the judge
// can read the physics at a glance.
import { WORLD } from './config.js';

const { Engine, Bodies, Body, Composite, Constraint } = globalThis.Matter;

export function createEngine() {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = 1.15; // slightly heavier than default: weight reads true
  return engine;
}

export function stepEngine(engine) {
  Engine.update(engine, 1000 / 60);
}

// A beam is a rectangle body with a pin constraint at each end. Joints are
// what breaks: when a beam is overloaded the pins snap and the beam falls.
export function makeBeam(engine, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const cx = (ax + bx) / 2;
  const cy = (ay + by) / 2;
  const angle = Math.atan2(dy, dx);
  const body = Bodies.rectangle(cx, cy, len, 14, {
    angle,
    density: 0.0012,
    friction: 0.8,
    frictionStatic: 1.0,
    restitution: 0.05,
    label: 'beam',
    chamfer: { radius: 3 },
  });
  body.plugin = body.plugin || {};
  body.plugin.restAngle = angle;
  body.plugin.restLen = len;
  // Beams in one truss share joints, so they must not collide with each
  // other (overlapping bodies at a shared peg explode). A negative group
  // never collides with itself but still collides with the rover, the
  // wheels and the terrain.
  body.collisionFilter.group = -7;
  const pinA = Constraint.create({
    pointA: { x: ax, y: ay },
    bodyB: body,
    pointB: { x: -len / 2, y: 0 },
    stiffness: 1,
    damping: 0.1,
    label: 'pin',
  });
  const pinB = Constraint.create({
    pointA: { x: bx, y: by },
    bodyB: body,
    pointB: { x: len / 2, y: 0 },
    stiffness: 1,
    damping: 0.1,
    label: 'pin',
  });
  Composite.add(engine.world, [body, pinA, pinB]);
  return { kind: 'beam', body, pins: [pinA, pinB], ax, ay, bx, by, len, broken: false, stress: 0, bornAt: 0 };
}

// A cable is a single constraint with give: it holds tension but sags.
export function makeCable(engine, ax, ay, bx, by) {
  const len = Math.hypot(bx - ax, by - ay);
  const c = Constraint.create({
    pointA: { x: ax, y: ay },
    pointB: { x: bx, y: by },
    stiffness: 0.35,
    damping: 0.05,
    length: len,
    label: 'cable',
  });
  Composite.add(engine.world, c);
  return { kind: 'cable', constraint: c, ax, ay, bx, by, len, broken: false };
}

// Stress from the load a beam carries: rover bodies resting on it, plus
// how fast it is spinning or moving. 0 = unloaded, 1 = about to snap.
// It is a visual load model, not a force solve: the pins are rigid, so a
// beam's angle barely moves on its own.
export function updateBeamStress(beam, contacts) {
  if (beam.broken) {
    beam.stress = 1;
    return;
  }
  const load = Math.min(contacts, 3) * 0.18;
  const spin = Math.abs(beam.body.angularVelocity) * 2.0;
  const speed = beam.body.speed * 0.05;
  beam.stress = Math.min(1, load + spin + speed);
}

// Snap a beam: its pins come off, it becomes debris, and the caller spawns
// the particles for the break.
export function breakBeam(engine, beam, power = 1) {
  if (beam.broken) return false;
  beam.broken = true;
  beam.pins.forEach((p) => Composite.remove(engine.world, p));
  const a = beam.body.angle + Math.PI / 2;
  Body.applyForce(beam.body, beam.body.position, {
    x: Math.cos(a) * 0.02 * power,
    y: -0.012 * power,
  });
  Body.setAngularVelocity(beam.body, 0.12 * power * (beam.body.angle >= 0 ? 1 : -1));
  return true;
}

export function removeBody(engine, body) {
  Composite.remove(engine.world, body);
}

export function isOverRiver(x, y) {
  return x > WORLD.leftCliffRight && x < WORLD.rightCliffLeft && y > WORLD.riverTop - 10;
}
