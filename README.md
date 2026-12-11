# Academy Treasure Hunt — P5 integrated release

Browser game → ASP.NET Core API (server-authoritative C# rules) → SQLite, plus a simulated-model hint service, request-ID logging and a local GitOps release/recovery workflow. Built from the supplied Week 5 integrated checkpoint with three bounded changes (G1–G3).

Environment of all evidence here: **LOCAL** (Windows 11, Git Bash/PowerShell). No classroom cluster, no BP environment, no live AI model, no credentials.

## Programme context

- **P1–P4** were completed and maintained in separate GitHub repositories.
- **P5** (this repository) is the final integrated application.

## Deployment status

- **Local testing: completed.** All 12 local suites pass (`checks/quality-gate.sh`; see `docs/08-quality-gate.md`, `evidence/stage9/final-quality-gate.log`), and the local release/restore was rehearsed (`docs/09-release-recovery.md`).
- **Platform (Yalla) deployment and its verification: pending.** No container image, Kubernetes Service, Argo CD sync or Grafana query has been verified yet (`docs/handover.md` §11).

## Ownership and review

The P5 project represents my learning, implementation work, and responsibility for the final application. I actively participated in identifying requirements, reviewing implementation changes, testing functionality, evaluating results, troubleshooting issues, and making release decisions. The integration in `project/` at commit `15cb51b` is the supplied Week 5 package.

The per-item record for the G1–G3 code, tests, `checks/` scripts and documents is in `docs/progress.md` (help record) and `docs/evidence-index.md` (help received). No peer review has taken place yet.

## Layout

| Path | What |
|---|---|
| `project/` | The game source (supplied checkpoint + G1–G3). Commit `15cb51b` = supplied, unmodified |
| `project/Rules/` | C# rules (`Rules.EvaluateMove`, pure) · `project/Rules.Tests/` xUnit (fixtures + `RuleVerificationTests.cs`) |
| `project/Api/` | API: `Routes.cs`, `SqliteStore.cs`, `Migrations/`, `HintClient.cs`, `Telemetry.cs`, `wwwroot/` (page) |
| `project/Tests/Program.cs` | HTTP integration runner (supplied + **G2** block) |
| `project/browser-tests/` | `completed-game.mjs` (**G1**), `hints.mjs` (hint modes + **G3**) |
| `project/hint-server/` | Node hint server (simulated modes `success`/`validation`/`timeout`) |
| `checks/` | `quality-gate.sh` (all suites), `browser-test.py` (stack + browser test), `js-rules-parity.mjs` |
| `browser-runtime/` | Playwright 1.61.0 `package.json`/lock + copy of supplied `rehearse.mjs` |
| `package/` | Copy of the supplied Week 5 package (`run.py`, `release.py`, `prepare.py`, `peer-change.py`, GitOps/Grafana config), unmodified; build output omitted |
| `docs/` | Stage records `00`–`09`, `handover.md`, `evidence-index.md`, `project-plan.md`, `presentation-notes.md`, `progress.md`, `evidence-summary-tracker.md` |
| `evidence/` | Captured command output per stage |
| `attempts/` | Run workspaces (logs + databases) — **git-ignored**, never committed |

The supplied Week 5 package (`W5_PACKAGE`) is copied unmodified into `package/`, so a fresh clone can run everything. The original download folder is `Week_5/Week_5/Assests/integrated-release` (spelled `Assests`); point `W5_PACKAGE` there instead if you prefer.

## Prerequisites

| Tool | Used | Course pin |
|---|---|---|
| .NET SDK 10 | 10.0.404 → 10.0.405 | 10.0.401 (`global.json`: 10.0.100, rollForward latestFeature) |
| Python 3 | 3.13.14 (call it `python`; `python3` may be the Microsoft Store stub on Windows) | 3 |
| Node.js | v26.13.1 | 22.23.2 |
| Git | 2.56.1 | — |
| Playwright + Chromium | 1.61.0, for browser tests | facilitator |
| Podman 5 / Kubernetes / Argo CD | **not available here** — optional | facilitator |

## Setup (once)

```bash
cd final-project
export W5_PACKAGE="$(pwd)/package"   # the copy in this repo; or point at your own download
(cd browser-runtime && npm ci && npx playwright install chromium)              # ~150 MB download
```

## Run the game

```bash
python -I "$W5_PACKAGE/run.py" serve --source project --workspace attempts/play --hint-mode success
# open http://127.0.0.1:5055/   (busy port? add --port 5075)   stop: Ctrl+C
```

**Windows PowerShell:** commands above are Git Bash. In PowerShell an unset `$W5_PACKAGE` is empty (error: `can't open file 'D:\\run.py'`), so set and use `$env:W5_PACKAGE` (once per window):

```powershell
$env:W5_PACKAGE = (Resolve-Path .\package).Path   # the copy in this repo; or point at your own download
python -I "$env:W5_PACKAGE\run.py" serve --source project --workspace attempts/play --hint-mode success
```

The same applies to every `$W5_PACKAGE` command below; `checks/quality-gate.sh` needs Git Bash.

`serve` builds, applies the migration **explicitly** (`Api.dll --migrate`), starts the hint server and API. Repeating the **same** command reuses `attempts/play/data/game.db`, so sessions survive restarts. Hint modes: `success` (validated simulated model), `validation` (model answer invalid → fallback), `timeout` (model too slow → fallback).

## Game rules (reference board)

3×3, start (0,0), wall (1,1), treasure `t1` at (2,0) worth 10 (scores once), exit (2,2), 6 moves. An accepted move costs 1 move; a rejected move (wall, edge, bad input, game over) changes nothing. Reaching the exit with all treasure wins, checked before the zero-moves loss. Winning path: East, East, South, South → score 10, 2 moves left.

## API

| Request | Response |
|---|---|
| `POST /api/sessions` `{"boardId":"reference"}` | 201 session envelope `{sessionId, boardId, state, id}` |
| `GET /api/sessions/{id}` | 200 envelope · 404 `NOT_FOUND` |
| `POST /api/sessions/{id}/actions` `{"type":"move","direction":"east"}` | 200 envelope · 400 `INVALID_REQUEST` · 409 `ILLEGAL_ACTION` (wall/edge) · 409 `GAME_COMPLETE` · 404 · 500 `SAVE_FAILED` |
| `POST /api/sessions/{id}/hint` `{}` | 200 `{hint: {action:{type:"move",direction}, explanation} \| null, source: "model"\|"fallback", requestId}` · 503 `HINT_UNAVAILABLE` |
| `GET /health` (`/healthz`) | `Healthy`; 503 if the schema is missing |

Every error body is `{code, message, requestId}`. The browser sends only actions/session IDs; state always comes from the stored session.

```bash
curl -si -H 'Content-Type: application/json' -d '{"boardId":"reference"}' http://127.0.0.1:5055/api/sessions
```

## Tests

| What | Command (from `final-project/`) |
|---|---|
| **Everything** (12 suites, refuses uncommitted changes) | `bash checks/quality-gate.sh attempts/<new-name>` |
| C# rules | `dotnet test project/Rules.Tests/Rules.Tests.csproj -c Release` |
| C#/JS rules parity | `node checks/js-rules-parity.mjs project` |
| HTTP suite (incl. G2) | `python -I "$W5_PACKAGE/run.py" test --source project --workspace attempts/<new>` |
| Rehearsal (HTTP + hint + restart) | `python -I "$W5_PACKAGE/run.py" rehearse --source project --workspace attempts/<new> --hint-mode success\|validation\|timeout` |
| G1 browser test | `python -I checks/browser-test.py --source project --workspace attempts/<new> --test project/browser-tests/completed-game.mjs` |
| Hint browser test (G3) | same with `--test project/browser-tests/hints.mjs --hint-mode <mode>` or `--no-hint` |
| Browser test vs a running server | `W5_BROWSER_DIR=browser-runtime node project/browser-tests/completed-game.mjs http://127.0.0.1:5055` |

Every `test`/`rehearse`/`telemetry`/browser run needs a **new** workspace path (earlier evidence is never overwritten). Last result: `PASS quality gate (12 suites)` on `0ae3176`.

## Diagnose a failure by request ID

The page shows e.g. `SAVE_FAILED: … (request req-ee0b6be6f4f2)`. Then:

```bash
grep req-ee0b6be6f4f2 attempts/<workspace>/api.log                     # Git Bash
Select-String req-ee0b6be6f4f2 attempts\<workspace>\api.log            # PowerShell
```

The Warning line gives the reason; the `Game action … completed <status> <outcome> <traceId>` line gives the outcome. `python -I "$W5_PACKAGE/run.py" telemetry --source project --workspace attempts/<new> --no-containers --no-wait` adds the span (`action-spans.jsonl`); without Podman its data-source query is a **labelled local mock**, not Grafana.

## Release and recovery

See `docs/handover.md` (commands, identities, storage, restore). Final release: `local-archive/academy-w5-api:candidate-04ee62084fc1`, configuration revision `aca9ba5`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Refusing to overwrite` / `already exists` | use a new `--workspace` path |
| `Address already in use` on 5055 | stop the other serve (Ctrl+C) or add `--port` |
| `SKIP browser: Playwright is not installed` from `run.py rehearse` | expected: `run.py` looks in the package's `browser/`; use `checks/browser-test.py` (uses `browser-runtime/`) |
| `grep` not recognised | you are in PowerShell: use `Select-String` |
| Fresh session after restart | you used a different workspace (database) path |
| Copied DB has missing rows | SQLite WAL mode: stop the API and copy `game.db` **with** `-wal`/`-shm`, or use the SQLite backup API |
| `quality gate: uncommitted changes` | commit (or stash) first; write logs into `attempts/` |
| `python3` exits 49 on Windows | use `python` |
