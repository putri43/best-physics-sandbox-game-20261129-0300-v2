// Canyon Crossing v2 — the world: static terrain bodies plus everything the
// background needs to look like a place, not a void. Cliffs carry strata
// bands; the canyon floor is a river, so a fall costs the cargo.
import { WORLD, COLORS } from './config.js';

const { Bodies } = globalThis.Matter;

export function buildTerrain(engine) {
  const statics = [];
  const add = (x, y, w, h) => {
    const b = Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.9, label: 'terrain' });
    statics.push(b);
    return b;
  };
  // Left cliff: a wide block whose top is the deck line.
  add(WORLD.leftCliffRight / 2 - 140, WORLD.groundY + 90, WORLD.leftCliffRight + 280, 180);
  // Right cliff.
  add(WORLD.rightCliffLeft + (1280 - WORLD.rightCliffLeft) / 2 + 140, WORLD.groundY + 90, (1280 - WORLD.rightCliffLeft) + 280, 180);
  // Mid-canyon rock spire the deck rests on.
  const pillar = WORLD.pillar;
  add((pillar.x0 + pillar.x1) / 2, pillar.top + 70, pillar.x1 - pillar.x0, 140);
  // Canyon floor under the river (stops fallen pieces just below the water).
  add(640, WORLD.riverTop + 40, 900, 60);
  statics.forEach((b) => globalThis.Matter.Composite.add(engine.world, b));
  return statics;
}

// Distant mesas and drifting clouds, drawn behind everything.
export function drawBackground(ctx, t, rngSeed) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.45, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 480);

  // Sun with a soft halo, high on the right.
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(1120, 74, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.25)';
  ctx.beginPath();
  ctx.arc(1120, 74, 46, 0, Math.PI * 2);
  ctx.fill();

  // Far mesas: layered silhouettes so the horizon is not a flat line.
  ctx.fillStyle = COLORS.mesaFar;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(0, 250); ctx.lineTo(120, 238); ctx.lineTo(240, 262);
  ctx.lineTo(360, 240); ctx.lineTo(520, 266); ctx.lineTo(700, 246);
  ctx.lineTo(880, 264); ctx.lineTo(1040, 242); ctx.lineTo(1280, 258);
  ctx.lineTo(1280, 300); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.mesaNear;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(0, 276); ctx.lineTo(160, 266); ctx.lineTo(330, 282);
  ctx.lineTo(560, 268); ctx.lineTo(760, 284); ctx.lineTo(980, 270);
  ctx.lineTo(1280, 280); ctx.lineTo(1280, 300); ctx.closePath();
  ctx.fill();

  // Slow clouds drifting on the seeded clock.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [
    { x: 180, y: 96, s: 1.0 }, { x: 520, y: 70, s: 0.8 },
    { x: 860, y: 110, s: 1.1 }, { x: 90, y: 150, s: 0.7 },
  ];
  for (const c of clouds) {
    const x = ((c.x + t * 6) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 46 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 28 * c.s, c.y + 4, 30 * c.s, 10 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  void rngSeed;
}

// Cliff faces with strata bands, grassy tops and a river that moves.
export function drawTerrain(ctx, t) {
  const W = WORLD;
  // Left cliff.
  drawCliff(ctx, -20, W.leftCliffRight, W.groundY);
  // Right cliff.
  drawCliff(ctx, W.rightCliffLeft, 1300, W.groundY);
  // Rock spire.
  ctx.fillStyle = COLORS.cliffFace;
  ctx.fillRect(W.pillar.x0, W.pillar.top, W.pillar.x1 - W.pillar.x0, 138);
  ctx.fillStyle = COLORS.strata1;
  ctx.fillRect(W.pillar.x0, W.pillar.top + 34, W.pillar.x1 - W.pillar.x0, 10);
  ctx.fillStyle = COLORS.strata2;
  ctx.fillRect(W.pillar.x0, W.pillar.top + 78, W.pillar.x1 - W.pillar.x0, 12);
  ctx.fillStyle = COLORS.cliffTop;
  ctx.fillRect(W.pillar.x0 - 3, W.pillar.top - 4, W.pillar.x1 - W.pillar.x0 + 6, 8);

  // River at the canyon floor, with moving glints.
  const rg = ctx.createLinearGradient(0, W.riverTop, 0, 480);
  rg.addColorStop(0, COLORS.riverLight);
  rg.addColorStop(1, COLORS.river);
  ctx.fillStyle = rg;
  ctx.fillRect(W.leftCliffRight, W.riverTop, W.rightCliffLeft - W.leftCliffRight, 480 - W.riverTop);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = W.leftCliffRight + 60 + i * 170 + ((t * 24) % 170);
    const xx = x > W.rightCliffLeft - 20 ? x - 850 : x;
    ctx.beginPath();
    ctx.moveTo(xx, W.riverTop + 12 + (i % 3) * 8);
    ctx.lineTo(xx + 34, W.riverTop + 12 + (i % 3) * 8);
    ctx.stroke();
  }
}

function drawCliff(ctx, x0, x1, topY) {
  ctx.fillStyle = COLORS.cliffFace;
  ctx.fillRect(x0, topY, x1 - x0, 480 - topY);
  // Strata bands.
  ctx.fillStyle = COLORS.strata1;
  ctx.fillRect(x0, topY + 42, x1 - x0, 12);
  ctx.fillRect(x0, topY + 108, x1 - x0, 9);
  ctx.fillStyle = COLORS.strata2;
  ctx.fillRect(x0, topY + 74, x1 - x0, 10);
  ctx.fillRect(x0, topY + 140, x1 - x0, 12);
  // Grassy top edge.
  ctx.fillStyle = COLORS.cliffTop;
  ctx.fillRect(x0, topY - 5, x1 - x0, 10);
  // Cracks for texture.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (const [cx, cy, len] of [[40, topY + 60, 26], [x1 - x0 - 60, topY + 96, 30], [(x1 - x0) / 2, topY + 130, 22]]) {
    ctx.beginPath();
    ctx.moveTo(x0 + cx, cy);
    ctx.lineTo(x0 + cx + 8, cy + len);
    ctx.stroke();
  }
}

// The green flag and its "deliver here" label on the right cliff.
export function drawFlag(ctx, t) {
  const x = WORLD.flagX;
  const y = WORLD.groundY;
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 64);
  ctx.stroke();
  const wave = Math.sin(t * 3) * 4;
  ctx.fillStyle = COLORS.flag;
  ctx.beginPath();
  ctx.moveTo(x, y - 64);
  ctx.quadraticCurveTo(x + 22, y - 60 + wave, x + 40, y - 54);
  ctx.lineTo(x, y - 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eafff0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DELIVER CARGO HERE', x + 6, y + 22);
}
