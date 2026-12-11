# P5 evidence index

Environment: **LOCAL** (learner laptop). Every row links to captured output in `evidence/` (committed) or a stage doc. Supplied/offline traces are labelled; the local mock is **not** Grafana evidence. Commands are run from `final-project/` with `PKG` = `W5_PACKAGE`.

Scope: P1–P4 are in separate GitHub repositories; this index covers P5 only. Local testing is complete; platform (Yalla) deployment and its verification are pending (rows 5 and 6).

Status values: VERIFIED (runtime evidence), PARTIAL, NOT VERIFIED.

**Redaction (2026-12-11, before publishing):** in 7 log files under `evidence/`, the Windows account name inside `C:\Users\…` paths was replaced with `<user>` (36 occurrences). That is the only change; every other line, including line numbers, is exactly as captured. Commits before the redaction still contain the original paths.

| # | Acceptance criterion | Exact command(s) | Exit | Sample response / key lines | Evidence path | Limitations | Status |
|---|---|---|---|---|---|---|---|
| 1 | Playable browser flow: East/East/South/South wins, score 10; UI and GET agree | `python -I checks/browser-test.py --source project --workspace attempts/s8-gate2-browser-g1 --test project/browser-tests/completed-game.mjs` (and the supplied `browser-runtime/rehearse.mjs`); learner's manual play | 0 | `ok G1: East, East, South, South shows won, score 10, (2,2)`; `ok G1: independent GET agrees: won, score 10`; learner: "green message is displayed", buttons greyed | `evidence/stage8/quality-gate.log`, `evidence/g1/after.log`, `evidence/g1/manual-learner.md`, `evidence/baseline/browser-win-learner.md` | Screenshots of the supplied page layout: `evidence/screenshots/` | VERIFIED |
| 2 | Malformed, wall and after-completion actions rejected; status/code/requestId; unchanged GET; own test | `python -I PKG/run.py test --source project --workspace attempts/g2-http` | 0 | malformed `400 INVALID_REQUEST`; wall `409 ILLEGAL_ACTION`; **G2** `409 GAME_COMPLETE` + requestId, GET equals winning envelope; SQLite row still `won` | `evidence/stage4/g2-http-tests.log`, `evidence/stage4/g2-sqlite-row.log`; red: `evidence/stage4/g2-red-mutant-tests.log` | G2 passes on correct code by design (regression test); red shown by a deliberately faulty copy | VERIFIED |
| 3 | Stop/restart with retained database; original ID; every field; explicit migration; New game vs deleting storage | `PKG/run.py rehearse … --hint-mode success`; SQLite backup copy + `PKG/run.py serve … --workspace attempts/stage4-retained2 --port 5075 --once` | 0 | `ok restart: GET 3bdd70e7… equals the last confirmed state`; `No pending migrations. Applied: 20261010222958_InitialSessions`; 3 rows identical before/after | `evidence/stage4/rehearse-success.json`, `evidence/stage4/retained2-{before,after}.txt`, `docs/04-api-persistence.md` §3 | The first copy attempt missed WAL rows (recorded honestly in P2) | VERIFIED |
| 4 | Hint success + validation + timeout fallback; authoritative state; no mutation; three human judgements | `PKG/run.py rehearse --hint-mode success\|validation\|timeout`; `python -I checks/browser-test.py … --test project/browser-tests/hints.mjs --hint-mode <mode>` / `--no-hint` | 0 (after G3) | `source is model (mode success)`; `source is fallback (mode validation)`; forged (2,1) ignored → `east`; `hint did not change stored state`; unavailable → `HINT_UNAVAILABLE … (request req-2d450375e7df)` | `evidence/stage6/`, `evidence/stage8/rehearse-*.json`; judgements in `docs/06-hints.md` | Simulated model only; judgements in success mode only | VERIFIED |
| 5 | Failed action requestId through .NET log and the Grafana data source; response and stored state | `PKG/run.py telemetry --source project --workspace attempts/s7-telemetry --no-containers --no-wait`; learner browser "Fail next save" | 0 | `req-3cb94d5a4634`: 500 `SAVE_FAILED` → `api.log:7` reason → `api.log:8` `completed 500 rejected 14f4585d…` → span `spanStatus Error` → row still (1,0); learner `req-ee0b6be6f4f2` → `api.log:6-7`, row (0,0) | `evidence/stage7/trace-req-3cb94d5a4634.txt`, `evidence/stage7/browser-trace-learner.md` | **Grafana NOT VERIFIED**: no Podman; the data-source step is the labelled local mock | PARTIAL |
| 6 | Review, source commit, pipeline/image identity, configuration revision, ready Service action; restore known-good | `PKG/release.py init/pipeline/select/sync/check/stop --workspace attempts/release` | 0 (every step) | known-good `sha256:11b8b5c4…`; candidate `sha256:30fc1ba1…`; four syncs `ready True`, prior session `8b240061…` equal each time; restore: **0 rows lost/changed**; config log `cab9211 → 436fa51 → 2a0deb2 → aca9ba5` | `evidence/stage9/`, `docs/09-release-recovery.md` | LOCAL RECONCILE, local-archive image (no container, Argo or Kubernetes Service). Review: diff self-inspected (`candidate.diff`); **no independent peer review**. Restore was rehearsed on a healthy candidate | PARTIAL |
| 7 | This index, limitations and revisit plan | — | — | — | this file, `docs/handover.md` §11 | — | VERIFIED |
| 8 | (extra) Another engineer can reproduce from the repository | `git clone`; set `W5_PACKAGE`; `npm ci` + `npx playwright install chromium`; `bash checks/quality-gate.sh attempts/fresh` | 0 | `PASS quality gate (12 suites)` on `f19693a` | `evidence/stage10/fresh-clone-quality-gate.log` | Same machine (warm .NET/NuGet/Chromium caches); not a peer replay | PARTIAL |

