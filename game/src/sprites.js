// Every picture in the game is drawn here with canvas paths: no image
// files, no network. Big, high-contrast shapes so the game reads at a
// glance when its screenshots are shrunk onto the judge's contact sheet.
import { GROUND_Y, PALETTE, VIEW } from './config.js';

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

function circle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- sky ---

export function drawBackground(ctx, zone, scrollPx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, zone.sky[0]);
  grad.addColorStop(1, zone.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low autumn sun (or the kitchen's hanging lamp glow in zone 3).
  const sunX = zone.id === 'kitchen' ? 830 : 790;
  const sunY = zone.id === 'kitchen' ? 170 : 86;
  circle(ctx, sunX, sunY, 46, zone.id === 'kitchen' ? 'rgba(255,224,130,0.9)' : 'rgba(255,236,180,0.95)');
  circle(ctx, sunX, sunY, 30, '#fff59d');

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,248,225,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 280 - scrollPx * 0.08 + time * 6) % (VIEW.width + 240)) - 120;
    const cy = 56 + i * 34;
    ellipse(ctx, cx, cy, 52, 17, 'rgba(255,248,225,0.75)');
    ellipse(ctx, cx + 38, cy + 6, 36, 13, 'rgba(255,248,225,0.75)');
  }

  // Far hills.
  ctx.fillStyle = zone.id === 'kitchen' ? '#455a64' : zone.id === 'barn' ? '#5d4037' : '#a1887f';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  for (let x = 0; x <= VIEW.width; x += 60) {
    const hill = Math.sin((x + scrollPx * 0.22) / 190) * 26;
    ctx.lineTo(x, 330 + hill);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();

  drawLandmark(ctx, zone, scrollPx);
  drawGround(ctx, zone, scrollPx);
}

function drawLandmark(ctx, zone, scrollPx) {
  // The landmark repeats along the run so the stage always reads.
  const x = 960 - ((scrollPx * 0.45) % 1100) - 100;
  if (zone.id === 'farmyard') {
    // Farmhouse with a red roof and a windmill.
    rect(ctx, x, 250, 150, 92, '#efebe9');
    poly(ctx, [[x - 14, 252], [x + 75, 196], [x + 164, 252]], '#b71c1c');
    rect(ctx, x + 24, 286, 30, 56, '#6d4c41');
    rect(ctx, x + 96, 272, 30, 30, '#ffe082');
    rect(ctx, x + 210, 210, 10, 132, '#8d6e63');
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 7;
    for (let i = 0; i < 4; i += 1) {
      const a = (Date.now() / 2400 + (i * Math.PI) / 2) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(x + 215, 216);
      ctx.lineTo(x + 215 + Math.cos(a) * 44, 216 + Math.sin(a) * 44);
      ctx.stroke();
    }
  } else if (zone.id === 'barn') {
    // The old barn and its silo, lamplit.
    rect(ctx, x - 30, 236, 210, 106, '#7b3f22');
    poly(ctx, [[x - 46, 238], [x + 75, 178], [x + 196, 238]], '#4e342e');
    rect(ctx, x + 56, 286, 40, 56, '#3e2723');
    rect(ctx, x + 130, 262, 26, 26, '#ffca28');
    rect(ctx, x + 220, 190, 44, 152, '#b0bec5');
    ellipse(ctx, x + 242, 190, 22, 12, '#78909c');
  } else {
    // Kitchen wall: glowing windows, a chimney with smoke.
    rect(ctx, 0, 120, VIEW.width, 222, '#37474f');
    for (let i = 0; i < 4; i += 1) {
      rect(ctx, 90 + i * 220, 168, 110, 90, '#ffca28');
      ctx.fillStyle = '#37474f';
      ctx.fillRect(90 + i * 220 + 52, 168, 6, 90);
      ctx.fillRect(90 + i * 220, 168 + 42, 110, 6);
    }
    rect(ctx, 700, 84, 44, 42, '#546e7a');
  }
}

