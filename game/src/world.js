// The simulation: running, jumping, hiding, the chasing farmer, the
// spawner, pickups, pantry doors, combos and the four endings. It knows
// nothing about the canvas: render.js draws the state it returns.
import {
  DINNER_SECONDS,
  FARMER,
  GOAL_METRES,
  GROUND_Y,
  PLAYER,
  PX_PER_METRE,
  SCORE,
  VIEW,
  ZONES,
} from './config.js';
import { chance, makeRng, pick, range } from './random.js';

const STEP_DT = 1 / 120;

export function zoneAt(metres) {
  for (let i = ZONES.length - 1; i >= 0; i -= 1) {
    if (metres >= ZONES[i].from) return { zone: ZONES[i], index: i };
  }
  return { zone: ZONES[0], index: 0 };
}

function hazardSize(kind) {
  switch (kind) {
    case 'fence':
      return { w: 46, h: 46 };
    case 'haybale':
      return { w: 56, h: 44 };
    case 'mud':
      return { w: 90, h: 10 };
    case 'crate':
      return { w: 52, h: 52 };
    case 'pumpkin':
      return { w: 44, h: 40 };
    case 'pitchfork':
      return { w: 34, h: 58 };
    case 'oven':
      return { w: 74, h: 84 };
    case 'knife':
      return { w: 26, h: 54 };
    default:
      return { w: 40, h: 40 };
  }
}

