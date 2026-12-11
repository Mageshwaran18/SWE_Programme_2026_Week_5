# Stage 7 — Observability and failure diagnosis

Date: 2026-12-10 · Environment: LOCAL. **No Podman → no Loki/Grafana.** The data-source step used the collector's labelled **local mock**; it is not Grafana evidence.

## Where each record comes from (source)

| Record | Produced by | Contents |
|---|---|---|
| Error response | `Routes.Error` (`Routes.cs:99`) / error middleware | `{code, message, requestId}` — requestId = ASP.NET `TraceIdentifier` |
| Browser display | `app.js` `showError` | `CODE: message (request req-…)` in `#error` |
| .NET structured log | `Program.cs:55` (one JSON line per action: RequestId, Status, Outcome, TraceId) + error middleware warning (reason) | `api.log` |
| Application event (span) | `Program.cs:41-54` `game.action` Activity → `Telemetry.cs` `CollectorExporter` → `collector.py` | `action-spans.jsonl`; pushed to Loki only when `--loki` is given |
| Grafana | provisioned "Academy Loki" data source + "Hint request evidence" dashboard | needs Podman — **NOT VERIFIED** |

Differences: the **log** is the server's own narrative (including the reason); the **span** is a timed, tagged application event for dashboards; the **browser trace** is what the user saw. The request ID joins them.

## Run

`python -I PKG/run.py telemetry --source project --workspace attempts/s7-telemetry --no-containers --no-wait` → one accepted East (200), one East with `X-Training-Failure: after-write` (500 `SAVE_FAILED`). Exit 0, `PASS request-filtered data-source check` (mode: local mock). Evidence: `evidence/stage7/telemetry-run.log`.

## Independent trace of `req-3cb94d5a4634` (`evidence/stage7/trace-req-3cb94d5a4634.txt`)

| Step | Record | Key content |
|---|---|---|
| 1 | HTTP response | `500 SAVE_FAILED`, requestId `req-3cb94d5a4634` |
| 2 | `api.log:7` Warning `Academy.Api.Errors` | `Save failed for req-3cb94d5a4634: Training failure injected after the write and before commit.` |
| 3 | `api.log:8` Information | `Game action req-3cb94d5a4634 completed 500 rejected 14f4585dd95a19b3745fa3564cc54c2f` |
| 4 | `action-spans.jsonl:2` | `game.action`, `spanStatus Error`, `spanDurationMs 12.3`, same requestId + traceId |
| 5 | `grafana-query.json` | mode `local-mock (NOT Grafana/Loki evidence)`; same record |
| 6 | SQLite row (read-only) | `{"position":{"x":1,"y":0},"movesRemaining":5,…,"status":"playing"}` — the failed second East was **not committed** (transaction, `SqliteStore.cs:33-36`) |

**Diagnosis:** the rule accepted the move and SQL wrote the row, but the injected failure fired before `COMMIT`; the transaction rolled back, so the stored state is the last confirmed one (F02). The user sees `SAVE_FAILED` with the ID; support finds the reason in `api.log` by that ID.

## Not verified

- Grafana / Loki query and dashboard — needs Podman (facilitator). Command when available: same `run.py telemetry` without `--no-containers`.

## Browser-visible failure (learner)

Done 2026-12-10 (`evidence/stage7/browser-trace-learner.md`): screen `SAVE_FAILED … (request req-ee0b6be6f4f2)` → `api.log:6` reason + `api.log:7` `completed 500 rejected 8151637b…` → stored row unchanged at (0,0), 6 moves.

## Gate

One genuine failure traced end-to-end from the browser to the .NET log and stored state; span traced in the telemetry run. Grafana NOT VERIFIED (environment). **Gate met as far as the environment allows.**
