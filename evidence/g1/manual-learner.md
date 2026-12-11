# G1 manual browser play-through (learner, 2026-12-10)

Executed by: learner (Mageshwaran), independently, in a local browser.
Server (learner's terminal): `python -I ../Week_5/Week_5/Assests/integrated-release/run.py serve --source project --workspace attempts/g1-manual --hint-mode success` (G1 code, commit `3e83970`). Startup output pasted by learner: `Applied migrations: 20261010222958_InitialSessions`, `api: http://127.0.0.1:5055`, `Created new database ...`.

| Step | Learner's observation (own words) | Status |
|---|---|---|
| New game, East, East, South, South → message | "after the win, the green message is displayed" | VERIFIED by learner |
| Direction buttons after win | "yes after the win those buttons are greyed out" | VERIFIED by learner |
| Hint after win | "It shows nothing" — buttons staying disabled after Hint not stated explicitly | PARTIAL (buttons-after-Hint covered by automated check 6 in `after.log`) |
| New game after win | "yes after clicking the new game the buttons started working again" | VERIFIED by learner |

Server-side records from the same run:

- `attempts/g1-manual/api.log` lines 6–10: 1 × `409 rejected` (`req-53e2509dec3d`), then 4 × `200 accepted`; no action request after the win.
- `attempts/g1-manual/data/game.db` (read-only): session `6775074549a54b4987ccb431c72af761` = `{"position":{"x":2,"y":2},"movesRemaining":2,"score":10,"collected":["t1"],"status":"won"}`; two further sessions at the start (New game).
- `attempts/g1-manual/hint.log`: 6 hint requests with `stateVersion 4`, `source fallback`, `direction null` (no permitted move on a completed game). Expected page text: `Hint (fallback): none - no permitted move`. Learner described this as "shows nothing".

No screenshot taken.
