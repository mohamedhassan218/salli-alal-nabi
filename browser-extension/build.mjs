/**
 * Salli Ala El-Nabi
 *
 * This little piece of software was born from a simple hope:
 * that amidst the noise, responsibilities, and endless distractions
 * of our daily lives, we never become too busy to remember the
 * Messenger of Allah, Muhammad ﷺ.
 *
 * It is easy to lose ourselves in the pursuit of our daily affairs,
 * to let hours pass without remembering what truly matters.
 * Perhaps a gentle voice, at an unexpected moment, can bring our
 * hearts back to something far more valuable than whatever occupies
 * our minds at that moment.
 *
 * This application exists for that one purpose:
 * to remind us to send prayers upon the Prophet ﷺ.
 *
 * No accounts, no complicated features, no distractions.
 * Just a simple reminder, a voice, and an opportunity to send
 * a prayer upon the one who taught us so much.
 *
 * May every reminder be a reason for someone to send a prayer,
 * every prayer be a source of reward, and this humble effort
 * be accepted by Allah and placed among the good deeds of everyone
 * who contributes to it or benefits from it.
 *
 * اللهم صل وسلم وبارك على نبينا محمد.
 *
 */
// Bundles the extension into dist/ (load it via chrome://extensions → "Load unpacked").
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: {
    background: join(root, 'src/background.ts'),
    popup: join(root, 'src/popup/main.ts'),
    offscreen: join(root, 'src/offscreen/offscreen.ts'),
  },
  outdir: dist,
  bundle: true,
  format: 'esm',
  target: 'chrome116',
  minify: true,
  legalComments: 'none',
});

cpSync(join(root, 'static'), dist, { recursive: true });
// The three default voices have a single source of truth in the mobile app's assets.
cpSync(join(root, '../mobile-app/assets/voices'), join(dist, 'voices'), { recursive: true });

console.log('Built extension into', dist);
