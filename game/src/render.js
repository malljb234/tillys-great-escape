// Everything the player sees: the world, the HUD, the title, pause and
// end screens. Screenshots are frames of this code, so every screen is
// drawn to read at a glance when shrunk.
import {
  ENDINGS,
  FARMER,
  GOAL_METRES,
  GROUND_Y,
  HINTS,
  PALETTE,
  PLAYER,
  VIEW,
  ZONES,
} from './config.js';
import {
  drawBackground,
  drawFarmer,
  drawGate,
  drawHazard,
  drawHaystack,
  drawItem,
  drawPantryDoor,
  drawSparkle,
  drawTurkey,
} from './sprites.js';
import { zoneAt } from './world.js';

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke || PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
}

function button(ctx, input, x, y, w, h, label, font, action) {
  const hover =
    input.mouse.x >= x && input.mouse.x <= x + w && input.mouse.y >= y && input.mouse.y <= y + h;
  ctx.fillStyle = hover ? '#ffca28' : '#ffb300';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font || 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  input.registerButton({ x, y, w, h }, action || 'click');
  return hover;
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawFrame(ctx, world, ui, input) {
  const s = world.state;
  const { zone } = zoneAt(s.metres);
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * s.shake * 14, (Math.random() - 0.5) * s.shake * 10);
  }
  drawBackground(ctx, zone, s.distancePx, s.time);

  if (ui.screen === 'title') {
    drawTitle(ctx, world, ui, input);
  } else {
    drawPlay(ctx, world, ui, input, zone);
    if (ui.screen === 'pause') drawPause(ctx, ui, input);
    if (ui.screen === 'end') drawEnd(ctx, world, ui, input);
  }
  ctx.restore();
}