## Gap evidence

| Gap | Red (before) | Green (after) |
|---|---|---|
| G1 completed-game UI | `evidence/g1/before.log`: 7 FAIL / 10 ok | `evidence/g1/after.log`: 17/17; deployed candidate 17/17 (`evidence/stage9/g1-against-final-candidate.log`) |
| G2 owned HTTP test | `evidence/stage4/g2-red-mutant-tests.log` (guard removed in a copy: only G2 fails) | `evidence/stage4/g2-http-tests.log` |
| G3 stale hint | `evidence/stage6/before-{success,validation,timeout}.log`: 2 FAIL each | `evidence/stage6/after-*.log`: all PASS |

## Supporting verification (not acceptance rows)

| Item | Evidence |
|---|---|
| Baseline on unmodified code | `docs/01-baseline.md`, `evidence/baseline/` |
| C# rules 17/17; JS parity; mutation check | `evidence/stage3/` |
| Full quality gate on final code `0ae3176` | `evidence/stage9/final-quality-gate.log` |

## Final release choice after recovery

Image **`local-archive/academy-w5-api:candidate-04ee62084fc1`** (`sha256:30fc1ba1893c5b99f5d41c0c851f2d62966781d8b3430d02c5abdbbcc2e30469`), configuration revision **`aca9ba58d228700f7bbe474bf14554fb302186bf`**. Chosen by the learner. Runtime stopped afterwards; storage kept.

## Help received (honest)

| Item | Source |
|---|---|
| Game, API, rules, hint server, runner, release adapter | Supplied (Week 5 package; commit `15cb51b`) |
| G1–G3 code and tests, checks scripts, documents | Learner-owned; gaps chosen and agreed by the learner |
| Browser play-throughs (baseline, G1), three usefulness judgements, browser failure trace, release decisions | Independently executed / decided by the learner |
| Peer review / peer replay | **None yet** |

## Individual revisit plan

Learner to complete in their own words:
1. Explain `Routes.Act` and `SqliteStore.SaveAsync` without notes. Next practice: trace one request with `curl` + `api.log` + GET.
2. Rerun §9 of the handover in classroom mode when the facilitator environment exists (real image, Argo CD, Grafana).
3. Ask a peer to follow `README.md` on their machine and record where they get stuck.
