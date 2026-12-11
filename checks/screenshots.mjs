// Captures real screenshots of the running game (Chromium) for the evidence folder.
//   python -I checks/browser-test.py --source project --workspace attempts/<new> --test checks/screenshots.mjs
// Output directory: SHOT_DIR (default evidence/screenshots). Nothing is mocked: it drives the real page.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const browserDir = process.env.W5_BROWSER_DIR;
if (!browserDir) { console.error('Set W5_BROWSER_DIR.'); process.exit(2); }
const { chromium } = createRequire(join(resolve(browserDir), 'package.json'))('playwright');

const [base = 'http://127.0.0.1:5055'] = process.argv.slice(2);
const outDir = resolve(process.env.SHOT_DIR || 'evidence/screenshots');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  const idle = () => page.waitForSelector('#busy', { state: 'hidden' });
  const click = async (selector) => { await page.click(selector); await idle(); };
  const move = (d) => click(`[data-direction="${d}"]`);
  const shot = async (name) => { await page.screenshot({ path: join(outDir, name), fullPage: true }); console.log(`  ok   screenshot ${name}`); };
  const fresh = async () => { await page.goto(base); await page.waitForSelector('.cell'); await click('#new-game'); };

  await fresh();
  await shot('01-new-game.png');

  await fresh();                 // South to (0,1), then East into the wall at (1,1): rejected
  await move('south');
  await move('east');
  await page.waitForSelector('#error:not([hidden])');
  await shot('02-wall-rejected.png');

  await fresh();
  await click('#hint');
  await page.waitForSelector('#hint-result:not([hidden])');
  await shot('03-hint.png');

  await fresh();                 // winning route: East, East, South, South
  for (const d of ['east', 'east', 'south', 'south']) await move(d);
  await page.waitForSelector('#completion:not([hidden])');
  await shot('04-won.png');
  console.log('PASS screenshots');
} catch (error) {
  console.error('FAIL screenshots:', error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
