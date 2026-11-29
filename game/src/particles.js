// Canyon Crossing v2 — particles: dust at the wheels, sparks when a beam
// snaps, and confetti when the cargo lands. All seeded, all deterministic.
import { range } from './rng.js';

export function createParticles() {
  return [];
}

// A puff of dust: slow, brown-grey, fades as it rises.
export function spawnDust(list, rng, x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    list.push({
      kind: 'dust',
      x: x + range(rng, -14, 14),
      y: y + range(rng, -6, 6),
      vx: range(rng, -0.4, 0.4),
      vy: range(rng, -0.9, -0.2),
      r: range(rng, 4, 9),
      life: 1,
      decay: range(rng, 0.02, 0.04),
    });
  }
}

// A burst of sparks: fast, orange, short-lived.
export function spawnSparks(list, rng, x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const sp = range(rng, 1.5, 4.5);
    list.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1,
      r: range(rng, 1.5, 3),
      life: 1,
      decay: range(rng, 0.05, 0.1),
    });
  }
}

// Confetti: coloured rectangles that flutter down.
export function spawnConfetti(list, rng, x, y, n = 40) {
  const colors = ['#ffd94d', '#37d67a', '#e05a8a', '#4da3ff', '#ff8a3d'];
  for (let i = 0; i < n; i++) {
    list.push({
      kind: 'confetti',
      x: x + range(rng, -120, 120),
      y: y + range(rng, -30, 10),
      vx: range(rng, -0.5, 0.5),
      vy: range(rng, 0.6, 1.6),
      r: range(rng, 3, 6),
      rot: rng() * Math.PI,
      vr: range(rng, -0.12, 0.12),
      color: colors[Math.floor(rng() * colors.length)],
      life: 1,
      decay: 0.008,
    });
  }
}

export function updateParticles(list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'dust') p.vy -= 0.01;
    if (p.kind === 'spark') p.vy += 0.12;
    if (p.kind === 'confetti') {
      p.rot += p.vr;
      p.vx = Math.sin(p.y * 0.05 + p.rot) * 0.4;
    }
    p.life -= p.decay;
    if (p.life <= 0 || p.y > 480) list.splice(i, 1);
  }
}

export function drawParticles(ctx, list) {
  for (const p of list) {
    if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(190,170,140,${(p.life * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1.6 - p.life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,170,60,${p.life.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    }
  }
}
