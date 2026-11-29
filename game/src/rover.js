// Canyon Crossing v2 — the rover: a chunky little truck with three cargo
// crates, two driven wheels and a habit of tipping when the bridge gives way.
//
// Geometry is exact, with no overlapping bodies: the wheels touch the
// chassis only at the axle points, the crates sit on the flatbed, and the
// straps join crate bottoms to the chassis top. Overlapping bodies at spawn
// explode; this rover spawns clean.
import { WORLD } from './config.js';

const { Bodies, Body, Composite, Constraint } = globalThis.Matter;

// Wheel radius 17, resting on the cliff top (y = groundY): wheel centre
// groundY - 17, chassis centre 27 above that, crates on the flatbed.
export function createRover(engine, x = WORLD.spawnX) {
  const wheelY = WORLD.groundY - 17;
  const chassisY = wheelY - 27;
  const crateY = chassisY - 22;
  const chassis = Bodies.rectangle(x, chassisY, 92, 20, {
    density: 0.0022,
    friction: 0.6,
    restitution: 0.05,
    label: 'rover',
    chamfer: { radius: 5 },
  });
  const wheelA = Bodies.circle(x - 30, wheelY, 17, {
    density: 0.0028,
    friction: 1.0,
    restitution: 0.1,
    label: 'wheel',
  });
  const wheelB = Bodies.circle(x + 30, wheelY, 17, {
    density: 0.0028,
    friction: 1.0,
    restitution: 0.1,
    label: 'wheel',
  });
  // Axles: chassis point at the wheel centre, length 0.
  const axleA = Constraint.create({
    bodyA: chassis, pointA: { x: -30, y: 27 },
    bodyB: wheelA, pointB: { x: 0, y: 0 },
    stiffness: 0.9, damping: 0.1, length: 0,
  });
  const axleB = Constraint.create({
    bodyA: chassis, pointA: { x: 30, y: 27 },
    bodyB: wheelB, pointB: { x: 0, y: 0 },
    stiffness: 0.9, damping: 0.1, length: 0,
  });
  // Three cargo crates strapped on the flatbed: crate bottoms meet the
  // chassis top exactly, straps join bottom to top.
  const crates = [];
  for (let i = 0; i < 3; i++) {
    const dx = -26 + i * 26;
    const crate = Bodies.rectangle(x + dx, crateY, 24, 24, {
      density: 0.0016,
      friction: 0.7,
      restitution: 0.05,
      label: 'cargo',
      chamfer: { radius: 2 },
    });
    const strap = Constraint.create({
      bodyA: chassis, pointA: { x: dx, y: -10 },
      bodyB: crate, pointB: { x: 0, y: 12 },
      stiffness: 0.85, damping: 0.1, length: 0,
    });
    crates.push({ body: crate, strap });
  }
  Composite.add(engine.world, [chassis, wheelA, wheelB, axleA, axleB,
    ...crates.flatMap((c) => [c.body, c.strap])]);
  return {
    chassis, wheels: [wheelA, wheelB], crates,
    axles: [axleA, axleB],
    cargoAboard: true,
    delivered: false,
    lost: false,
  };
}

// Drive: spin the wheels. gas = +1 forward, -1 reverse, 0 coast.
export function driveRover(rover, gas) {
  const target = gas * 0.55;
  for (const w of rover.wheels) {
    Body.setAngularVelocity(w, target);
  }
}

export function roverBodies(rover) {
  return [rover.chassis, ...rover.wheels, ...rover.crates.map((c) => c.body)];
}

export function roverX(rover) {
  return rover.chassis.position.x;
}

export function roverSpeed(rover) {
  return rover.chassis.speed;
}

// Cargo is lost when a crate falls into the river or the rover tips over.
export function checkCargo(rover) {
  if (rover.lost || rover.delivered) return;
  for (const c of rover.crates) {
    const p = c.body.position;
    if (p.y > 440 && p.x > WORLD.leftCliffRight && p.x < WORLD.rightCliffLeft) {
      rover.lost = true;
      rover.cargoAboard = false;
      return;
    }
  }
  if (Math.abs(rover.chassis.angle) > 1.1) {
    rover.cargoAboard = false;
  }
}

export function removeRover(engine, rover) {
  const all = [rover.chassis, ...rover.wheels, ...rover.axles,
    ...rover.crates.flatMap((c) => [c.body, c.strap])];
  all.forEach((b) => Composite.remove(engine.world, b));
}