function drawPlay(ctx, world, ui, input, zone) {
  const s = world.state;
  const toScreen = (wx) => PLAYER.x + (wx - s.distancePx);

  // Structures first, then hazards and pickups.
  for (const e of s.entities) {
    if (e.taken) continue;
    const sx = toScreen(e.x);
    if (sx < -180 || sx > VIEW.width + 180) continue;
    if (e.kind === 'haystack') drawHaystack(ctx, sx, GROUND_Y);
    if (e.kind === 'pantry') drawPantryDoor(ctx, sx, GROUND_Y, false);
    if (e.kind === 'gate') drawGate(ctx, sx, GROUND_Y);
  }
  for (const e of s.entities) {
    if (e.taken) continue;
    const sx = toScreen(e.x);
    if (sx < -180 || sx > VIEW.width + 180) continue;
    if (e.kind === 'knife' && e.state === 'warn') {
      // Warning marker so the drop reads before it falls.
      ctx.strokeStyle = '#d32f2f';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(sx + e.w / 2, GROUND_Y + 4, 20, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#d32f2f';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', sx + e.w / 2, GROUND_Y - 66);
    }
    if (['corn', 'feather', 'pepper', 'key'].includes(e.kind)) {
      drawItem(ctx, e.kind, sx, GROUND_Y, s.time);
    } else if (!['haystack', 'pantry', 'gate'].includes(e.kind)) {
      drawHazard(ctx, e, sx, GROUND_Y, s.time);
    }
  }

  // The farmer: visible at the left edge when the gap is small, hunting
  // at the haystack while he searches, dizzy while stunned.
  const searching = s.hidden && s.farmerSearch > 0;
  let farmerX;
  if (searching) {
    const stack = s.entities.find((e) => e.kind === 'haystack' && Math.abs(e.x + e.w / 2 - s.distancePx) < 120);
    farmerX = stack ? toScreen(stack.x) + 70 : PLAYER.x - 120;
  } else {
    farmerX = PLAYER.x - 120 - s.gap * 2.5;
  }
  drawFarmer(ctx, farmerX, GROUND_Y, { walkPhase: s.time, searching: searching || s.stunT > 0 });
  if (s.stunT > 0) {
    drawSparkle(ctx, farmerX + 34, GROUND_Y - 128, '#ffca28');
    drawSparkle(ctx, farmerX + 52, GROUND_Y - 120, '#fff59d');
  }

  // Tilly, flashing briefly after a hit.
  const flash = s.invulnT > 0 && Math.floor(s.time * 12) % 2 === 0;
  if (!flash) {
    drawTurkey(ctx, PLAYER.x, GROUND_Y - s.py, {
      runPhase: s.time,
      airborne: s.airborne,
      hidden: s.hidden,
    });
  }
  if (s.hidden) {
    ctx.fillStyle = 'rgba(255,248,225,0.9)';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN…', PLAYER.x + 31, GROUND_Y - 96);
  }

  // Particles.
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    drawSparkle(ctx, PLAYER.x + (p.x - s.distancePx), p.y, p.colour);
  }
  ctx.globalAlpha = 1;

  // Danger pulse when the farmer is about to grab Tilly.
  if (s.gap < 18 && s.mode === 'play') {
    const a = 0.22 + Math.sin(s.time * 8) * 0.12;
    ctx.strokeStyle = `rgba(211,47,47,${a})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, VIEW.width - 14, VIEW.height - 14);
  }

  drawHud(ctx, world, ui, zone);

  // Stage banner.
  if (s.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, s.bannerT);
    ctx.fillStyle = 'rgba(43,26,18,0.72)';
    ctx.fillRect(180, 96, 600, 54);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.bannerText, VIEW.width / 2, 133);
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, world, ui, zone) {
  const s = world.state;
  // Top bar.
  ctx.fillStyle = 'rgba(43,26,18,0.92)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${s.score}`, 16, 28);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${Math.floor(s.metres)}m / ${GOAL_METRES}m`, 16, 52);

  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = s.timer < 20 ? '#ff8a65' : PALETTE.cream;
  ctx.fillText(`DINNER IN ${fmtTime(s.timer)}`, VIEW.width / 2, 30);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(zone.name.toUpperCase(), VIEW.width / 2, 52);

  ctx.textAlign = 'right';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`BEST ${Math.max(ui.best, s.score)}`, VIEW.width - 16, 28);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(ui.muted ? 'M: SOUND OFF' : 'M: SOUND ON', VIEW.width - 16, 52);

  // Distance progress bar with stage ticks and the gate.
  const barX = 16;
  const barY = 70;
  const barW = VIEW.width - 32;
  ctx.fillStyle = 'rgba(43,26,18,0.6)';
  ctx.fillRect(barX, barY, barW, 10);
  ctx.fillStyle = '#ffca28';
  ctx.fillRect(barX, barY, barW * Math.min(1, s.metres / GOAL_METRES), 10);
  for (const z of ZONES) {
    if (z.from === 0) continue;
    const tx = barX + barW * (z.from / GOAL_METRES);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(tx, barY - 3, 3, 16);
  }
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(barX + barW - 4, barY - 5, 4, 20);

  // Farmer meter, bottom left.
  const mX = 16;
  const mY = VIEW.height - 44;
  ctx.fillStyle = 'rgba(43,26,18,0.9)';
  ctx.fillRect(mX - 6, mY - 24, 250, 42);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', mX, mY - 8);
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(mX + 76, mY - 20, 150, 12);
  const gapRatio = s.gap / FARMER.gapMax;
  ctx.fillStyle = gapRatio < 0.25 ? '#e53935' : gapRatio < 0.5 ? '#fb8c00' : '#7cb342';
  ctx.fillRect(mX + 76, mY - 20, 150 * gapRatio, 12);

  // Inventory, bottom right.
  const iX = VIEW.width - 330;
  ctx.fillStyle = 'rgba(43,26,18,0.9)';
  ctx.fillRect(iX, mY - 24, 314, 42);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CORN ${s.cornStreak}/4`, iX + 10, mY - 8);
  ctx.fillText(`PEPPER x${s.pepper}`, iX + 108, mY - 8);
  ctx.fillText(`FEATHER ${s.feathers}/5`, iX + 204, mY - 8);
  if (s.keys > 0) {
    ctx.fillStyle = '#ffee58';
    ctx.fillText(`KEY x${s.keys}`, iX + 10, mY + 12);
  }
  if (s.dashReady) {
    ctx.fillStyle = '#ffca28';
    ctx.fillText('DASH READY — press E!', iX + 116, mY + 12);
  } else if (s.dashT > 0) {
    ctx.fillStyle = '#80d8ff';
    ctx.fillText('DASHING!', iX + 116, mY + 12);
  }

  // Hint bar, bottom centre.
  const hint = HINTS[ui.hintIndex % HINTS.length];
  ctx.fillStyle = 'rgba(43,26,18,0.6)';
  const hw = 520;
  ctx.fillRect((VIEW.width - hw) / 2, VIEW.height - 30, hw, 24);
  ctx.fillStyle = '#ffe0b2';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW.width / 2, VIEW.height - 13);
}

