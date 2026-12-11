# Stage 4 — Session API and persistence

Date: 2026-12-09 · Environment: LOCAL · Production code changed: **none**. Test code changed: `project/Tests/Program.cs` (G2 owned block).

## 1. Request journey (one move), traced in the source

```
browser app.js  --POST /api/sessions/{id}/actions {"type":"move","direction":"east"}-->
Routes.Act (Api/Routes.cs:50)
  1. RequestParser.ReadObjectAsync + shape check  -> 400 INVALID_REQUEST   (Routes.cs:54-61)
  2. store.LoadAsync(id)  [SqliteStore.cs:11]     -> 404 NOT_FOUND         (Routes.cs:64-65)
  3. rules.Apply -> Rules.EvaluateMove (pure C#)  (Contracts.cs:49-61 maps WALL/EDGE -> ILLEGAL_ACTION)
  4. rejected -> 409 + ErrorBody{code,message,requestId}; NOTHING is saved   (Routes.cs:72)
  5. accepted -> store.SaveAsync in a transaction  (SqliteStore.cs:18-37)
       BEGIN; update row StateJson; SaveChanges; [training failure throws here -> no COMMIT -> 500 SAVE_FAILED]; COMMIT
  6. 200 + session envelope {sessionId, boardId, state, id}
```

- The browser sends **only the action**; the state comes from the stored row (authoritative).
- Storage row: table `Sessions(SessionId PK, BoardId, StateJson)` (`GameDb.cs`); whole `GameState` as camelCase JSON.
- Migration is **explicit**: `Api.dll --migrate` calls `MigrateAsync` (never `EnsureCreated`, `Plumbing.cs:116-132`). Without the schema, `/health` returns 503 (`Plumbing.cs:108`).

## 2. G2 — owned HTTP test (acceptance criterion from `02-scope-and-acceptance.md`)

Block `>>> P5 G2 owned` in `project/Tests/Program.cs`: fresh session; East/East/South/South each 200; final state deep-equals fixture **F06** expected state; GET equals it; North → 409 `GAME_COMPLETE` with requestId; GET still equals the winning envelope.

| # | Command | Expected | Actual | Evidence |
|---|---|---|---|---|
| A1 | `python -I PKG/run.py test --source project --workspace attempts/g2-http` | PASS (server already correct) | all supplied checks + 11 G2 checks ok; `PASS run.py test`, exit 0. G2 session `9ab3d027…` | `evidence/stage4/g2-http-tests.log` |
| A2 | Read row `9ab3d027…` directly from `attempts/g2-http/data/game.db` (Python `sqlite3`, read-only) | stored state = won after the rejected North | `{"position":{"x":2,"y":2},"movesRemaining":2,"score":10,"collected":["t1"],"status":"won"}`; `__EFMigrationsHistory` = `20261010222958_InitialSessions` | `evidence/stage4/g2-sqlite-row.log` |
| A3 | Red check (a): copy + `PKG/peer-change.py` (rejections 409→200) then `run.py test` | FAIL | FAIL — caught first by the **supplied** check `South into the wall returns 409`; G2 block not reached | `evidence/stage4/g2-red-peer-tests.log` |
| A4 | Red check (b): copy with `Rules.cs:23` completed-game guard removed, then `run.py test` | only G2 fails | every supplied HTTP check ok; **`Check failed: G2: action after completion returns 409`**; FAIL, nonzero exit | `evidence/stage4/g2-red-mutant-tests.log` |
| A5 | `dotnet test` on the (b) copy | fixtures notice | F09A, F09B fail (2 failed / 15 passed) | `evidence/stage4/g2-mutant-xunit.log` |

**Finding:** `release.py pipeline` runs only `run.py test` (HTTP) — `grep` for `dotnet test`/`Rules.Tests` in `release.py` finds nothing. So in the release pipeline, **G2 is the only check that catches "actions accepted after the game is over"** (A4). xUnit catches it only when run separately (A5). Recorded as a limitation; `release.py` (supplied CI gate) is not changed.

The draft scope said G2 "must FAIL against `peer-change.py`". A3 shows the run fails but the supplied wall check fails first, so A3 is **not** evidence for G2 specifically; A4 is.

## 3. Persistence across restart

| # | Command | Expected | Actual | Evidence |
|---|---|---|---|---|
| P1 | `python -I PKG/run.py rehearse --source project --workspace attempts/stage4-rehearse --hint-mode success` | restart keeps state | HTTP PASS (incl. G2); 6/6 hint checks ok (source `model`); `ok restart: GET 3bdd70e7… equals the last confirmed state`; `PASS rehearsal`, exit 0. Browser SKIP: `run.py` looks for Playwright in the *supplied* folder, ours is in `browser-runtime/` | `evidence/stage4/rehearse-success.json` |
| P2 (failed attempt, kept) | `cp game.db` to `attempts/stage4-retained`, then `serve --once` | 3 rows | **0 rows** in the copy. Cause: DB is in **WAL mode** (`pragma journal_mode` = `wal`); committed rows were still in `game.db-wal`, which a plain copy of `game.db` misses. Original still had 3 rows. | `evidence/stage4/retained-before.txt` (empty) |
| P3 | SQLite backup API copy to `attempts/stage4-retained2`, rows dumped, `python -I PKG/run.py serve --source project --workspace attempts/stage4-retained2 --hint-mode success --port 5075 --once`, rows dumped again | same rows; migration says nothing pending | `migrate: No pending migrations. Applied: 20261010222958_InitialSessions`; `Reusing retained database`; exit 0; `cmp` → **ROWS IDENTICAL (3 rows)** | `evidence/stage4/retained2-before.txt`, `retained2-after.txt` |

Atomic save at storage level: session `94549ad8…` (the supplied test's session that received the injected after-write failure on its second East) is stored at `(1,0)`, 5 moves — the failed write was not committed.

### Lessons for handover (Stage 10)

- **Backup:** never copy only `game.db` while the DB is in WAL mode. Stop the API and copy `game.db` *with* `game.db-wal`/`-shm`, or use the SQLite backup API (`sqlite3 … .backup`, Python `Connection.backup`).
- **New game ≠ deleting storage:** New game inserts a new row; existing rows remain. Deleting `data/game.db` destroys every session — never do it to "reset".

## Gate

API state agrees with persisted state (A1, A2); rejection leaves stored row unchanged (A2); restart retains session (P1, P3). **Gate met.**