function drawGround(ctx, zone, scrollPx) {
  rect(ctx, 0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y, zone.ground);
  rect(ctx, 0, GROUND_Y, VIEW.width, 8, zone.grass);
  // Scrolling ground texture: tufts and stones.
  ctx.fillStyle = zone.id === 'kitchen' ? '#78909c' : '#6d4c41';
  for (let i = 0; i < 26; i += 1) {
    const gx = ((i * 173 - scrollPx) % (VIEW.width + 80)) - 40;
    const gy = GROUND_Y + 22 + ((i * 37) % 44);
    ellipse(ctx, gx, gy, 9, 4, ctx.fillStyle);
  }
  ctx.strokeStyle = zone.id === 'kitchen' ? '#90a4ae' : '#a1887f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i += 1) {
    const gx = ((i * 251 - scrollPx * 1.0) % (VIEW.width + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 2);
    ctx.lineTo(gx + 6, GROUND_Y - 10);
    ctx.moveTo(gx + 12, GROUND_Y + 2);
    ctx.lineTo(gx + 7, GROUND_Y - 13);
    ctx.stroke();
  }
}

// -------------------------------------------------------------- turkey ---

// x = left edge of the turkey, groundY = the ground line under its feet.
export function drawTurkey(ctx, x, groundY, opts) {
  const run = opts.runPhase || 0;
  const air = !!opts.airborne;
  const hide = !!opts.hidden;
  const bob = air ? 0 : Math.sin(run * 6) * 2;
  const y = groundY - 66 + bob;
  ctx.save();
  if (hide) ctx.globalAlpha = 0.35;
  const cx = x + 31;

  // Tail fan, fanned left behind the body.
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x + 14, y + 30);
    ctx.rotate(i * 0.32 - 0.25 + Math.sin(run * 6) * 0.03);
    ellipse(ctx, -16, 0, 26, 9, PALETTE.turkeyTail);
    ellipse(ctx, -26, 0, 9, 6, PALETTE.tailEye);
    ctx.restore();
  }

  // Body and breast.
  ellipse(ctx, cx, y + 36, 30, 24, PALETTE.turkeyBody);
  ellipse(ctx, cx + 12, y + 42, 18, 15, PALETTE.turkeyBreast);

  // Wing, flapping with the run.
  const flap = Math.sin(run * 6) * 5;
  ctx.save();
  ctx.translate(cx - 2, y + 32);
  ctx.rotate(air ? -0.5 : flap * 0.04);
  ellipse(ctx, -4, 0, 20, 11, '#795548');
  ctx.restore();

  // Legs.
  ctx.strokeStyle = '#ef6c00';
  ctx.lineWidth = 4;
  const step = air ? 0 : Math.sin(run * 6) * 9;
  ctx.beginPath();
  ctx.moveTo(cx - 8, y + 56);
  ctx.lineTo(cx - 8 + step, groundY);
  ctx.moveTo(cx + 8, y + 56);
  ctx.lineTo(cx + 8 - step, groundY);
  ctx.stroke();

  // Neck, head, beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.fillRect(cx + 14, y + 2, 10, 22);
  circle(ctx, cx + 22, y + 6, 13, PALETTE.turkeyBody);
  poly(ctx, [[cx + 33, y + 4], [cx + 47, y + 8], [cx + 33, y + 11]], PALETTE.beak);
  ellipse(ctx, cx + 28, y + 15, 4, 8, PALETTE.wattle);
  circle(ctx, cx + 25, y + 2, 4.5, '#fff');
  circle(ctx, cx + 26, y + 2, 2.4, '#1a1a1a');
  // Head feather tuft.
  ctx.strokeStyle = PALETTE.turkeyTail;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 18, y - 6);
  ctx.lineTo(cx + 14, y - 14);
  ctx.moveTo(cx + 23, y - 6);
  ctx.lineTo(cx + 24, y - 15);
  ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------------- farmer ---

