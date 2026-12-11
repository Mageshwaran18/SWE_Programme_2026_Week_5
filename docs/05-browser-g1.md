# Stage 5 — Browser flow and G1 (completed-game message, disabled move controls)

Date: 2026-12-09 · Environment: LOCAL (Chromium via Playwright 1.61.0 in `browser-runtime/`).

## Browser flow (traced in `Api/wwwroot/app.js`)

| UI action | Handler | Request | Display rule |
|---|---|---|---|
| New game | `#new-game` click → `perform(createSession)` | `POST /api/sessions` | `confirmed` = server envelope, then `render()` |
| North/East/South/West | `[data-direction]` click → `perform(sendAction)` | `POST /api/sessions/{id}/actions` | only a successful reply replaces `confirmed`; an error keeps the previous state and shows `#error` with code + request ID |
| Load session | `#load-session` → `perform(loadSession)` | `GET /api/sessions/{id}` | same |
| Hint | `#hint` click | `POST /api/sessions/{id}/hint` | writes `#hint-result` only; `confirmed` is **not** replaced |

The UI renders server-confirmed state only; it never computes a move itself.

## G1 — test first

Test: `project/browser-tests/completed-game.mjs` (17 checks, each one observable fact). Runner: `checks/browser-test.py` (reuses the supplied `run.py` `Stack` unchanged: build, new DB, explicit `--migrate`, hint server, API; always stops them).

Command (identical before and after):

```
python -I checks/browser-test.py --source project --workspace attempts/<new> --test project/browser-tests/completed-game.mjs
```

| Run | Code state | Result | Evidence |
|---|---|---|---|
| Red (before) | commit `7b28030` page, test added in `103988e` | **7 FAIL / 10 ok**, exit 1. Fails are exactly the gap: buttons disabled after win, message after win, buttons stay disabled after Hint, buttons/message after loss, buttons/message after reload + Load session. Gameplay, GET agreement, forced 409 `GAME_COMPLETE` (`req-ceab844e6dc5`), New game re-enabled: ok | `evidence/g1/before.log` |
| Green (after) | G1 change | **17/17 ok**, `PASS G1 completed-game checks`, exit 0; forced action `409 GAME_COMPLETE req-bd1800c33e87`, GET unchanged | `evidence/g1/after.log` |
| Regression | G1 change | supplied `rehearse.mjs` 10/10 `PASS browser checks`; `run.py test` PASS (supplied + G2) | `evidence/g1/regress-supplied-browser.log`, `evidence/g1/regress-http.log` |

## The change (33 lines added, 2 removed; no API/rule change)

- `index.html`: `<p id="completion" class="completion" role="status" hidden>` (`role="status"` lets screen readers announce it).
- `app.js`:
  - module-level `busy` flag; `setBusy(value)` now sets it and calls `updateControls()` instead of enabling every button.
  - `updateControls()`: every button disabled while busy; `[data-direction]` buttons also disabled when the **server-confirmed** status is not `playing`.
  - `showCompletion(s)`: `won` → "You won with a score of N! Choose New game to play again."; `lost` → "Game over: you ran out of moves. Choose New game to play again."; hidden while `playing`.
  - `render()` calls both, so New game, a move, and Load session after a reload all update the controls.
- `styles.css`: two rules for the message (green won, amber lost).

Why `setBusy` had to change (not only `render`): the Hint handler calls `setBusy(false)` without `render()`; the old `setBusy` re-enabled every button. The test check "after Hint on a completed game the direction buttons stay disabled" covers this.

Defence in depth: the server still rejects late actions; the test sends one directly (bypassing the disabled buttons) and gets 409 with an unchanged GET.

## Manual human check

Done by learner — see `evidence/g1/manual-learner.md`.

## Gate

Automated: browser/API agree; game completes and restarts through the browser (17/17, 10/10). Human play-through done by learner (`evidence/g1/manual-learner.md`). **Gate met.**