function drawTitle(ctx, world, ui, input) {
  const s = world.state;
  // Idle scene: Tilly and the farmer facing off on the farmyard.
  drawTurkey(ctx, 150, GROUND_Y - 10, { runPhase: s.time * 0.4 });
  drawFarmer(ctx, 690, GROUND_Y, { walkPhase: s.time * 0.4 });

  ctx.fillStyle = 'rgba(43,26,18,0.45)';
  ctx.fillRect(0, 40, VIEW.width, 150);
  ctx.fillStyle = '#fff8e1';
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText("TILLY'S GREAT ESCAPE", VIEW.width / 2, 104);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#ffca28';
  ctx.fillText('A turkey, a farmer, and one dinner bell. Run for the forest gate!', VIEW.width / 2, 142);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. Farmer Bram is coming faster.', VIEW.width / 2, 172);

  panel(ctx, 250, 218, 460, 148, 'rgba(43,26,18,0.78)');
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '19px Georgia, serif';
  const lines = [
    'Run: A / D or Arrow keys — hold Right to sprint',
    'Jump: Space / Up — Hide in hay: Down',
    'Use item: E — Pause: P — Sound: M',
    'Collect corn, peppers, keys and golden feathers.',
    'Reach the forest gate before dinner is served!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 246 + i * 26));

  button(ctx, input, VIEW.width / 2 - 130, 392, 260, 56, '▶  START RUN', 'bold 26px Georgia, serif', 'start');
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '16px Georgia, serif';
  if (ui.best > 0) ctx.fillText(`Best score: ${ui.best}`, VIEW.width / 2, 478);
  ctx.fillText('An original game — art, sound and code made for this bounty.', VIEW.width / 2, 502);
}

function drawPause(ctx, ui, input) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 330, 170, 300, 200, 'rgba(43,26,18,0.92)');
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 216);
  button(ctx, input, 380, 244, 200, 46, 'RESUME', 'bold 22px Georgia, serif', 'resume');
  button(ctx, input, 380, 302, 200, 46, 'RESTART', 'bold 22px Georgia, serif', 'restart');
}

function drawEnd(ctx, world, ui, input) {
  const s = world.state;
  const ending = ENDINGS[s.ending] || ENDINGS.caught;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 210, 108, 540, 330, 'rgba(43,26,18,0.94)');
  ctx.fillStyle = ending.colour;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(ending.title, VIEW.width / 2, 166);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '19px Georgia, serif';
  ending.lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 202 + i * 28));
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`Score ${s.score}   •   Distance ${Math.floor(s.metres)}m`, VIEW.width / 2, 276);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(
    `Golden feathers ${s.feathers}/5   •   Hides ${s.hides}   •   Sneeze bombs ${s.bombs}`,
    VIEW.width / 2,
    306,
  );
  button(ctx, input, VIEW.width / 2 - 120, 336, 240, 52, '↻  RUN AGAIN (R)', 'bold 22px Georgia, serif', 'restart');
  ctx.fillStyle = '#ffe0b2';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('The farmer never gives up. Neither should Tilly.', VIEW.width / 2, 416);
}