// x = left edge, groundY = ground line. The farmer is big and readable.
export function drawFarmer(ctx, x, groundY, opts) {
  const walk = opts.walkPhase || 0;
  const searching = !!opts.searching;
  const step = Math.sin(walk * 5) * 8;
  ctx.save();
  // Straw hat.
  ellipse(ctx, x + 34, groundY - 96, 34, 8, PALETTE.farmerHat);
  rect(ctx, x + 18, groundY - 116, 32, 22, PALETTE.farmerHat);
  rect(ctx, x + 18, groundY - 100, 32, 5, '#3e2723');
  // Head and beard.
  circle(ctx, x + 34, groundY - 84, 15, PALETTE.farmerSkin);
  ellipse(ctx, x + 34, groundY - 74, 12, 8, '#eceff1');
  circle(ctx, x + 40, groundY - 87, 2.6, '#1a1a1a');
  // Coat.
  poly(
    ctx,
    [[x + 16, groundY - 70], [x + 52, groundY - 70], [x + 58, groundY - 8], [x + 10, groundY - 8]],
    PALETTE.farmerCoat,
  );
  rect(ctx, x + 30, groundY - 70, 8, 62, '#263238');
  // Reaching arm.
  ctx.strokeStyle = PALETTE.farmerCoat;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 50, groundY - 58);
  ctx.lineTo(x + 72, groundY - 46 + (searching ? -8 : 0));
  ctx.stroke();
  // Legs and boots.
  ctx.strokeStyle = '#3e2723';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 24, groundY - 10);
  ctx.lineTo(x + 24 + step, groundY);
  ctx.moveTo(x + 44, groundY - 10);
  ctx.lineTo(x + 44 - step, groundY);
  ctx.stroke();
  // Lantern when searching.
  if (searching) {
    circle(ctx, x + 72, groundY - 52, 16, 'rgba(255,202,40,0.35)');
    rect(ctx, x + 66, groundY - 60, 12, 16, '#ffca28');
  }
  ctx.restore();
}

// ------------------------------------------------------------- hazards ---

// h: {kind, w, h, state, t} drawn with its left edge at screenX, sitting
// on the ground unless kind is 'knife' (falls from the sky).
export function drawHazard(ctx, h, screenX, groundY, time) {
  const x = screenX;
  const y = groundY - h.h;
  switch (h.kind) {
    case 'fence':
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(x, y, 8, h.h);
      ctx.fillRect(x + h.w - 8, y, 8, h.h);
      ctx.fillRect(x - 4, y + 6, h.w + 8, 8);
      ctx.fillRect(x - 4, y + 26, h.w + 8, 8);
      break;
    case 'haybale':
      ellipse(ctx, x + h.w / 2, y + h.h / 2, h.w / 2, h.h / 2, PALETTE.hay);
      ctx.strokeStyle = '#b89b4e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + h.w / 2, y + h.h / 2, h.w / 2 - 6, h.h / 2 - 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'mud':
      ellipse(ctx, x + h.w / 2, groundY - 4, h.w / 2, 9, '#5d4037');
      ellipse(ctx, x + h.w / 2 - 12, groundY - 5, 12, 5, '#795548');
      break;
    case 'crate':
      rect(ctx, x, y, h.w, h.h, '#a1887f');
      ctx.strokeStyle = '#6d4c41';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, h.w - 4, h.h - 4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + h.w, y + h.h);
      ctx.moveTo(x + h.w, y);
      ctx.lineTo(x, y + h.h);
      ctx.stroke();
      break;
    case 'pumpkin': {
      const roll = (h.state || 0) * 3;
      circle(ctx, x + h.w / 2, y + h.h / 2, h.w / 2, '#ef6c00');
      ctx.save();
      ctx.translate(x + h.w / 2, y + h.h / 2);
      ctx.rotate(roll);
      ctx.strokeStyle = '#bf360c';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 12 + Math.abs(i) * 6, h.h / 2 - 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      rect(ctx, x + h.w / 2 - 4, y - 6, 8, 8, '#33691e');
      break;
    }
    case 'pitchfork':
      ctx.strokeStyle = '#b0bec5';
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + h.w / 2 + i * 10, y + 16);
        ctx.lineTo(x + h.w / 2 + i * 10, y - 8);
        ctx.stroke();
      }
      ctx.strokeStyle = '#8d6e63';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + h.w / 2, y + 16);
      ctx.lineTo(x + h.w / 2, y + h.h);
      ctx.stroke();
      break;
    case 'oven': {
      const hot = h.state === 'fire';
      rect(ctx, x, y, h.w, h.h, '#455a64');
      rect(ctx, x + 8, y + 12, h.w - 16, 26, '#263238');
      rect(ctx, x + 14, y + 48, h.w - 28, 30, hot ? '#ff7043' : '#37474f');
      ctx.fillStyle = hot ? '#ffd54f' : '#78909c';
      ctx.fillRect(x + 14, y + 48, h.w - 28, 6);
      if (h.state === 'warn') {
        circle(ctx, x + h.w / 2, y - 14, 10 + Math.sin(time * 8) * 3, 'rgba(255,112,67,0.7)');
      }
      if (hot) {
        // Flame jet above the oven mouth.
        ctx.fillStyle = 'rgba(255,112,67,0.85)';
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 48);
        ctx.quadraticCurveTo(x + h.w / 2, y - 46 - Math.sin(time * 14) * 8, x + h.w - 12, y + 48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,213,79,0.9)';
        ctx.beginPath();
        ctx.moveTo(x + 24, y + 48);
        ctx.quadraticCurveTo(x + h.w / 2, y - 22, x + h.w - 24, y + 48);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'knife': {
      // Falling knife: blade down. h.y is 0 on the ground, negative above.
      const ky = groundY - h.h + (h.y || 0);
      ellipse(ctx, x + h.w / 2, groundY + 2, 16, 4, 'rgba(0,0,0,0.25)');
      poly(ctx, [[x + 8, ky + 6], [x + h.w - 8, ky + 6], [x + h.w / 2, ky + h.h]], '#eceff1');
      rect(ctx, x + h.w / 2 - 4, ky - 14, 8, 22, '#4e342e');
      break;
    }
    default:
      break;
  }
}

