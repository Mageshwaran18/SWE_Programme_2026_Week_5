# Stage 1 — Baseline (no feature edits)

Date: 2026-12-08 · Environment: LOCAL · Source: `project/` at commit `15cb51b` (unmodified supplied checkpoint).
`PKG` = `../Week_5/Week_5/Assests/integrated-release`. Commands run from `final-project/`.

| # | Command | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| B1 | `python -I PKG/run.py test --source project --workspace attempts/baseline-http` | `PASS run.py test`, exit 0 | 27/27 checks `ok`, `PASS HTTP integration tests`, `PASS run.py test`, exit 0, ~21 s. Migration line: `Applied migrations: 20261010222958_InitialSessions` | `evidence/baseline/http-tests.log`, `http-migrate.log` | DONE |
| B2 | `dotnet test project/Rules.Tests/Rules.Tests.csproj -c Release` | all fixture tests pass | 14/14 passed (F01–F11 incl. F09A/B, F10A/B, plus `All13FixturesArePresent`), exit 0 | `evidence/baseline/xunit.log` | DONE |
| B3 | `python -I PKG/run.py rehearse --source project --workspace attempts/baseline-rehearse-timeout --hint-mode timeout` | hint `ok` lines, restart retained, `PASS rehearsal` | HTTP PASS; 6/6 hint checks ok (source `fallback`, direction `east` from stored state, forged client state ignored, state unchanged); `SKIP browser` (Playwright missing); restart retained `ok`; `PASS rehearsal ... (browser checks SKIPPED)`, exit 0 | `evidence/baseline/rehearse-timeout.json`, `rehearse-timeout-tests.log` | DONE (browser NOT VERIFIED) |
| B4 | `python -I PKG/run.py serve --source project --workspace attempts/baseline-serve --hint-mode success --port 5055` | server ready on 5055 | `Created new database ...`, `Open http://127.0.0.1:5055/` | background task output | DONE (server running) |
| B5 | Public-start win path + action after completion via `curl` | 200 ×4, `won`; then 409 `GAME_COMPLETE` | **NOT RUN** — `curl` denied by permissions in this shell; covered by B6 instead | — | NOT RUN |
| B6 | **Manual browser play-through by learner** at http://127.0.0.1:5055/: New game, East, East, South, South, then one more move | won, (2,2), score 10, t1 collected; extra move rejected | Learner-pasted page text: session `6c00dba9528b42bf89da4072f37d36eb`, Position (2,2), Moves remaining 2, Score 10, Collected t1, Status won; extra move shows `GAME_COMPLETE: Move rejected; confirmed state is unchanged. (request req-137ad1e554a9)` | `evidence/baseline/browser-win-learner.md` | DONE (independently executed by learner) |
| B7 | Correlate browser request ID with .NET log | `req-137ad1e554a9` in `api.log` | `api.log` lines 6–9: four `completed 200 accepted`; line 10: `Game action req-137ad1e554a9 completed 409 rejected f7d7358c...` | `evidence/baseline/serve-api-actions.log` | DONE |

| B8 | (added after Playwright install, Stage 2 decision D1) `node browser-runtime/rehearse.mjs http://127.0.0.1:5055 success` — unmodified copy of the supplied checker, same unchanged server as B4 | `PASS browser checks` | 10/10 ok incl. rejected South with request ID, display + independent GET unchanged, hint `(model)` without movement, won score 10 at (2,2), Load session agrees; exit 0 | `evidence/baseline/browser-rehearse-success.log` | DONE |

Playwright setup: `browser-runtime/` holds copies of the supplied `package.json`/`package-lock.json` (Playwright 1.61.0) and `rehearse.mjs` (verified identical with `cmp`); `npm ci` exit 0; `npx playwright install chromium` exit 0 → `%LOCALAPPDATA%\ms-playwright\chromium-1228`. The supplied package folder was not modified.

## Observations

- `run.py test` builds `Rules.Tests` but does **not** execute it; xUnit must be run separately (B2).
- Supplied HTTP tests cover create, East, wall South, malformed JSON, unknown direction, after-write `SAVE_FAILED`. They do **not** cover the full public-start win path or an action after completion — those are candidate gaps for Stage 2.
- Node v26 (pin 22) caused no failure in the hint server.
- **User-visible gap observed (B6 + code):** after winning, the move buttons stay enabled and the only completion signal is the word `won`. `Api/wwwroot/app.js:46` disables buttons only while a request is busy. The server correctly rejects the extra move (409 `GAME_COMPLETE`), so the rule is right but the UI invites an action it will refuse.
- Not yet shown: an *independent* GET after the rejected post-win move (UI display only). To be covered by the Stage 2 acceptance test.

## Gate

Baseline passes on all supplied automated checks; browser win path completed by the learner. Browser automation verified afterwards (B8). **Gate met.**
