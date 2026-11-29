// Canyon Crossing v2 entry (Node 22, standard library only): the game is
// this directory's game/ folder — plain static files a desktop browser loads
// offline (game/index.html, its ES modules and the vendored matter-js build,
// no network request) — and this program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. A local run (above) is where you read
  // this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same checks buildDossier makes, listed in full ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap
 * (`dossier cap:`) with the path over it and what was measured, or another
 * rule a file breaks (`dossier:`). `root` is the directory the kit hands
 * in, game or app. It reads only directory listings and each screenshot's
 * first 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, err: DossierError): string {
  const lines: string[] = [];
  const queue: { path: string; rel: string }[] = [{ path: dir, rel: root }];
  let files = 0;
  let bytes = 0;
  while (queue.length > 0) {
    const item = queue.shift()!;
    const names = readdirSync(item.path);
    for (const name of names) {
      const p = join(item.path, name);
      const rel = `${item.rel}/${name}`;
      const st = lstatSync(p);
      if (st.isDirectory()) {
        queue.push({ path: p, rel });
        files++;
      } else if (st.isFile()) {
        files++;
        bytes += st.size;
        if (rel === 'game/index.html' && st.size > INDEX_HTML_MAX_BYTES) {
          lines.push(`dossier cap: ${rel} is ${st.size} bytes, over ${INDEX_HTML_MAX_BYTES}`);
        }
        if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg')) {
          if (st.size > caps.screenshots.max_bytes) {
            lines.push(`dossier cap: ${rel} is ${st.size} bytes, over ${caps.screenshots.max_bytes}`);
          }
          const fd = openSync(p, 'r');
          const head = Buffer.alloc(8);
          readSync(fd, head, 0, 8, 0);
          closeSync(fd);
          const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
          const jpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
          if (!png && !jpg) lines.push(`dossier: ${rel} is not a PNG or JPEG`);
        }
      }
    }
  }
  if (files > 1000) lines.push(`dossier cap: ${files} entries, over 1000`);
  if (bytes > 64 * 1024 * 1024) lines.push(`dossier cap: ${bytes} bytes, over 67108864`);
  if (lines.length === 0) lines.push(`dossier: ${err.message}`);
  return lines.join('\n');
}