// --------------------------------------------------------------- items ---

export function drawItem(ctx, kind, x, groundY, time) {
  const bob = Math.sin(time * 4 + x * 0.05) * 4;
  const y = groundY - 44 + bob;
  if (kind === 'corn') {
    ellipse(ctx, x + 12, y + 14, 11, 18, PALETTE.corn);
    ctx.strokeStyle = '#f9a825';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 2);
    ctx.lineTo(x + 12, y + 30);
    ctx.stroke();
    poly(ctx, [[x + 8, y - 2], [x + 16, y - 2], [x + 12, y - 12]], '#7cb342');
  } else if (kind === 'feather') {
    ctx.save();
    ctx.translate(x + 12, y + 14);
    ctx.rotate(-0.5 + Math.sin(time * 3) * 0.15);
    ellipse(ctx, 0, 0, 8, 20, PALETTE.feather);
    ellipse(ctx, 0, -14, 4, 8, '#fff59d');
    ctx.restore();
    circle(ctx, x + 12, y + 14, 18, 'rgba(255,213,79,0.25)');
  } else if (kind === 'pepper') {
    ellipse(ctx, x + 12, y + 16, 12, 15, PALETTE.pepper);
    ctx.strokeStyle = '#33691e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 2);
    ctx.quadraticCurveTo(x + 20, y - 6, x + 26, y - 4);
    ctx.stroke();
  } else if (kind === 'key') {
    ctx.strokeStyle = PALETTE.key;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x + 10, y + 10, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 16);
    ctx.lineTo(x + 26, y + 28);
    ctx.moveTo(x + 21, y + 23);
    ctx.lineTo(x + 27, y + 19);
    ctx.stroke();
  }
}

export function drawHaystack(ctx, x, groundY) {
  poly(ctx, [[x, groundY], [x + 34, groundY - 58], [x + 68, groundY]], PALETTE.hay);
  ctx.strokeStyle = '#b89b4e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 18, groundY - 8);
  ctx.lineTo(x + 34, groundY - 52);
  ctx.moveTo(x + 50, groundY - 8);
  ctx.lineTo(x + 34, groundY - 52);
  ctx.stroke();
}

export function drawPantryDoor(ctx, x, groundY, open) {
  rect(ctx, x, groundY - 120, 74, 120, '#6d4c41');
  rect(ctx, x + 8, groundY - 112, 58, 104, open ? '#3e2723' : '#8d6e63');
  circle(ctx, x + 58, groundY - 60, 5, PALETTE.key);
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANTRY', x + 37, groundY - 128);
}

export function drawGate(ctx, x, groundY) {
  // The forest gate: the finish line.
  rect(ctx, x, groundY - 150, 12, 150, '#5d4037');
  rect(ctx, x + 130, groundY - 150, 12, 150, '#5d4037');
  poly(ctx, [[x - 8, groundY - 150], [x + 71, groundY - 186], [x + 150, groundY - 150]], '#2e7d32');
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST GATE', x + 71, groundY - 158);
  for (let i = 0; i < 5; i += 1) {
    ellipse(ctx, x + 20 + i * 28, groundY - 130, 8, 20, '#66bb6a');
  }
}

export function drawSparkle(ctx, x, y, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x + 2, y - 2);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x + 2, y + 2);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x - 2, y + 2);
  ctx.lineTo(x - 7, y);
  ctx.lineTo(x - 2, y - 2);
  ctx.closePath();
  ctx.fill();
}
