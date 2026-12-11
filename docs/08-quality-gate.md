# Stage 8 — Integrated quality gate

Date: 2026-12-10 · Environment: LOCAL · Source revision **`72e1a868dd2cd51fdf36bef8b96990b26eaac209`** (clean tree, enforced by the script).
Tools: dotnet **10.0.405** (was 10.0.404 at Stage 0 — SDK updated on this machine in between), Python 3.13.14, Node v26.13.1, Playwright 1.61.0 / Chromium (`browser-runtime/`).

Command (from `final-project/`): `bash checks/quality-gate.sh attempts/s8-gate2` → **`PASS quality gate (12 suites)`, exit 0**. Full output: `evidence/stage8/quality-gate.log`.

## Results

| # | Suite | Layer | Result |
|---|---|---|---|
| 1 | `dotnet test Rules.Tests` | unit | 17/17 passed |
| 2 | `node checks/js-rules-parity.mjs` | unit (parity) | PASS (13 fixtures + re-entry) |
| 3 | `run.py test` (supplied + G2) | HTTP integration | PASS |
| 4–6 | `run.py rehearse` success / validation / timeout | HTTP + hint + restart | PASS ×3 (browser step SKIPPED inside `run.py`, covered by 7–12) |
| 7 | supplied `rehearse.mjs` via `checks/browser-test.py` | browser | PASS |
| 8 | G1 `completed-game.mjs` | browser | PASS |
| 9–12 | `hints.mjs` success / validation / timeout / unavailable (G3) | browser | PASS ×4 |

## Mandatory acceptance checks → suite

| Check | Covered by |
|---|---|
| Complete winning path from the public start | 2 (rules), 3 (G2), 7, 8 |
| Malformed / wall / completed-game rejections with requestId | 3 (supplied + G2), 8 (forced 409) |
| Rejected action leaves stored state unchanged | 3 (independent GETs); direct SQLite read in Stage 4 (`evidence/stage4/g2-sqlite-row.log`) |
| Failed save rolled back | 3 (`SAVE_FAILED` GET check); Stage 7 trace |
| Process restart keeps session | 4–6 (`ok restart: GET … equals the last confirmed state`); Stage 4 retained-DB restart |
| Hints: source, legality, no mutation, forged state ignored | 4–6, 9–12 |
| Hint unavailable → 503, game playable | 12 |
| Stale advice cleared (G3) | 9–11 |
| Completed-game UI (G1) | 8 |
| Health | every stack waits for `GET /health` = 200 before testing (`w5lib.wait_ready`) |

## Honest notes

- First gate attempt aborted itself (`evidence/stage8/aborted-first-attempt.log`): writing its own log into `evidence/` made the tree dirty and the clean-tree guard refused. Logs now go to `attempts/` first.
- Nothing was weakened, skipped or edited to pass; no assertion changed since it was written.
- Not covered locally: Grafana/Loki (no Podman), real container image, Kubernetes/Argo CD — Stage 9.

## Gate

All mandatory local acceptance checks pass. **Gate met — release may proceed.**
