// Boot and the frame loop: read the input, step the world in fixed
// slices, turn world events into sound, and draw. In ?shot= mode it
// stages one deterministic frame and stops, for the screenshots.
import { DINNER_SECONDS, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '1', 10);
const shotName = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(Number.isFinite(seedParam) ? seedParam : 1);

const ui = {
  screen: 'title',
  hintIndex: 0,
  hintT: 0,
  best: loadBest(),
  muted: false,
};

function loadBest() {
  try {
    return Number(window.localStorage.getItem('tilly-best') || 0);
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('tilly-best', String(score));
  } catch {
    /* private mode: the best score just lives for the session */
  }
}

function startRun() {
  const seed = (Date.now() % 100000) | 0;
  world.reset(seed);
  ui.screen = 'play';
  ui.hintIndex = 0;
  ui.hintT = 0;
  audio.unlock();
}

function handleEvents() {
  const s = world.state;
  for (const event of s.events) {
    switch (event) {
      case 'jump':
        audio.gobble();
        break;
      case 'corn':
      case 'pepper':
      case 'key':
        audio.pickup();
        break;
      case 'feather':
        audio.feather();
        break;
      case 'hit':
        audio.thud();
        if (s.gap < 18) audio.alarm();
        break;
      case 'hide':
        audio.click();
        break;
      case 'bomb':
      case 'toss':
        audio.sneeze();
        break;
      case 'dash':
        audio.dash();
        break;
      case 'pantry':
        audio.fanfare();
        break;
      case 'zone':
        audio.gobble();
        break;
      case 'win':
        audio.fanfare();
        break;
      case 'caught':
      case 'dinner':
        audio.sad();
        break;
      default:
        break;
    }
  }
  s.events.length = 0;
}

function readControls() {
  return {
    left: input.down('ArrowLeft') || input.down('a'),
    right: input.down('ArrowRight') || input.down('d'),
    jump: input.justPressed('Space') || input.justPressed('ArrowUp') || input.justPressed('w'),
    down: input.down('ArrowDown') || input.down('s'),
    use: input.justPressed('e'),
  };
}

function handleClicks() {
  if (!input.mouse.clicked) return;
  const action = input.clickButtonAt(input.mouse.x, input.mouse.y);
  if (action === 'start') {
    audio.click();
    startRun();
    return;
  }
  if (action === 'resume') {
    audio.click();
    ui.screen = 'play';
    return;
  }
  if (action === 'restart') {
    audio.click();
    startRun();
    return;
  }
  // A click on the field during play is a jump, for mouse players.
  if (ui.screen === 'play') {
    world.state.vy = world.state.airborne ? world.state.vy : 820;
    if (!world.state.airborne) {
      world.state.airborne = true;
      world.state.events.push('jump');
    }
  }
}

let last = 0;
let accumulator = 0;
const STEP = 1 / 120;
let prevGap = 55;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  // Global keys.
  if (input.justPressed('m')) {
    ui.muted = audio.toggleMute();
  }
  if (input.justPressed('p') || input.justPressed('Escape')) {
    if (ui.screen === 'play') ui.screen = 'pause';
    else if (ui.screen === 'pause') ui.screen = 'play';
  }
  if (input.justPressed('r') && (ui.screen === 'end' || ui.screen === 'pause')) {
    startRun();
  }
  if ((input.justPressed('Enter') || input.justPressed('Space')) && ui.screen === 'title') {
    startRun();
  }

  if (ui.screen === 'play') {
    const controls = readControls();
    accumulator += dt;
    while (accumulator >= STEP) {
      world.step(STEP, controls);
      accumulator -= STEP;
      controls.jump = false;
      controls.use = false;
    }
    handleEvents();
    if (world.state.mode === 'ended') {
      ui.screen = 'end';
      if (world.state.score > ui.best) {
        ui.best = world.state.score;
        saveBest(ui.best);
      }
    }
    // The farmer closes in: warn when he gets close.
    if (prevGap >= 18 && world.state.gap < 18 && world.state.mode === 'play') audio.alarm();
    prevGap = world.state.gap;
    ui.hintT += dt;
    if (ui.hintT > 6) {
      ui.hintT = 0;
      ui.hintIndex += 1;
    }
  }

  handleClicks();
  drawFrame(ctx, world, ui, input);
  input.endFrame();
}

if (shotName) {
  const staged = stageShot(shotName, world, Number.isFinite(seedParam) ? seedParam : 1);
  ui.screen = staged.screen;
  ui.best = Math.max(ui.best, world.state.score);
  drawFrame(ctx, world, ui, input);
  document.title = `Tilly's Great Escape — shot ${shotName}`;
  window.__shotReady = true;
} else {
  world.state.time = 0;
  requestAnimationFrame(frame);
}

// Keep the dinner constant referenced: the HUD reads the world's timer.
export const _dinnerSeconds = DINNER_SECONDS;
export const _view = VIEW;
