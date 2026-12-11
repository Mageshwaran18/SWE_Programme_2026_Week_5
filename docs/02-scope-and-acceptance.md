# Stage 2 — Scope and acceptance tests

Status: **AGREED by learner 2026-12-08** (G1, G2; G3 open until Stage 6; D1 = Option A, install Playwright into `browser-runtime/`). Environment: LOCAL. Starting source revision: `15cb51b` (supplied, unmodified).
Owner of every gap: learner (Mageshwaran); implementation recorded in `docs/progress.md`. Solo project assumed (no team members named).

## 1. Requirement → existing implementation → existing test

| Requirement (P5 acceptance #) | Implementation (observed) | Existing automated test | Covered? |
|---|---|---|---|
| Public-start win E/E/S/S, score 10, UI = GET (#1) | `Rules.EvaluateMove` (`Rules/Rules.cs:21`), `Api/Routes.cs`, `wwwroot/app.js` | `browser/rehearse.mjs` wins via E,(S rejected),E,S,S — needs Playwright, SKIPPED here; F-fixtures in xUnit | Partly (no HTTP win test; browser test not runnable) |
| Malformed / wall rejected, requestId, unchanged GET (#2) | `Contracts.cs:52-57` maps WALL/EDGE → `ILLEGAL_ACTION` | `Tests/Program.cs:28-44` | Yes |
| **Action after completion rejected, unchanged GET (#2)** | `Rules.cs:23` → `GAME_COMPLETE` | **none** | **No** |
| **Completed game clearly shown; controls not inviting refused moves** | `app.js:40` shows status word only; `app.js:46` enables all buttons after every request | **none** | **No (observed in baseline B6)** |
| Restart keeps session (#3) | `SqliteStore.cs`, explicit `--migrate` | `run.py rehearse` restart check | Yes (HTTP) |
| Hint success/validation/timeout, no mutation (#4) | `HintClient.cs`, `hint-server/server.mjs` | `run.py rehearse` hint checks | Yes (timeout run in baseline; others in Stage 6) |
| requestId → .NET log → Grafana (#5) | `Program.cs` middleware, `Telemetry.cs`, collector | `run.py telemetry` | Log: yes (B7). Grafana: needs Podman — NOT VERIFIED |
| Release / restore known-good, keep DB (#6) | `release.py` | `release.py check` | Stage 9 (local reconcile only) |

## 2. Agreed gaps (max three)

### G1 — Completed-game message and disabled move controls (user-visible)

- **Current failure (baseline B6):** after winning, North/West/East/South stay enabled; clicking one sends a request that the server refuses (409 `GAME_COMPLETE`). The only completion signal is the word `won`.
- **Acceptance criterion (Given/When/Then):**
  - *Given* a new game from the public start, *when* the player clicks East, East, South, South, *then* the page shows Status `won`, Score `10`, Position `(2,2)`, a completion message containing `You won` and `New game`, and all four direction buttons are disabled.
  - *And* an independent `GET /api/sessions/{id}` shows `won`, score 10.
  - *When* the player clicks New game, *then* the direction buttons are enabled again and the message is hidden.
  - Same rule for `lost` (message contains `out of moves`).
- **Bounded change:** `wwwroot/app.js` (render: disable `[data-direction]` buttons and show message when status ≠ `playing`; `setBusy` must not re-enable them), `wwwroot/index.html` (one `<p id="completion">` element), optionally `styles.css`. No API/rule change.
- **Test:** `browser-tests/completed-game.mjs` (Playwright, per P5 README) — *or fallback, see Decision D1*.
- **Expected failure before:** `FAIL direction buttons disabled after win`, `FAIL completion message shown`.
- **Timebox:** 90 min. **Evidence:** `evidence/g1/before.log`, `evidence/g1/after.log`.
- **Outcome (Stage 5, see `05-browser-g1.md`):** DONE (automated). Red 7 fail / 10 ok → green 17/17; supplied checks still pass. Test also covers Hint not re-enabling buttons and reload + Load session. Human play-through pending.

### G2 — Owned HTTP test: public-start win, then action after completion leaves stored state unchanged

- **Current gap:** no automated test plays the full public-start win or sends an action to a completed session.
- **Acceptance criterion:** *Given* a new session, *when* East, East, South, South are posted, *then* each returns 200 and the final state is position (2,2), movesRemaining 2, score 10, collected [`t1`], status `won`; *when* a further move is posted, *then* 409, code `GAME_COMPLETE`, non-empty requestId, and an independent GET deep-equals the winning envelope.
- **Bounded change:** new owned block in `Tests/Program.cs` only. No production code change.
- **Expected result before:** **passes** (server behaviour already correct, see `Rules.cs:23`). This is labelled honestly as *regression coverage for acceptance #2*, not a behaviour fix. To show the test is meaningful, it will be run against the supplied simulated peer change (`peer-change.py`, which turns the rejected-action 409 into 200) and must FAIL there. Assertions are never weakened.
- **Outcome (Stage 4, see `04-api-persistence.md`):** DONE. Passes on real code. Against `peer-change.py` the run fails, but at the supplied wall check first, so that is not G2-specific evidence. G2-specific red evidence: a copy with the completed-game guard removed fails **only** at `G2: action after completion returns 409`.
- **Timebox:** 45 min. **Evidence:** `evidence/g2/tests.log`.

### G3 — Stale hint advice is cleared when the game state changes (adopted by learner 2026-12-10)

Original candidate (`HINT_UNAVAILABLE` message) was **not** adopted: Stage 6 observed it already works (`evidence/stage6/before-unavailable.log`). Stage 6 instead observed finding H-S.

- **Current failure (red, `evidence/stage6/before-{success,validation,timeout}.log`):** after a hint, moving or pressing New game leaves the old advice on screen (e.g. "east" shown at the right edge).
- **Acceptance criterion:** *Given* a displayed hint, *when* the server confirms a new state (accepted move, New game, Load session), *then* the previous advice is no longer displayed; *and* a new Hint shows advice for the new stored state. Hint still never changes game state.
- **Bounded change:** `wwwroot/app.js` only — hide `#hint-result` after a successful `perform()`. A rejected move does not change state, so the advice is kept in that case.
- **Test:** `project/browser-tests/hints.mjs`, all four modes.
- **Owner:** learner. **Timebox:** 45 min. **Evidence:** `evidence/stage6/before-*.log` → `evidence/stage6/after-*.log`.
- **Outcome (Stage 6):** DONE (automated). Red 2 FAIL per hint-showing mode → green in all four modes; G1, supplied browser and HTTP checks still pass.

## 3. Explicitly untouched supplied functionality

C# rules and fixtures, routes and status codes, SQLite store/migration, hint server and its modes, telemetry/collector, Containerfile, GitOps adapter, `run.py`/`release.py`. No fixture or existing assertion is changed.

## 4. Decision D1 — how to automate G1's browser test

Playwright/Chromium is not installed (`PKG/browser/node_modules` missing).

- **Option A:** install it into a git-ignored copy `final-project/browser-runtime/` (`npm ci` + `npx playwright install chromium`, ~150 MB download from npm/Playwright CDN). Real browser test, matches P5 README.
- **Option B:** no download. Extract the rule "which controls are enabled and what message to show for a status" into a small pure function in `wwwroot/completion.js`, unit-test it with Node's built-in `node --test`, and verify the real page manually (learner play-through + pasted text). Weaker: does not prove the page actually wires it up.
