// P5 Stage 6 hint checks through the real page (learner-owned: Mageshwaran).
//   W5_BROWSER_DIR=<folder with node_modules/playwright> node browser-tests/hints.mjs <baseUrl> <mode>
//   mode = success | validation | timeout | unavailable (unavailable: API started without a hint server)
// Runtime gates only (legality, source, no mutation, staleness, playable after failure).
// Usefulness is a separate human judgement and is NOT checked here.
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const browserDir = process.env.W5_BROWSER_DIR;
if (!browserDir) {
  console.error('Set W5_BROWSER_DIR to the folder that contains node_modules/playwright.');
  process.exit(2);
}
const { chromium } = createRequire(join(resolve(browserDir), 'package.json'))('playwright');

const [base = 'http://127.0.0.1:5055', mode = 'success'] = process.argv.slice(2);
const expectedSource = mode === 'success' ? 'model' : 'fallback';
let failures = 0;
function check(condition, message) {
  console.log(`  ${condition ? 'ok  ' : 'FAIL'} hint[${mode}]: ${message}`);
  if (!condition) failures += 1;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(base);
  await page.waitForSelector('.cell');

  const field = (name) => page.locator(`[data-field="${name}"]`).innerText();
  const shown = async () => JSON.stringify({ p: await field('position'), m: await field('movesRemaining'),
    s: await field('score'), c: await field('collected'), st: await field('status') });
  const idle = () => page.waitForSelector('#busy', { state: 'hidden' });
  const click = async (selector) => { await page.click(selector); await idle(); };
  const hintText = async () => ((await page.locator('#hint-result').isVisible()) ? await page.locator('#hint-result').innerText() : '');
  const errorText = async () => ((await page.locator('#error').isVisible()) ? await page.locator('#error').innerText() : '');
  const stored = () => page.evaluate(async () => {
    const id = document.querySelector('#session-id').value;
    return JSON.stringify((await (await fetch(`/api/sessions/${id}`)).json()).state);
  });

  await click('#new-game');
  await click('[data-direction="east"]');
  const before = { ui: await shown(), db: await stored() };
  check(before.ui.includes('(1,0)'), 'setup: East shows (1,0)');

  await click('#hint');
  const first = await hintText();
  if (mode === 'unavailable') {
    const err = await errorText();
    check(err.includes('HINT_UNAVAILABLE') && err.includes('request '), `stopped hint server shows HINT_UNAVAILABLE with a request ID ("${err}")`);
    check(first === '', 'no advice is displayed when the service is unavailable');
  } else {
    check(first.includes(`(${expectedSource})`), `hint source is ${expectedSource} ("${first}")`);
    check(/: east\b/.test(first), 'advice is the permitted move east from stored (1,0)');
  }
  check((await shown()) === before.ui, 'hint did not change the display (position, moves, score, collected, status)');
  check((await stored()) === before.db, 'independent GET after the hint is unchanged');

  // The game stays playable after the hint (success or failure).
  await click('[data-direction="east"]');
  check((await field('position')) === '(2,0)' && (await field('score')) === '10', 'game still playable: East moves to (2,0), score 10');
  // Staleness: the advice was for (1,0); after the move it no longer applies.
  check((await hintText()) === '', `after a move the previous advice is no longer displayed ("${await hintText()}")`);

  if (mode !== 'unavailable') {
    await click('#hint');
    const second = await hintText();
    check(/: south\b/.test(second) && second.includes(`(${expectedSource})`), `new hint is for the new stored state: south ("${second}")`);
    await click('#new-game');
    check((await hintText()) === '', `after New game the previous advice is no longer displayed ("${await hintText()}")`);
  }
} finally {
  await browser.close();
}
console.log(failures === 0 ? `PASS hint checks (${mode})` : `FAIL hint checks (${mode}) (${failures})`);
process.exit(failures === 0 ? 0 : 1);
