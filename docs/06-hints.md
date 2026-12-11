# Stage 6 — Contextual hints

Date: 2026-12-10 · Environment: LOCAL · Simulated model only (no live provider, no credentials).

## How the hint path works (traced in source)

```
browser #hint click -> POST /api/sessions/{id}/hint  (body {} - no state sent; client.js:46)
Routes.Hint (Routes.cs:84): load STORED session; stateVersion = 6 - movesRemaining
  -> HintClient.AskAsync (HintClient.cs:14): POST HINT_URL/api/hint {board, state, stateVersion}, 5 s HttpClient timeout
       hint server (hint-server/server.mjs):
         permittedDirections = N,E,S,W filtered by the JS rules (verified equal to C# in Stage 3)
         simulated model (HINT_MODE) raced against DEADLINE_MS = 400 ms
         validate: direction in permitted, explanation 1-160 units
         ok -> source "model"; else -> fallback = first permitted in N,E,S,W, or hint null
  -> null (hint server down / non-2xx) -> 503 HINT_UNAVAILABLE
  -> 200 {hint, source, requestId}. NOTHING is saved: advice never applies an action.
browser: shows #hint-result; `confirmed` (game state) is NOT replaced (app.js hint handler)
```

Stale **responses**: while a hint request is in flight every button is disabled (`setBusy(true)`), so the player cannot move or restart before the answer arrives. Stale **display**: see finding H-S below.

## Runtime gates (automated)

Command per mode (new workspace each): `python -I checks/browser-test.py --source project --workspace attempts/s6-before-<mode> --test project/browser-tests/hints.mjs --hint-mode <mode>` (`--no-hint` for unavailable).

| Gate | success | validation | timeout | unavailable |
|---|---|---|---|---|
| Source | `model` ✔ | `fallback` (model said `up`) ✔ | `fallback` (timed out) ✔ | `HINT_UNAVAILABLE: … (request req-2d450375e7df)` ✔ |
| Advice is permitted from stored (1,0) / (2,0) | east / south ✔ | east / south ✔ | east / south ✔ | no advice ✔ |
| Display unchanged after hint | ✔ | ✔ | ✔ | ✔ |
| Independent GET unchanged after hint | ✔ | ✔ | ✔ | ✔ |
| Game playable after hint | ✔ | ✔ | ✔ | ✔ |
| **H-S: old advice hidden after a move** | **FAIL** | **FAIL** | **FAIL** | ✔ (none shown) |
| **H-S: old advice hidden after New game** | **FAIL** | **FAIL** | **FAIL** | n/a |
| Evidence | `evidence/stage6/before-success.log` | `before-validation.log` | `before-timeout.log` | `before-unavailable.log` |

Supplied HTTP-level checks (forged client state ignored, permitted, W3.07 envelope, no state change): success (Stage 4 `evidence/stage4/rehearse-success.json`), timeout (`evidence/baseline/rehearse-timeout.json`), validation (`evidence/stage6/rehearse-validation.json`) — all PASS.

Completed game (from `evidence/g1/manual-learner.md`): hint server logs `source fallback, direction null`; page shows `Hint (fallback): none - no permitted move`.

## Finding H-S — stale advice stays on screen

Observed (all three modes): after the advice "east" at (1,0) the player moves East to (2,0) — where East is the board edge — and the page still shows "Hint (model): east - … closer to the treasure". After New game, the previous "south" advice is still shown for the fresh game. Cause: `perform()` (app.js) replaces `confirmed` and calls `render()`, but nothing hides `#hint-result`.

This is a genuine gap against the guide's hint requirement ("stale browser responses are discarded"). **Adopted by the learner as G3** (2026-12-10).

## G3 — fix and evidence

Change (`app.js`, 11 lines added): `clearHint()` hides `#hint-result`; `perform()` calls it right after the server confirms a new state (move, New game, Load session). A rejected move throws before that line, so still-valid advice is kept.

| Run | Result | Evidence |
|---|---|---|
| Red (before) | success/validation/timeout: 2 FAIL each (advice still shown after a move and after New game); unavailable: PASS | `evidence/stage6/before-*.log` |
| Green (after) | all four modes `PASS hint checks` (9/9 success, validation, timeout; 7/7 unavailable), exit 0 | `evidence/stage6/after-*.log` |
| Regression | G1 `completed-game.mjs` PASS; supplied `rehearse.mjs` PASS; `run.py test` PASS | `evidence/stage6/regress-*.log` |

## Human usefulness judgements (separate from runtime gates)

Recorded by the learner, 2026-12-10, in their own words (independently executed). Server: `run.py serve --source project --workspace attempts/s6-usefulness --hint-mode success`. Cross-check `attempts/s6-usefulness/hint.log`: `req-0931a2851bee`/`req-05bdac296bbc` east v0, `req-7a184d593a16` east v1, `req-33fea6f9b490` south v2, all `source model`.

| # | Situation | Advice shown | Useful? (learner) | Why (learner) | Tutor note |
|---|---|---|---|---|---|
| 1 | (0,0), start | `Hint (model): east - Simulated model: east moves you closer to the treasure.` | Yes | "it shows a valid move" | That reason is legality (already an automatic gate). Usefulness reason: South is also legal but leads to the exit without the treasure (F11); East starts the shortest winning route. |
| 2 | (1,0), after one East | `Hint (model): east - … closer to the treasure.` | Yes | "it takes me much closer to the treasure" | Usefulness reason. |
| 3 | (2,0), treasure collected | `Hint (model): south - … closer to the exit.` | Yes | "it takes me much closer to the exit" | Usefulness reason. |

Limitation: judgements were made in `success` mode only; fallback advice (N,E,S,W order) can be legal but less useful, e.g. it would never prefer a closer route over North.

## Gate

Runtime gates pass in all four modes (automated), G3 red → green, three human usefulness judgements recorded separately. **Gate met.**
