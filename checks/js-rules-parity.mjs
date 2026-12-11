// P5 Stage 3 verification (learner-owned).
// Runs the shared fixtures F01-F11 through the hint server's JavaScript rules
// (hint-server/treasure-rules.mjs) so we know the hint server and the C# rules agree.
//   node checks/js-rules-parity.mjs project
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const project = resolve(process.argv[2] ?? 'project');
const { evaluate, initialState } = await import(pathToFileURL(join(project, 'hint-server', 'treasure-rules.mjs')).href);
const read = (file) => JSON.parse(readFileSync(join(project, 'fixtures', file), 'utf8'));
const board = read('board-reference.json');
let failures = 0;

function check(ok, message) {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${message}`);
  if (!ok) failures += 1;
}

const files = readdirSync(join(project, 'fixtures')).filter((f) => /^F.*\.json$/.test(f)).sort();
check(files.length === 13, `13 fixture files present (found ${files.length})`);

for (const file of files) {
  const fx = read(file);
  const input = fx.state ?? initialState(board);
  const before = structuredClone(input);
  const actual = fx.action == null
    ? { accepted: null, reason: null, state: input }
    : evaluate(board, input, fx.action);
  check(isDeepStrictEqual(actual, fx.expected), `${fx.id}: ${fx.description}`);
  check(isDeepStrictEqual(input, before), `${fx.id}: input not mutated`);
}

// Same extra case as RuleVerificationTests.ReenteringCollectedTreasureDoesNotScoreAgain.
const revisit = evaluate(board, { position: { x: 1, y: 0 }, movesRemaining: 3, score: 10, collected: ['t1'], status: 'playing' },
  { type: 'move', direction: 'east' });
check(revisit.accepted && revisit.state.score === 10 && revisit.state.collected.length === 1 && revisit.state.movesRemaining === 2,
  're-entering collected treasure: score stays 10, t1 once, one move charged');

console.log(failures === 0 ? 'PASS JS rules parity' : `FAIL JS rules parity (${failures})`);
process.exit(failures === 0 ? 0 : 1);
