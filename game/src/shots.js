// Screenshot scenes behind ?shot=title|play|kitchen|end&seed=N. Each
// scene plays the real rules forward from a fresh world, steered by a
// simple autopilot, so every frame is what a short game really looks
// like — and the same seed always stages the same frame.
import { GROUND_Y, PLAYER } from './config.js';
import { zoneAt } from './world.js';

const SAMPLE = 1 / 30;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 90;

/** Steer one step: jump the hazard ahead, dodge the knife lane, wait out
 *  an oven flame, chase the nearest corn. `horizon` is how far ahead, in
 *  seconds of travel, the pilot can see: a short horizon is a hurried,
 *  nearly blind player. Returns live controls. */
function autopilot(world, horizon, jumpLatch) {
  const s = world.state;
  const px = s.distancePx;
  const lookAhead = Math.max(50, horizon * 450);
  const controls = { left: false, right: false, jump: false, down: false, use: false };
  let nearestHazard = null;
  let nearestCorn = null;
  for (const e of s.entities) {
    if (e.taken) continue;
    const dx = e.x - px;
    if (dx < -60 || dx > lookAhead) continue;
    if (['fence', 'haybale', 'crate', 'pumpkin', 'pitchfork', 'oven', 'knife'].includes(e.kind)) {
      if (!nearestHazard || e.x < nearestHazard.x) nearestHazard = e;
    }
    if (e.kind === 'corn' && (!nearestCorn || e.x < nearestCorn.x)) nearestCorn = e;
  }

  if (nearestHazard) {
    const dx = nearestHazard.x - px;
    if (nearestHazard.kind === 'knife') {
      // Wait out the drop, then jump the stuck blade.
      if ((nearestHazard.state === 'warn' || nearestHazard.state === 'fall') && dx > -20 && dx < 200) {
        controls.left = true;
      } else if (nearestHazard.state === 'stuck' && dx > 55 && dx < 130 && !s.airborne) {
        controls.jump = true;
      }
    } else if (nearestHazard.kind === 'oven') {
      // Never jump an oven: wait for the flame to die, then run through.
      if ((nearestHazard.state === 'warn' || nearestHazard.state === 'fire') && dx < 300) {
        controls.left = true;
      }
    } else if (nearestHazard.kind === 'pumpkin') {
      if (dx > 60 && dx < 160 && !s.airborne) controls.jump = true;
    } else if (dx > 55 && dx < 130 && !s.airborne) {
      controls.jump = true;
    }
  }
  if (nearestCorn && !controls.left) {
    const dx = nearestCorn.x - px;
    if (dx > 170) controls.right = true;
  }
  if (s.dashReady && s.gap < 34) controls.use = true;
  if (controls.jump && jumpLatch.held) controls.jump = false;
  jumpLatch.held = controls.jump || (jumpLatch.held && s.airborne);
  if (!s.airborne) jumpLatch.held = false;
  return controls;
}

function simulate(world, seconds, horizon) {
  const latch = { held: false };
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.mode !== 'play') break;
    world.step(SAMPLE, autopilot(world, horizon, latch));
  }
}

export function stageShot(name, world, seed) {
  world.reset(seed);
  if (name === 'title') {
    // A few idle seconds so the title scene breathes.
    const idle = { left: false, right: false, jump: false, down: false, use: false };
    for (let i = 0; i < 5 / SAMPLE; i += 1) world.step(SAMPLE, idle, { ghost: true });
    return { screen: 'title' };
  }
  if (name === 'kitchen') {
    world.fastForward(1150);
    simulate(world, 2, 0.7);
    if (world.state.mode !== 'play') {
      world.reset(seed);
      world.fastForward(1150);
    }
    return { screen: 'play' };
  }
  if (name === 'end') {
    // A hurried, nearly blind run: the pilot sees almost nothing ahead,
    // so the farmer catches Tilly well short of the gate.
    world.state.gap = 20;
    simulate(world, END_LIMIT_SECONDS, 0.12);
    if (world.state.mode !== 'play') return { screen: 'end' };
    // Fallback: drive the ending through the game's own ending path.
    world.state.gap = 4;
    const blind = { left: false, right: false, jump: false, down: false, use: false };
    for (let i = 0; i < 600 && world.state.mode === 'play'; i += 1) {
      world.step(SAMPLE, blind);
    }
    if (world.state.mode !== 'play') return { screen: 'end' };
    world.endRun('caught');
    return { screen: 'end' };
  }
  // Default: a lively mid-run frame in the farmyard.
  simulate(world, PLAY_SECONDS, 0.7);
  if (world.state.mode !== 'play') {
    world.reset(seed);
    world.fastForward(180);
  }
  const s = world.state;
  // Make sure the frame shows the chase: a close farmer reads instantly.
  if (s.gap > 34) s.gap = 30;
  return { screen: 'play' };
}

// Keep zoneAt referenced for readers: shots pick stages by distance.
export const _stageZones = zoneAt;
export const _shotGround = GROUND_Y;
export const _shotPlayer = PLAYER;
