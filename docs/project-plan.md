# P5 project plan (filled)

Team: solo, `learner-01` (Mageshwaran). Help: see the evidence index's help table.
Starting source revision: `15cb51b` (supplied, unmodified). Known-good image (from a passing result.json): `local-archive/academy-w5-api:known-good-bcf215c535d4` (`sha256:11b8b5c4…`).
Alternative-game adapter available from the facilitator? [ ] yes [x] no. Using the reference integration; the learner's own P4 game is **not** claimed as integrated.

## Agreed gaps (three)

| # | Criterion (observable) | Owner | Timebox | Evidence path | Failing/incomplete observation BEFORE (command + output) |
|---|---|---|---|---|---|
| 1 | After a win/loss, the page shows a completion message and disables the four direction buttons; Hint and reload keep them disabled; New game re-enables them | learner-01 | 90 min | `evidence/g1/` | `python -I checks/browser-test.py --source project --workspace attempts/g1-before --test project/browser-tests/completed-game.mjs` → `FAIL G1 completed-game checks (7)`, exit 1 |
| 2 | Public-start E/E/S/S = F06 won state; a further action gets 409 `GAME_COMPLETE` + requestId; GET unchanged | learner-01 | 45 min | `evidence/stage4/` | No test existed. A copy with the completed-game guard removed → `Check failed: G2: action after completion returns 409` |
| 3 | After a hint, an accepted move / New game / Load session clears the old advice | learner-01 | 45 min | `evidence/stage6/` | `… --test project/browser-tests/hints.mjs --hint-mode success` → `FAIL hint checks (success) (2)` |

User-visible gap with an automated acceptance test: **G1** (also G3). Exact command and expected failure before implementation: see row 1 (`completed-game.mjs`, expected FAIL on the "disabled" and "message" checks).

## Individual contributions

| Learner | Owned code/test/review contribution | Supplied code it builds on | Help received |
|---|---|---|---|
| learner-01 | G1 `app.js` `updateControls`/`showCompletion` + `completed-game.mjs`; G2 block in `Tests/Program.cs`; G3 `clearHint` + `hints.mjs`; candidate diff self-review (`evidence/stage9/candidate.diff`) | `wwwroot/app.js`, `Tests/FixtureSupport.cs`, `run.py` Stack, supplied `rehearse.mjs` | No peer review |

## Milestone log

| Milestone | Actual | Output path | Renegotiated? |
|---|---|---|---|
| Scope from rehearsal | 2026-12-08 | `docs/02-scope-and-acceptance.md` | G3 chosen later (Stage 6) from an observed gap; the original G3 candidate was dropped because it already worked |
| Complete one user flow | 2026-12-09 | `docs/05-browser-g1.md` | no |
| Integrate and review | 2026-12-09 | `docs/04-api-persistence.md`, `docs/08-quality-gate.md` | review was a self-review only |
| Close remaining gaps | 2026-12-10 | `docs/06-hints.md` | no |
| Diagnose and rehearse recovery | 2026-12-10 | `docs/07-observability.md`, `docs/09-release-recovery.md` | Grafana not available |
| Release through prepared workflow | 2026-12-10 | `docs/09-release-recovery.md` | local reconcile only |
| Handover and peer replay | 2026-12-10 | `README.md`, `docs/handover.md` | fresh-clone replay on the same machine; peer replay pending |
| Demonstrate individually | pending | `docs/presentation-notes.md` | — |
| Repair blockers and reflect | pending | `docs/evidence-index.md` | — |
