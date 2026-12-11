# Stage 9 — Versioned release and controlled recovery

Date: 2026-12-10 · Environment: **LOCAL only**. `W5_GITOPS_REMOTE`, `W5_ARGOCD_APP`, `W5_SERVICE_URL`, `W5_IMAGE_MODE`, `KUBECONFIG` all unset; no `podman`/`kubectl` on PATH. Therefore:

- **Image kind = `local-archive`**: a tar.gz of `dotnet publish` output identified by its sha256. It is **not** a container image.
- **Sync = `LOCAL RECONCILE (not Argo CD)`**: local `dotnet`/`node` processes, Recreate strategy. Nothing pushed; no classroom, Kubernetes or BP environment touched.

Workspace: `attempts/release` (git-ignored). Tool: supplied `PKG/release.py`, read in full before use.

## Identities

| Item | Known-good | Candidate (G1–G3) |
|---|---|---|
| Source commit (release workspace) | `bcf215c535d44a9f7c954b9d847b9fbf627fed30` (supplied checkpoint) | `04ee62084fc13c2a8b7483507e24e90a045b8caf` |
| Matching `final-project` commit | `15cb51b` (supplied, unmodified) | `4c10118` (= `project/` at that commit; verified `diff -rq` identical before commit) |
| Release label / `X-Lab-Release` | `known-good` | `candidate` (decision: label changed so every response identifies the release) |
| Image | `local-archive/academy-w5-api:known-good-bcf215c535d4` | `local-archive/academy-w5-api:candidate-04ee62084fc1` |
| Image ID | `sha256:11b8b5c463c7a727210b4be3fc7ee4b76c54ae3a43e44c71c3f617fdad44e6c3` | `sha256:30fc1ba1893c5b99f5d41c0c851f2d62966781d8b3430d02c5abdbbcc2e30469` |
| Pipeline | PASS (HTTP tests, publish, archive) | PASS (HTTP tests **incl. G2**, publish, archive) |
| Evidence | `evidence/stage9/pipeline-bcf215…-result.json` | `evidence/stage9/pipeline-04ee62…-result.json`, `candidate.diff` (reviewed diff) |

## Sequence (configuration repo = audit trail, `evidence/stage9/configuration-log.txt`)

| # | Config commit | Selected | Sync result | Runtime image ID = pipeline? | Retained session `8b240061…` | Migration step |
|---|---|---|---|---|---|---|
| 1 | `cab9211` | known-good | ready, health `known-good`, check-001 PASS (creates retained session at (1,0), 5 moves) | yes | created | `Applied migrations: …InitialSessions` |
| 2 | `436fa51` | candidate | ready, health `candidate`, check-002 PASS | yes | **equal** | `No pending migrations` |
| — | — | — | G1 browser test vs deployed candidate: 17/17 PASS (`g1-against-candidate-service.log`) | | | |
| 3 (restore) | `2a0deb2` | known-good | ready, health `known-good`, check-003 PASS; `release.py check` check-004 PASS | yes | **equal** | `No pending migrations` |
| — | — | — | G1 browser test vs restored known-good: 7 FAIL (expected: known-good has no G1) (`g1-against-restored-known-good.log`) | | | |
| 4 (final) | `aca9ba5` | candidate | ready, health `candidate`, check-005 PASS; G1 17/17 PASS (`g1-against-final-candidate.log`) | yes | **equal** | `No pending migrations` |

**Database through the restore** (`retained-data/game.db`, read-only snapshots): 4 rows before restore → 5 rows after (the extra one is check-003's new session); **rows lost or changed: 0** (`rows-before-restore.txt`, `rows-after-restore.txt`, `rows-lost-or-changed.txt` empty). Sessions created while the candidate was live survived the app restore.

**Recovery honesty:** the candidate did **not** fail; step 3 is a **rehearsed** rollback of a healthy candidate, exercising the documented restore procedure (select known-good → sync → check).

## Final release choice (decided by learner after recovery)

**`local-archive/academy-w5-api:candidate-04ee62084fc1`**, configuration revision **`aca9ba58d228700f7bbe474bf14554fb302186bf`**, source `04ee62084fc1…`. Runtime then stopped with `release.py stop` (learner decision); `retained-data/game.db` (+ `-wal`, `-shm`) kept; port 56021 confirmed closed.

## Image recovery vs database recovery

- **Image restore** (what we did): swap which *app build* runs. The migration init step is pinned to the known-good image and only reports "No pending migrations"; the database file is reused unchanged.
- **Database recovery** would mean restoring `game.db` from a backup — a separate, deliberate operation that would *lose* sessions created since the backup. Not performed and not needed.

## Notes / limitations

- Test-harness bug found here: `createRequire` needs an absolute `W5_BROWSER_DIR`; fixed in `project/browser-tests/*.mjs` (`resolve(browserDir)`) **after** the candidate commit. It does not affect the published API (browser tests are not in the publish output); the candidate source commit predates the fix.
- `release.py pipeline` runs only the HTTP suite; browser suites and xUnit are run by `checks/quality-gate.sh` (Stage 8).
- No real container image, no Argo CD, no Kubernetes Service — NOT VERIFIED (facilitator environment pending). Local evidence is labelled as such.

## Final-revision quality gate

`bash checks/quality-gate.sh attempts/s9-final-gate` on `0ae317695194962a7124e280cc152dcb14e2945e` (includes the label change and test-harness fix): **`PASS quality gate (12 suites)`**, exit 0 (`evidence/stage9/final-quality-gate.log`).

## Gate

Before / candidate / restored / final versions identified with image IDs and configuration revisions; retained session verified after every sync including recovery; database untouched. **Gate met (local reconcile).**
