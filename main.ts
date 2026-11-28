// Tilly's Great Escape: the hand-in program (Node 22, standard library
// only). It copies the playable game and its screenshots into the
// grader's output directory and writes the dossier the judge reads,
// using the kit's vendored library. Run it twice and it writes the
// same bytes both times: no timestamps, no randomness, no network.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
if (!existsSync(join(gameDir, 'index.html'))) {
  throw new Error('game/index.html is missing: the game cannot be handed in');
}

// The screenshots are the game's own renders: 3 or 4, each at most 256 KiB.
const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
}
for (const name of shots) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > 262144) throw new Error(`screenshot ${name} is ${bytes} bytes, over the 256 KiB cap`);
}

// A clean output directory, so a second run writes exactly the first
// run's bytes and nothing stale survives between runs. Empty the
// directory's contents without removing the directory itself: the
// grader mounts it as a volume, and removing a mount point fails.
if (existsSync(out)) {
  for (const name of readdirSync(out)) rmSync(join(out, name), { recursive: true, force: true });
} else {
  mkdirSync(out, { recursive: true });
}
cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`handed in ${shots.length} screenshots and the game to ${out}`);
