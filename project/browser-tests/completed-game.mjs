// P5 G1 acceptance test (learner-owned: Mageshwaran).
// Completed-game message and disabled move controls, through the real page in Chromium.
//   W5_BROWSER_DIR=<folder with node_modules/playwright> node browser-tests/completed-game.mjs <baseUrl>
// Every check names one observable fact. Expected BEFORE the G1 change: the "disabled" and
// "message" checks FAIL; the gameplay and stored-state checks pass.
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const browserDir = process.env.W5_BROWSER_DIR;
if (!browserDir) {
  console.error('Set W5_BROWSER_DIR to the folder that contains node_modules/playwright.');
  process.exit(2);
}
const { chromium } = createRequire(join(resolve(browserDir), 'package.json'))('playwright');

const [base = 'http://127.0.0.1:5055'] = process.argv.slice(2);
let failures = 0;
function check(condition, message) {
  console.log(`  ${condition ? 'ok  ' : 'FAIL'} G1: ${message}`);
  if (!condition) failures += 1;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(base);
  await page.waitForSelector('.cell');

  const field = (name) => page.locator(`[data-field="${name}"]`).innerText();
  const idle = () => page.waitForSelector('#busy', { state: 'hidden' });
  const click = async (selector) => { await page.click(selector); await idle(); };
  const moveButtons = () => page.$$eval('[data-direction]', (bs) => bs.map((b) => b.disabled));
  // Count is checked too: "all of zero buttons are disabled" would be true by accident.
  const allDisabled = (states) => states.length === 4 && states.every((d) => d);
  const allEnabled = (states) => states.length === 4 && states.every((d) => !d);
  const completion = async () => {
    const box = page.locator('#completion');
    return (await box.count()) === 1 && (await box.isVisible()) ? await box.innerText() : '';
  };
  const stored = () => page.evaluate(async () => {
    const id = document.querySelector('#session-id').value;
    return (await (await fetch(`/api/sessions/${id}`)).json()).state;
  });

  // --- Win from the public start --------------------------------------------------------------
  await click('#new-game');
  check(allEnabled(await moveButtons()), 'new game: four direction buttons enabled');
  for (const d of ['east', 'east', 'south', 'south']) await click(`[data-direction="${d}"]`);
  check((await field('status')) === 'won' && (await field('score')) === '10' && (await field('position')) === '(2,2)',
    'East, East, South, South shows won, score 10, (2,2)');
  const won = await stored();
  check(won.status === 'won' && won.score === 10, 'independent GET agrees: won, score 10');
  check(allDisabled(await moveButtons()), 'after the win all four direction buttons are disabled');
  const wonText = await completion();
  check(wonText.includes('You won') && wonText.includes('New game'), `after the win a completion message is shown ("${wonText}")`);

  // Hint must not re-enable the move buttons (its handler calls setBusy(false) without render()).
  await click('#hint');
  check(allDisabled(await moveButtons()), 'after Hint on a completed game the direction buttons stay disabled');

  // A completed-session action sent anyway (bypassing the disabled buttons) cannot change stored state.
  const forced = await page.evaluate(async () => {
    const id = document.querySelector('#session-id').value;
    const r = await fetch(`/api/sessions/${id}/actions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'move', direction: 'north' }),
    });
    return { status: r.status, body: await r.json() };
  });
  check(forced.status === 409 && forced.body.code === 'GAME_COMPLETE' && !!forced.body.requestId,
    `forced action after the win: 409 GAME_COMPLETE with requestId (${forced.status} ${forced.body.code} ${forced.body.requestId})`);
  check(JSON.stringify(await stored()) === JSON.stringify(won), 'independent GET after the forced action is unchanged');

  // --- New game re-enables the controls -------------------------------------------------------
  await click('#new-game');
  check((await field('position')) === '(0,0)' && (await field('status')) === 'playing', 'New game shows (0,0), playing');
  check(allEnabled(await moveButtons()), 'after New game the direction buttons are enabled again');
  check((await completion()) === '', 'after New game the completion message is hidden');

  // --- Loss: six accepted moves without reaching the exit -------------------------------------
  for (const d of ['east', 'west', 'east', 'west', 'east', 'west']) await click(`[data-direction="${d}"]`);
  check((await field('status')) === 'lost' && (await field('movesRemaining')) === '0', 'East/West x3 shows lost with 0 moves');
  check(allDisabled(await moveButtons()), 'after the loss all four direction buttons are disabled');
  const lostText = await completion();
  check(lostText.includes('out of moves') && lostText.includes('New game'), `after the loss a completion message is shown ("${lostText}")`);

  // --- Reload the page and load the completed session -----------------------------------------
  const lostId = await page.inputValue('#session-id');
  await page.reload();
  await page.waitForSelector('.cell');
  await page.fill('#session-id', lostId);
  await click('#load-session');
  check((await field('status')) === 'lost', 'reload + Load session shows the stored lost game');
  check(allDisabled(await moveButtons()), 'reload + Load session of a completed game: direction buttons disabled');
  check((await completion()).includes('out of moves'), 'reload + Load session of a completed game: message shown');
} finally {
  await browser.close();
}
console.log(failures === 0 ? 'PASS G1 completed-game checks' : `FAIL G1 completed-game checks (${failures})`);
process.exit(failures === 0 ? 0 : 1);