export function createWorld(seed) {
  const world = {
    seed,
    state: null,
    reset(newSeed) {
      const rng = makeRng(newSeed === undefined ? seed : newSeed);
      world.state = {
        rng,
        time: 0,
        distancePx: 0,
        metres: 0,
        speed: 0,
        py: 0,
        vy: 0,
        airborne: false,
        hidden: false,
        invulnT: 0,
        dashT: 0,
        stunT: 0,
        gap: FARMER.gapStart,
        hits: 0,
        score: 0,
        bonus: 0,
        cornStreak: 0,
        dashReady: false,
        pepper: 0,
        pepperUsed: 0,
        feathers: 0,
        keys: 0,
        timer: DINNER_SECONDS,
        zoneIndex: 0,
        entities: [],
        nextSpawnX: 700,
        pantryDone: [false, false],
        gateX: GOAL_METRES * PX_PER_METRE,
        mode: 'play',
        ending: null,
        bannerT: 2.4,
        bannerText: ZONES[0].banner,
        events: [],
        particles: [],
        shake: 0,
        farmerSearch: 0,
        inMud: false,
        jumps: 0,
        hides: 0,
        bombs: 0,
        best: 0,
      };
      world.spawnAhead();
    },
    // Advance the spawner without collisions, timers or the farmer, so a
    // screenshot can stage a later stage from the same seeded rules.
    fastForward(targetMetres) {
      const s = world.state;
      const ghost = { left: false, right: false, jump: false, down: false, use: false };
      let guard = 0;
      while (s.metres < targetMetres && guard < 20000) {
        world.step(STEP_DT, ghost, { ghost: true });
        guard += 1;
      }
      s.py = 0;
      s.vy = 0;
      s.airborne = false;
      s.hidden = false;
      s.mode = 'play';
      s.ending = null;
      s.events.length = 0;
      s.particles.length = 0;
    },
    spawnAhead() {
      const s = world.state;
      const horizon = s.distancePx + VIEW.width + 500;
      while (s.nextSpawnX < horizon) {
        world.spawnPattern(s.nextSpawnX);
      }
    },
    spawnPattern(x) {
      const s = world.state;
      const metres = x / PX_PER_METRE;
      const { zone, index } = zoneAt(metres);
      const rng = s.rng;
      const gapBase = range(rng, 240, 380) / zone.density;
      const roll = rng();

      // Pantry doors sit just past each stage gate.
      if (!s.pantryDone[0] && metres > 505) {
        s.entities.push({ kind: 'pantry', x, w: 74, h: 120, gate: 0, taken: false });
        s.pantryDone[0] = true;
        s.nextSpawnX = x + 420;
        return;
      }
      if (!s.pantryDone[1] && metres > 1005) {
        s.entities.push({ kind: 'pantry', x, w: 74, h: 120, gate: 1, taken: false });
        s.pantryDone[1] = true;
        s.nextSpawnX = x + 420;
        return;
      }
      // The forest gate at the finish.
      if (metres > GOAL_METRES - 40 && !s.entities.some((e) => e.kind === 'gate')) {
        s.entities.push({ kind: 'gate', x: s.gateX, w: 142, h: 186, taken: false });
        s.nextSpawnX = x + gapBase;
        return;
      }

      // A haystack to hide in, now and then (rarer in the kitchen).
      if (roll < (index === 2 ? 0.1 : 0.18)) {
        s.entities.push({ kind: 'haystack', x, w: 68, h: 58, taken: false });
        s.nextSpawnX = x + gapBase * 0.8;
        return;
      }

      // Pickups: a corn line, sometimes a pepper, key or golden feather.
      if (roll < 0.52) {
        const n = 2 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i += 1) {
          s.entities.push({ kind: 'corn', x: x + i * 56, w: 24, h: 34, taken: false });
        }
        if (chance(rng, 0.3)) {
          s.entities.push({ kind: 'pepper', x: x + n * 56 + 30, w: 26, h: 30, taken: false });
        }
        if (chance(rng, 0.16)) {
          s.entities.push({ kind: 'key', x: x + n * 56 + 90, w: 26, h: 30, taken: false });
        }
        s.nextSpawnX = x + n * 56 + 240;
        return;
      }

      // Golden feathers are rare: five in the whole run.
      if (roll < 0.56 && s.feathers + s.entities.filter((e) => e.kind === 'feather').length < 5) {
        s.entities.push({ kind: 'feather', x, w: 26, h: 34, taken: false });
        s.nextSpawnX = x + gapBase;
        return;
      }

      // Hazards, one or two at a time.
      const kind = pick(rng, zone.hazards);
      const size = hazardSize(kind);
      const e = { kind, x, w: size.w, h: size.h, t: 0, state: 'idle', y: -80, vy: 0, taken: false, hitDone: false };
      if (kind === 'oven') e.t = range(rng, 0, 1.6);
      s.entities.push(e);
      if (chance(rng, 0.3) && index > 0) {
        const kind2 = pick(rng, zone.hazards);
        const size2 = hazardSize(kind2);
        const e2 = { kind: kind2, x: x + size.w + range(rng, 170, 280), w: size2.w, h: size2.h, t: 0, state: 'idle', y: -80, vy: 0, taken: false, hitDone: false };
        if (kind2 === 'oven') e2.t = range(rng, 0, 1.6);
        s.entities.push(e2);
      }
      s.nextSpawnX = x + gapBase + size.w;
    },

    step(dt, controls, opts) {
      const ghost = !!(opts && opts.ghost);
      const s = world.state;
      if (s.mode !== 'play' && !ghost) {
        world.updateParticles(dt);
        return;
      }
      s.time += dt;
      const { zone, index } = zoneAt(s.metres);
      if (index !== s.zoneIndex) {
        s.zoneIndex = index;
        s.bannerText = zone.banner;
        s.bannerT = 2.4;
        if (!ghost) s.events.push('zone');
      }
      if (s.bannerT > 0) s.bannerT -= dt;
      if (s.invulnT > 0) s.invulnT -= dt;
      if (s.dashT > 0) s.dashT -= dt;
      if (s.stunT > 0) s.stunT -= dt;
      if (s.shake > 0) s.shake -= dt * 3;

      // --- speed ------------------------------------------------------
      let target = PLAYER.cruise * zone.speed;
      if (controls.left) target = PLAYER.slow;
      if (controls.right) target = PLAYER.boost * zone.speed;
      if (s.dashT > 0) target = PLAYER.dash;
      if (s.inMud) target = Math.min(target, 140);
      if (s.hidden) target = 0;
      s.speed += (target - s.speed) * Math.min(1, dt * 6);

      // --- jumping / hiding -------------------------------------------
      if (!ghost) {
        if (controls.jump && !s.airborne && !s.hidden) {
          s.vy = PLAYER.jumpVelocity;
          s.airborne = true;
          s.jumps += 1;
          s.events.push('jump');
        }
        if (controls.down && !s.airborne && !s.hidden) {
          const stack = s.entities.find(
            (e) => e.kind === 'haystack' && Math.abs(e.x + e.w / 2 - s.distancePx) < 90,
          );
          if (stack) {
            s.hidden = true;
            s.farmerSearch = FARMER.searchSeconds;
            s.hides += 1;
            s.events.push('hide');
          }
        }
        if (s.hidden && (controls.jump || controls.left || controls.right)) {
          s.hidden = false;
          s.farmerSearch = 0;
        }
        if (controls.use) world.useItem();
      }
      if (s.airborne) {
        s.vy -= PLAYER.gravity * dt;
        s.py += s.vy * dt;
        if (s.py <= 0) {
          s.py = 0;
          s.vy = 0;
          s.airborne = false;
        }
      }

      // --- farmer ------------------------------------------------------
      if (!ghost && !s.hidden) {
        if (s.stunT <= 0) {
          if (s.speed < 200) s.gap += FARMER.driftSlow * dt;
          else if (s.speed > 260) s.gap += FARMER.driftBoost * dt;
          else s.gap += FARMER.driftCruise * dt;
          s.gap = Math.max(0, Math.min(FARMER.gapMax, s.gap));
        }
      }
      if (s.hidden && s.farmerSearch > 0) {
        s.farmerSearch -= dt;
        if (s.farmerSearch <= 0) {
          s.hidden = false;
          s.gap = Math.min(FARMER.gapMax, s.gap + FARMER.searchBonus);
          s.events.push('found');
        }
      }

      // --- advance ------------------------------------------------------
      s.distancePx += s.speed * dt;
      s.metres = s.distancePx / PX_PER_METRE;
      s.score = Math.floor(s.metres * SCORE.perMetre) + s.bonus;
      if (!ghost) {
        s.timer -= dt;
        if (s.timer <= 0) {
          s.timer = 0;
          world.endRun('dinner');
          return;
        }
      }

      world.spawnAhead();
      world.updateEntities(dt, ghost);
      if (!ghost) world.checkCollisions();

      // Cull what fell behind.
      s.entities = s.entities.filter((e) => e.x + e.w > s.distancePx - 240);

      if (!ghost && s.metres >= GOAL_METRES && s.mode === 'play') {
        world.endRun(s.feathers >= 5 ? 'legend' : 'escaped');
      }
      world.updateParticles(dt);
    },

    useItem() {
      const s = world.state;
      if (s.dashReady && s.pepper > 0) {
        // Sneeze bomb: pepper + charged dash together.
        s.pepper -= 1;
        s.pepperUsed += 1;
        s.dashReady = false;
        s.cornStreak = 0;
        s.bombs += 1;
        s.stunT = 3;
        s.gap = Math.min(FARMER.gapMax, s.gap + 14);
        for (const e of s.entities) {
          if ((e.kind === 'knife' || e.kind === 'pumpkin' || e.kind === 'oven') && e.x > s.distancePx && e.x < s.distancePx + VIEW.width) {
            e.taken = true;
          }
        }
        s.events.push('bomb');
        world.burst(s.distancePx + 60, GROUND_Y - 60, '#ffca28', 26);
        return;
      }
      if (s.dashReady) {
        s.dashReady = false;
        s.cornStreak = 0;
        s.dashT = 2;
        s.events.push('dash');
        return;
      }
      if (s.pepper > 0) {
        s.pepper -= 1;
        s.pepperUsed += 1;
        s.gap = Math.min(FARMER.gapMax, s.gap + 6);
        // Pepper toss clears the nearest hazard ahead.
        const ahead = s.entities
          .filter((e) => !e.taken && e.x > s.distancePx && ['fence', 'crate', 'pumpkin', 'knife'].includes(e.kind))
          .sort((a, b) => a.x - b.x)[0];
        if (ahead) ahead.taken = true;
        s.events.push('toss');
      }
    },

    updateEntities(dt, ghost) {
      const s = world.state;
      s.inMud = false;
      for (const e of s.entities) {
        if (e.taken) continue;
        // A knife holds its drop until Tilly is close: the warning must
        // mean something when she reaches it, not expire far ahead.
        if (e.kind === 'knife' && e.x - s.distancePx > 520) continue;
        e.t += dt;
        if (e.kind === 'pumpkin') {
          e.x -= 95 * dt; // rolls back toward the turkey
          e.state = (e.state || 0) + dt;
        }
        if (e.kind === 'knife') {
          if (e.state === 'stuck') {
            if (e.t > 3.0) e.taken = true;
          } else if (e.t < 0.65) {
            e.state = 'warn';
          } else if (e.y < 0) {
            e.state = 'fall';
            e.vy = (e.vy || 0) + 2600 * dt;
            e.y += e.vy * dt;
            if (e.y >= 0) {
              e.y = 0;
              e.state = 'stuck';
              e.t = 0;
            }
          }
        }
        if (e.kind === 'oven') {
          // Cycle: idle 1.6s, warning glow 0.7s, flame 0.9s.
          const cycle = e.t % 3.2;
          e.state = cycle < 1.6 ? 'idle' : cycle < 2.3 ? 'warn' : 'fire';
        }
        if (!ghost && e.kind === 'mud') {
          const px = s.distancePx;
          if (px + PLAYER.width > e.x + 8 && px < e.x + e.w - 8 && s.py < 6) s.inMud = true;
        }
      }
    },

    checkCollisions() {
      const s = world.state;
      const px = s.distancePx;
      const pLeft = px + 6;
      const pRight = px + PLAYER.width - 6;
      const pTop = s.py;
      const pBottom = s.py + PLAYER.height;
      for (const e of s.entities) {
        if (e.taken) continue;
        if (e.x > pRight + 40 || e.x + e.w < pLeft - 40) continue;
        const overlapX = pRight > e.x + 4 && pLeft < e.x + e.w - 4;
        if (!overlapX) continue;

        if (e.kind === 'corn' || e.kind === 'feather' || e.kind === 'pepper' || e.kind === 'key') {
          if (pBottom < 10 || pTop > 90) continue; // jumped clean over it
          e.taken = true;
          if (e.kind === 'corn') {
            s.bonus += SCORE.corn;
            s.cornStreak += 1;
            if (s.cornStreak >= 4) s.dashReady = true;
            s.events.push('corn');
            world.burst(e.x + 12, GROUND_Y - 50, '#fdd835', 8);
          } else if (e.kind === 'feather') {
            s.bonus += SCORE.feather;
            s.feathers += 1;
            s.events.push('feather');
            world.burst(e.x + 12, GROUND_Y - 50, '#ffd54f', 12);
          } else if (e.kind === 'pepper') {
            s.pepper = Math.min(3, s.pepper + 1);
            s.events.push('pepper');
          } else {
            s.keys = Math.min(2, s.keys + 1);
            s.events.push('key');
          }
          continue;
        }

        if (e.kind === 'pantry') {
          if (e.taken) continue;
          e.taken = true;
          if (s.keys > 0) {
            s.keys -= 1;
            s.bonus += SCORE.pantry;
            s.timer = Math.min(DINNER_SECONDS, s.timer + 8);
            s.gap = Math.min(FARMER.gapMax, s.gap + 10);
            s.events.push('pantry');
            world.burst(e.x + 37, GROUND_Y - 80, '#ffee58', 22);
          } else {
            s.events.push('locked');
          }
          continue;
        }

        if (e.kind === 'haystack' || e.kind === 'gate') continue;
        if (s.hidden || s.dashT > 0) continue;

        // Hazard hits: the turkey must be low enough to touch it.
        let hit = false;
        if (e.kind === 'knife') {
          // e.y is 0 when the blade rests on the ground, negative above it.
          const knifeTop = GROUND_Y - e.h + (e.y || 0);
          hit =
            (e.state === 'fall' || e.state === 'stuck') &&
            pBottom > knifeTop + 10 &&
            pTop + 20 < knifeTop + e.h;
        } else if (e.kind === 'oven') {
          hit = e.state === 'fire' && pTop < 90;
        } else if (e.kind === 'mud') {
          hit = false;
        } else {
          hit = pTop < e.h - 14;
        }
        if (hit && !e.hitDone && s.invulnT <= 0) {
          e.hitDone = true;
          s.hits += 1;
          s.gap -= FARMER.hitLoss;
          s.invulnT = 1.2;
          s.shake = 0.5;
          s.events.push('hit');
          world.burst(px + 30, GROUND_Y - 60, '#ffffff', 14);
          if (s.gap <= 0) {
            s.gap = 0;
            world.endRun('caught');
            return;
          }
        }
      }
    },

    burst(x, groundY, colour, n) {
      const s = world.state;
      for (let i = 0; i < n; i += 1) {
        s.particles.push({
          x: x + (Math.random() - 0.5) * 30,
          y: groundY + (Math.random() - 0.5) * 30,
          vx: (Math.random() - 0.5) * 220,
          vy: -Math.random() * 220,
          life: 0.5 + Math.random() * 0.4,
          colour,
        });
      }
    },

    updateParticles(dt) {
      const s = world.state;
      for (const p of s.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 500 * dt;
        p.life -= dt;
      }
      s.particles = s.particles.filter((p) => p.life > 0);
    },

    endRun(kind) {
      const s = world.state;
      if (s.mode !== 'play') return;
      s.mode = 'ended';
      s.ending = kind;
      if (kind === 'escaped' || kind === 'legend') {
        s.bonus += SCORE.escape;
        s.score = Math.floor(s.metres * SCORE.perMetre) + s.bonus;
        s.events.push('win');
      } else {
        s.score = Math.floor(s.metres * SCORE.perMetre) + s.bonus;
        s.events.push(kind === 'caught' ? 'caught' : 'dinner');
      }
      if (s.score > s.best) s.best = s.score;
    },
  };

  // Bonus score kept apart from distance so endRun can total it once.
  world.reset(seed);
  return world;
}
