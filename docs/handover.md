# Handover: academy game (Week 5 release, P5)

Owner: learner (Mageshwaran). Environment: **LOCAL** only. Exclude credentials, kubeconfig and private environment records — none exist in this project.

## 1. Purpose and controls

A bounded playable slice of the reference treasure hunt with a handover another engineer can run. This repository is P5, the final integrated application; P1–P4 are maintained in separate GitHub repositories.

Deployment status: local testing completed; platform (Yalla) deployment and its verification pending (see §11).

Controls:
- the server is authoritative (the browser sends only actions; rules run in C# on the stored state);
- rejected actions never write;
- saves are transactional;
- migration is explicit;
- hints are advisory and validated, with a deterministic fallback;
- request IDs on every error;
- releases are identified by commit and image ID;
- recovery swaps the app build and never the database.

Scope changes (all owned by the learner):
- **G1:** completed-game message and disabled direction buttons (`wwwroot/app.js`, `index.html`, `styles.css`).
- **G2:** HTTP test for a public-start win, then an action after completion (`Tests/Program.cs`).
- **G3:** stale hint advice cleared when the state changes (`wwwroot/app.js`).

Release label set to `candidate`. No rule, route, schema or hint-server change.

## 2. Architecture

```
browser (wwwroot: index.html, app.js, client.js)
   | HTTP JSON: actions + session IDs only
   v
ASP.NET Core API (Api/) --Routes.Act--> GameRules adapter --> C# Rules.EvaluateMove (pure)
   |        |                                   
   |        +--> SqliteStore (transaction) --> SQLite GAME_DB (retained data/ or retained-data/)
   |
   +--Routes.Hint--> HintClient --HTTP--> hint server (Node, simulated model; stored state only)
   |
   +--action middleware--> structured log (api.log) + game.action span --> collector --> [Loki/Grafana: not available locally]
```

## 3. API examples (representative, from evidence)

```
POST /api/sessions {"boardId":"reference"}  -> 201
  {"sessionId":"8b24…","boardId":"reference","state":{"position":{"x":0,"y":0},"movesRemaining":6,"score":0,"collected":[],"status":"playing"},"id":"8b24…"}
POST /api/sessions/{id}/actions {"type":"move","direction":"east"} -> 200, state (1,0), movesRemaining 5
POST … {"type":"move","direction":"south"} from (1,0)  -> 409 {"code":"ILLEGAL_ACTION","message":"Move rejected; confirmed state is unchanged.","requestId":"req-…"}
POST … after a win -> 409 {"code":"GAME_COMPLETE",…}      POST … body "{" -> 400 {"code":"INVALID_REQUEST",…}
GET  /api/sessions/{id} -> 200 envelope (identical to the last confirmed one)
POST /api/sessions/{id}/hint {} -> 200 {"hint":{"action":{"type":"move","direction":"east"},"explanation":"Simulated model: east moves you closer to the treasure."},"source":"model","requestId":"req-…"}
   hint server stopped -> 503 {"code":"HINT_UNAVAILABLE","message":"The hint service is unavailable; game state is unchanged.","requestId":"req-…"}
```

## 4. Startup and tests (exact commands; run from `final-project/`, `W5_PACKAGE` set as in README)

| Purpose | Command | Last exit |
|---|---|---|
| Play | `python -I "$W5_PACKAGE/run.py" serve --source project --workspace attempts/play --hint-mode success` | — (runs until Ctrl+C) |
| All suites | `bash checks/quality-gate.sh attempts/<new>` | 0 (`0ae3176`, 12 suites) |
| Fresh-clone reproduction | see §12 | see §12 |

## 5. Simulated hint modes and limitations

| Mode | Behaviour | Expected source |
|---|---|---|
| `success` | the simulated model heads towards the treasure and then the exit; validated | `model` |
| `validation` | the model answers `up`, which fails validation | `fallback` (first legal move in N, E, S, W order) |
| `timeout` | the model answers after the 400 ms deadline | `fallback` |
| no hint server | — | API returns `503 HINT_UNAVAILABLE`; game still playable |

Limitations:
- No live model.
- Fallback advice is legal but not always the most useful.
- Usefulness is a human judgement; three of them are recorded in `docs/06-hints.md`.

## 6. Identities

| Item | Value |
|---|---|
| Starting source revision (supplied) | `15cb51b` |
| Final repo revision tested | `0ae317695194962a7124e280cc152dcb14e2945e` (gate PASS); later commits are docs/evidence only |
| Release source commit (candidate) | `04ee62084fc13c2a8b7483507e24e90a045b8caf` (= `project/` at `4c10118`) |
| Known-good image / ID | `local-archive/academy-w5-api:known-good-bcf215c535d4` / `sha256:11b8b5c463c7a727210b4be3fc7ee4b76c54ae3a43e44c71c3f617fdad44e6c3` |
| Candidate image / ID (**final**) | `local-archive/academy-w5-api:candidate-04ee62084fc1` / `sha256:30fc1ba1893c5b99f5d41c0c851f2d62966781d8b3430d02c5abdbbcc2e30469` |
| Configuration commit (final) | `aca9ba58d228700f7bbe474bf14554fb302186bf` |
| Runtime image ID (final sync) | `sha256:30fc1ba1…` (= pipeline image ID) |

The image kind is **local-archive**: a tar.gz of the publish output, not a container image, because Podman isn't available.

## 7. Retained directory and reset semantics

| Context | Database |
|---|---|
| `serve` | `attempts/<workspace>/data/game.db` |
| Release runtime | `attempts/release/retained-data/game.db` |
| Container/K8s (not exercised) | `/data` hostPath or Podman volume |

- **New game** creates a new session row; other sessions remain.
- **Never delete storage to reset.** Deleting `game.db` destroys every session.
- **Backup:** the DB is in WAL mode. Stop the API, then copy `game.db` together with `game.db-wal` and `game.db-shm`, or use the SQLite backup API:
  ```
  python -c "import sqlite3; s=sqlite3.connect('game.db'); d=sqlite3.connect('backup.db'); s.backup(d)"
  ```
- Restoring a backup **loses** sessions created after it.

## 8. Migration assumptions

- One migration, `20261010222958_InitialSessions` (table `Sessions(SessionId PK, BoardId, StateJson)`).
- It's applied **explicitly** with `Api.dll --migrate` (`MigrateAsync`, never `EnsureCreated`). Without the schema, `/health` returns 503.
- On an existing DB it reports `No pending migrations` and leaves the data untouched (verified at every restart and sync).
- In the release, the migration init image is pinned to the first selected (known-good) image.
- **An image restore does not roll back data.**

## 9. Release and restore commands

```bash
R=attempts/<new-release-workspace>
python -I "$W5_PACKAGE/release.py" init     --workspace $R
python -I "$W5_PACKAGE/release.py" pipeline --workspace $R            # known-good; note the image from result.json
python -I "$W5_PACKAGE/release.py" select   --workspace $R --image <known-good image>
python -I "$W5_PACKAGE/release.py" sync     --workspace $R
# copy project/ changes into $R/source, inspect `git -C $R/source diff`, commit, then:
python -I "$W5_PACKAGE/release.py" pipeline --workspace $R            # candidate
python -I "$W5_PACKAGE/release.py" select   --workspace $R --image <candidate image>
python -I "$W5_PACKAGE/release.py" sync     --workspace $R
# RESTORE known-good (storage kept):
python -I "$W5_PACKAGE/release.py" select   --workspace $R --image <known-good image>
python -I "$W5_PACKAGE/release.py" sync     --workspace $R
python -I "$W5_PACKAGE/release.py" check    --workspace $R            # prior session must be equal
python -I "$W5_PACKAGE/release.py" stop     --workspace $R            # processes only; storage kept
```

Before `sync`, confirm that `W5_GITOPS_REMOTE` is **unset** unless you intend to use the facilitator's classroom path. When it's set, `sync` runs `git push --force` to that remote. Results of our drill are in `docs/09-release-recovery.md`.

## 10. Request-ID diagnosis

1. Take the request ID from the browser error: `CODE: message (request req-…)`.
2. Search `api.log` with `grep` (Git Bash) or `Select-String` (PowerShell). The Warning line gives the reason, and the Information line gives the status, outcome and trace ID.
3. Find the span in `action-spans.jsonl` (when running `run.py telemetry`).
4. GET the session, or read the row read-only, to confirm the stored state.
5. Grafana: run `run.py telemetry` with Podman. **Not verified here.**

Worked example: `docs/07-observability.md` (`req-3cb94d5a4634`, and the learner's `req-ee0b6be6f4f2`).

## 11. Limitations and follow-up owners

| Limitation | Follow-up owner |
|---|---|
| No container image, Kubernetes Service or Argo CD sync (local reconcile only) | facilitator environment → learner reruns §9 in classroom mode |
| Grafana/Loki query not verified (no Podman) | facilitator → learner runs `run.py telemetry` without `--no-containers` |
| `release.py pipeline` runs HTTP tests only (not xUnit/browser); G2 is the only pipeline check for "moves after game over" | course maintainers (supplied CI gate not changed here) |
| Node v26 / .NET 10.0.405 instead of the course pins | learner, if a classroom check requires the pins |
| No independent peer review; no peer replay of this handover | learner — pending |
| Browser-test path fix landed after the candidate build (browser tests aren't in the published image) | learner, in the next release |

## 12. Fresh-clone reproduction checklist

See `docs/evidence-index.md` row 8 for the actual run.

1. `git clone <this repo> <new folder>` and `cd` into it.
2. Set `W5_PACKAGE` to an **absolute** path of the supplied package.
3. `(cd browser-runtime && npm ci && npx playwright install chromium)`
4. `bash checks/quality-gate.sh attempts/fresh` → expect `PASS quality gate (12 suites)`.
5. `python -I "$W5_PACKAGE/run.py" serve --source project --workspace attempts/play` → play East, East, South, South at http://127.0.0.1:5055/.
