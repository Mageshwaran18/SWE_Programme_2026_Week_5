# P5 evidence summary tracker

Status values: Fully Evidenced / Partly Evidenced / Missed (Pending = the event has not happened yet).
Learner: learner-01 (Mageshwaran), solo. Final release: `local-archive/academy-w5-api:candidate-04ee62084fc1`, configuration revision `aca9ba5`, LOCAL RECONCILE (labelled; no container image, Argo CD sync or Kubernetes Service).

Statuses reflect the evidence currently in this repository. Confirm each against the marking scheme (section 4) before submitting.

| Criterion ID | Criterion name | Status | Primary evidence / notes |
|---|---|---|---|
| 1.1 | Bounded Scope & Plan | Fully Evidenced | `docs/project-plan.md` (three gaps G1–G3, owner, timebox, evidence path; starting revision `15cb51b`; known-good image `…known-good-bcf215c535d4`); `docs/02-scope-and-acceptance.md` |
| 1.2 | Test-First User Flow | Fully Evidenced | G1: `evidence/g1/before.log` (7 FAIL, exit 1) → `evidence/g1/after.log` (17/17, exit 0); commits `103988e` → `3e83970`. G3: `evidence/stage6/before-*.log` (2 FAIL each) → `after-*.log` (PASS) |
| 1.3 | Bounded Code & Test Review | Partly Evidenced | Self-review of `evidence/stage9/candidate.diff` only; **no peer or simulated-peer review record yet** (`peer-change.py` was used as a faulty copy for the G2 red run: `evidence/stage4/g2-red-peer-tests.log`) |
| 1.4 | Playable Browser Flow & Win/Completion State | Fully Evidenced | `evidence/g1/after.log`; learner play-throughs `evidence/baseline/browser-win-learner.md`, `evidence/g1/manual-learner.md`; `evidence/screenshots/04-won.png` |
| 1.5 | Action Rejections & Unchanged Storage | Fully Evidenced | G2: `evidence/stage4/g2-http-tests.log` (409 `GAME_COMPLETE` + requestId, GET unchanged), `evidence/stage4/g2-sqlite-row.log`, red copy `evidence/stage4/g2-red-mutant-tests.log`; `evidence/screenshots/02-wall-rejected.png` |
| 1.6 | Retained Restart & Storage Semantics | Fully Evidenced | `evidence/stage4/retained2-{before,after}.txt` (3 rows identical, `No pending migrations`), `evidence/stage4/rehearse-success.json`; `docs/04-api-persistence.md` §3 (WAL copy mistake recorded) |
| 1.7 | Hint Modes & Authoritative State | Fully Evidenced | `evidence/stage6/` (success, validation, timeout, unavailable; before/after G3), `evidence/stage8/rehearse-*.json`; `docs/06-hints.md`; `evidence/screenshots/03-hint.png` |
| 1.8 | Human Hint Judgements & Failure Correlation | Partly Evidenced | Three judgements in `docs/06-hints.md`; request-ID trace `evidence/stage7/trace-req-3cb94d5a4634.txt`, `evidence/stage7/browser-trace-learner.md`. **Grafana NOT VERIFIED** (no Podman here): the data-source step is the labelled local mock |
| 1.9 | Release & Known-Good Recovery | Partly Evidenced | `evidence/stage9/` (known-good and candidate pipelines PASS, four syncs, restore lost 0 rows, final = candidate `aca9ba5`); `docs/09-release-recovery.md`. LOCAL RECONCILE only |
| 1.10 | Handover & Peer Replay | Partly Evidenced | `docs/handover.md` (incl. §12 fresh-clone checklist); fresh-clone replay on the same machine `evidence/stage10/fresh-clone-quality-gate.log`. **Peer replay pending** |
| 1.11 | Individual Demonstration | Pending | Outline and demo script in `docs/presentation-notes.md`; no practice record yet |
| 1.12 | Evidence Index & Individual Reflection | Partly Evidenced | `docs/evidence-index.md` (8 rows, final release choice, revisit plan). **No individual reflection section yet** |
| 2.1 | Core Loop & Playability | Fully Evidenced | `docs/01-baseline.md`, `evidence/g1/after.log`, `evidence/screenshots/01–04`; README game rules (3×3, 6 moves, East/East/South/South wins) |
| 2.2 | Visual & Interaction Design | Partly Evidenced | G1 completion message and disabled move buttons (`evidence/g1/`, `evidence/screenshots/04-won.png`); the page layout is the supplied one (no redesign) |
| 2.3 | Audio & Soundtrack Craft | Missed | No audio feature was built |

## Still to do (cannot be produced from this repository alone)

- Peer replay of `README.md` / `docs/handover.md` by a real person, recorded where they got stuck.
- Review of a change (simulated with `package/peer-change.py`, or by a peer), with the reviewer's own prediction and note.
- Grafana step on a machine with Podman (`run.py telemetry` without `--no-containers`).
- Aloud demo rehearsal and its practice record.
- Individual reflection in the learner's own words.
