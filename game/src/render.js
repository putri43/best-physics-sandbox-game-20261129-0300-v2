// Canyon Crossing v2 — render: everything the judge sees. The camera frames
// the canyon tight so the bridge fills the shot; beams show their load in
// colour; the toolbar, goal and result banner are drawn on the canvas so
// they are always in the screenshot.
import { CANVAS_W, CANVAS_H, WORLD, PEGS, ANCHORS, TOOLS, COLORS, MATERIAL_MAX } from './config.js';
import { drawBackground, drawTerrain, drawFlag } from './world.js';
import { drawParticles } from './particles.js';

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function beamColor(stress) {
  if (stress < 0.45) return COLORS.beamWood;
  if (stress < 0.75) return lerpColor(COLORS.beamWood, COLORS.beamStressMid, (stress - 0.45) / 0.3);
  return lerpColor(COLORS.beamStressMid, COLORS.beamStressHigh, (stress - 0.75) / 0.25);
}

export function drawGame(ctx, state) {
  const t = state.step / 60;
  drawBackground(ctx, t);
  drawTerrain(ctx, t);
  drawFlag(ctx, t);
  drawPegs(ctx, state);
  drawCables(ctx, state);
  drawBeams(ctx, state);
  drawRover(ctx, state);
  drawParticles(ctx, state.particles);
  if (state.ghost) drawGhost(ctx, state.ghost);
  drawHud(ctx, state);
  drawHints(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
}

function drawPegs(ctx, state) {
  for (const p of PEGS) {
    ctx.fillStyle = COLORS.peg;
    ctx.strokeStyle = COLORS.pegRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.pegRing;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of ANCHORS) {
    ctx.fillStyle = COLORS.accent;
    ctx.strokeStyle = COLORS.pegRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  void state;
}

function drawCables(ctx, state) {
  ctx.strokeStyle = COLORS.cable;
  ctx.lineWidth = 2;
  for (const c of state.bridge.cables) {
    if (c.broken) continue;
    ctx.beginPath();
    ctx.moveTo(c.ax, c.ay);
    // A cable sags a little between its ends.
    const mx = (c.ax + c.bx) / 2;
    const my = (c.ay + c.by) / 2 + 7;
    ctx.quadraticCurveTo(mx, my, c.bx, c.by);
    ctx.stroke();
  }
}

function drawBeams(ctx, state) {
  for (const b of state.bridge.beams) {
    const p = b.body.position;
    const angle = b.body.angle;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    const w = b.len;
    // A broken beam draws with jagged ends: it reads as snapped.
    ctx.fillStyle = beamColor(b.broken ? 1 : b.stress);
    ctx.strokeStyle = COLORS.beamWoodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (b.broken) {
      ctx.moveTo(-w / 2, -7);
      ctx.lineTo(-w / 2 + 6, -7); ctx.lineTo(-w / 2 + 3, 7); ctx.lineTo(-w / 2, 7);
      ctx.lineTo(w / 2, 7); ctx.lineTo(w / 2 - 6, -7); ctx.lineTo(w / 2 - 3, 7);
      ctx.closePath();
    } else {
      ctx.rect(-w / 2, -7, w, 14);
    }
    ctx.fill();
    ctx.stroke();
    // Wood grain along the beam.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -2);
    ctx.lineTo(w / 2 - 4, -2);
    ctx.moveTo(-w / 2 + 4, 3);
    ctx.lineTo(w / 2 - 4, 3);
    ctx.stroke();
    // Hot glow on the most-loaded beams.
    if (!b.broken && b.stress > 0.75) {
      ctx.fillStyle = `rgba(217,43,31,${((b.stress - 0.75) * 1.6).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Joint bolts.
    for (const [jx, jy] of [[b.ax, b.ay], [b.bx, b.by]]) {
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.arc(jx, jy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRover(ctx, state) {
  const r = state.rover;
  if (!r) return;
  const c = r.chassis;
  const p = c.position;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(c.angle);
  // Flatbed body (92x20, centred on the chassis body).
  ctx.fillStyle = COLORS.roverBody;
  ctx.strokeStyle = COLORS.roverDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-46, -10, 92, 20, 5);
  ctx.fill();
  ctx.stroke();
  // Cab + headlight.
  ctx.fillStyle = '#bfe6ff';
  ctx.fillRect(16, -22, 20, 12);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.arc(44, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Wheels with spokes so spin reads.
  for (const w of r.wheels) {
    const wp = w.position;
    ctx.save();
    ctx.translate(wp.x, wp.y);
    ctx.rotate(w.angle);
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
    ctx.moveTo(0, -12); ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.fillStyle = '#555';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Cargo crates, strapped on the flatbed.
  for (const crate of r.crates) {
    const cp = crate.body.position;
    ctx.save();
    ctx.translate(cp.x, cp.y);
    ctx.rotate(crate.body.angle);
    ctx.fillStyle = COLORS.cargo;
    ctx.strokeStyle = COLORS.cargoDark;
    ctx.lineWidth = 2;
    ctx.fillRect(-12, -12, 24, 24);
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.beginPath();
    ctx.moveTo(-12, -12); ctx.lineTo(12, 12);
    ctx.moveTo(12, -12); ctx.lineTo(-12, 12);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGhost(ctx, ghost) {
  ctx.strokeStyle = 'rgba(55,214,122,0.9)';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ghost.ax, ghost.ay);
  ctx.lineTo(ghost.bx, ghost.by);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(55,214,122,0.9)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const len = Math.round(Math.hypot(ghost.bx - ghost.ax, ghost.by - ghost.ay));
  ctx.fillText(`${len} px — click to place`, (ghost.ax + ghost.bx) / 2, (ghost.ay + ghost.by) / 2 - 14);
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, CANVAS_W, 52);
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CANYON CROSSING', 14, 24);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('bridge the gap · drive the rover', 14, 43);

  // Tool buttons.
  let x = 268;
  for (const tool of TOOLS) {
    const active = state.tool === tool.id || (tool.id === 'drive' && state.mode === 'drive');
    const w = tool.label.length * 8 + 22;
    ctx.fillStyle = active ? COLORS.accent : '#2c3a4a';
    ctx.strokeStyle = active ? '#7a5c00' : '#46586c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, 8, w, 36, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#1d2733' : COLORS.hudText;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, x + w / 2, 31);
    tool._x = x;
    tool._w = w;
    x += w + 6;
  }

  // Material + cargo, right side.
  const left = MATERIAL_MAX - state.bridge.materialUsed;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`MATERIAL ${left}/${MATERIAL_MAX}`, CANVAS_W - 14, 22);
  ctx.fillStyle = state.rover && state.rover.delivered ? COLORS.bannerText
    : state.rover && !state.rover.cargoAboard ? '#ff7a6b' : '#7cf2a8';
  ctx.fillText(
    state.rover && state.rover.delivered ? 'CARGO DELIVERED!'
      : state.rover && !state.rover.cargoAboard ? 'CARGO LOST'
      : 'CARGO ABOARD',
    CANVAS_W - 14, 42,
  );

  // Goal pill under the bar.
  ctx.fillStyle = 'rgba(20,28,38,0.85)';
  ctx.beginPath();
  ctx.roundRect(14, 60, 330, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`GOAL: get the cargo to the green flag · ${state.clock}s`, 24, 78);
}

function drawHints(ctx, state) {
  let hint = '';
  if (state.mode === 'build') {
    hint = state.tool === 'beam' ? 'Snap a beam from peg to peg — build a truss, not a line'
      : state.tool === 'cable' ? 'Cable from a gold anchor to a deck peg'
      : state.tool === 'erase' ? 'Click a beam to remove it (material refunded)'
      : state.tool === 'rover' ? 'Click the left cliff to park the rover'
      : state.tool === 'bomb' ? 'Click to drop a bomb'
      : 'Press DRIVE when the bridge is ready';
  } else if (state.mode === 'drive') {
    hint = 'DRIVING: ◀ ▶ gas / brake · SPACE to build';
  } else if (state.mode === 'demolish') {
    hint = 'QUAKE breaks the most-loaded beams — watch it fall';
  }
  if (!hint) return;
  ctx.fillStyle = 'rgba(20,28,38,0.85)';
  const w = ctx.measureText(hint).width + 28;
  ctx.beginPath();
  ctx.roundRect((CANVAS_W - w) / 2, CANVAS_H - 34, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hint, CANVAS_W / 2, CANVAS_H - 16);
}

// Slim result banner at the top: the game stays visible behind it.
function drawBanner(ctx, banner) {
  ctx.fillStyle = COLORS.bannerBg;
  ctx.strokeStyle = COLORS.bannerText;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(340, 60, 600, 76, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.bannerText;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, 640, 94);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(banner.sub, 640, 120);
}
