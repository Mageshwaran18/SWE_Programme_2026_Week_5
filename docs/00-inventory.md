# Stage 0 — Inventory and source protection

Date: 2026-12-08 · Environment: **LOCAL** (learner laptop, Windows 11, Git Bash). No classroom or BP environment used.

## 1. Where things are

`ROOT` = `d:\Projects\SWE_Project`. `PKG` = `ROOT/Week_5/Week_5/Assests/integrated-release` (the "W5_PACKAGE"; folder name is spelled `Assests` in the supplied download).

| Path | Purpose | Supplied / learner-owned | Exists? | Relevant command |
|---|---|---|---|---|
| `ROOT/FINAL_GAME_AGENT_GUIDE.md` | Operating guide for this project | Supplied | yes | — |
| `ROOT/Project_Slides/P1..P5-*.pdf` | Project briefs P1–P5 | Supplied | yes | — |
| `ROOT/Week_5/Week_5/04. Projects/p5/README.md` | P5 brief (primary scope) | Supplied | yes | — |
| `.../p5/P5-Learner-Manual.docx` | P5 learner manual (version 21 Oct 2026) | Supplied | yes | read; text extracted with Python `zipfile` |
| `.../p5/starter/{project-plan,evidence-index,handover}.md` | P5 templates | Supplied templates, learner fills | yes | — |
| `ROOT/Week_5/Week_5/03. Labs/w5-01..w5-10` | Week 5 labs; `w5-10/starter` = rehearsal checklist, gaps, handover outline templates | Supplied | yes | — |
| `PKG/README.md` | Package manifest, route contract | Supplied | yes | — |
| `PKG/prepare.py` | Copies a source checkpoint; `10` = complete integrated checkpoint; refuses to overwrite | Supplied | yes | `python PKG/prepare.py 10 DEST` |
| `PKG/run.py` | `test` / `rehearse` / `serve` / `telemetry` runner (build → migrate → hint server → API → checks) | Supplied | yes | `python PKG/run.py test --source SRC --workspace NEW` |
| `PKG/release.py` | Classroom GitOps adapter: `init/pipeline/select/sync/check/stop` | Supplied | yes | see docstring; not run yet |
| `PKG/w5lib.py` | Shared helpers (process control, HTTP, build) | Supplied | yes | — |
| `PKG/peer-change.py` | Simulated peer change (label → candidate, 409 → 200) | Supplied | yes | not run yet |
| `PKG/source/` | Complete integrated source (API, Rules, tests, hint server, Containerfile) | Supplied | yes | — |
| `PKG/browser/` | Playwright Chromium checker `rehearse.mjs` | Supplied | yes, **but `node_modules` missing** | facilitator: `npm ci && npx playwright install chromium` |
| `PKG/collector/collector.py` | JSON span → Loki bridge / local mock | Supplied | yes | used by `run.py telemetry` |
| `PKG/grafana/`, `PKG/gitops/` | Grafana provisioning; K8s/Argo CD config template | Supplied | yes | used by `telemetry` / `release.py` |
| `ROOT/Week_5/Week_5/Assests/session-api/` | Earlier session-API checkpoint (W5.01–05) | Supplied, reference only | yes | not used |
| `ROOT/Week_4/Week_4/` | P4 C# engine material | Supplied | **folder is EMPTY** (zip `OneDrive_5_11-30-2026.zip` has 217 files, not extracted) | reference only; extract to a new folder if needed |
| `ROOT/Week_1..3/` | P1–P3 material | Supplied, reference only | yes | not used |
| `ROOT/final-project/` | **Our working copy (Git repo)** | Learner-owned repo | yes | — |
| `final-project/project/` | Copy made by `prepare.py 10` | Supplied code (commit `15cb51b`) — changes after that commit are ours | yes | — |
| `final-project/docs/`, `final-project/evidence/` | Our documents and captured evidence | Learner-owned | yes | — |
| `final-project/attempts/` | `run.py` workspaces (logs + SQLite DBs); git-ignored | Generated | created when needed | — |

### Project source map (`final-project/project/`)

| File | Role |
|---|---|
| `Rules/Rules.cs`, `Rules/Models.cs` | C# treasure-hunt rules (server authoritative) |
| `Rules.Tests/FixtureParityTests.cs` | xUnit fixture parity over `fixtures/F01–F11` |
| `Api/Program.cs` | Startup, release label, `--migrate`, action telemetry middleware |
| `Api/Routes.cs` | `/api/sessions`, `/actions`, `/hint`, `/health` |
| `Api/SqliteStore.cs`, `GameDb.cs`, `Migrations/` | SQLite persistence via EF Core, explicit migration `InitialSessions` |
| `Api/HintClient.cs` | Forwards stored state to hint server |
| `Api/Telemetry.cs` | Action spans → collector |
| `Api/wwwroot/` | Browser page (`index.html`, `app.js`, `client.js`) |
| `Tests/Program.cs` | HTTP integration runner (accepted flow, rejected flow, atomic save) |
| `hint-server/server.mjs` | Node hint server, simulated modes `success/validation/timeout`, fallback N,E,S,W |
| `Containerfile` | API image recipe |

## 2. Tools found (actual output, 2026-12-08)

| Tool | Version | Course pin | Note |
|---|---|---|---|
| Git | 2.56.1.windows.1 | — | user.name configured |
| .NET SDK | 10.0.404 | 10.0.401 | `global.json` = 10.0.100 + `latestFeature` → compatible |
| Python | 3.13.14 (`python`; `python3` also works) | Python 3 | — |
| Node.js | v26.13.1 | 22.23.2 | **newer than pin — possible risk, verify in Stage 1** |
| npm | 11.20.0 | — | — |
| Podman / Docker | **not installed** | Podman 5 | `telemetry` will use labelled local mock; `release.py` will use `local-archive` images + local processes |
| kubectl / Argo CD | not installed; no classroom variables | facilitator | `release.py sync` will do labelled LOCAL RECONCILE |
| Playwright + Chromium | **not installed** | facilitator | `rehearse` will print `SKIP browser` |

Port 5055 (default `serve` port): no listener seen.

## 3. Protection of the original

- Original package and all `Week_*` folders are **not modified**; all work happens in `final-project/`.
- `prepare.py 10` output verified identical to `PKG/source` with `diff -rq -x bin -x obj` → no differences.
- Git repo initialised in `final-project/` on branch `main`. Commit `15cb51b` = unmodified supplied checkpoint (51 files). This is the **starting source revision**.
- `.gitignore` excludes `bin/ obj/ publish/ node_modules/ *.db* attempts/ .env kubeconfig* *.pem *.key`. `.gitattributes` keeps LF line endings.
- Secret scan (`grep -rniE "password|secret|apikey|token|kubeconfig|PRIVATE"`) on the copy: no matches in source text.

## 4. Discrepancies and observations

1. **Folder layout differs from the course book.** The book uses `learner/units/w05-.../assets/integrated-release` and `labs/`; this download uses `Week_5/Week_5/Assests/integrated-release` and `03. Labs/`. Effect checked: `prepare.py 10` looks for `labs/w5-10/starter/Academy.slnx`; that file does not exist in either layout, so it correctly copies the complete source. Sessions 06/07 would behave differently here (not needed for P5).
2. `obj/` folders appeared inside the copy after it was created (timestamps after the copy). Most likely the VS Code C# extension auto-restoring. Harmless: git-ignored, and `run.py` excludes them when it copies for a build.
3. `Week_4/Week_4` is empty. P4 is reference-only per the guide, so this does not block P5.
4. No container engine, Kubernetes, or Playwright → release, Grafana and browser-automation evidence will be **local / labelled mock / manual** unless the facilitator supplies them.

## 5. Assumptions (explicit)

- A1. We use the supplied **reference Treasure Hunt** integration (no alternative-game adapter supplied). Learner's own P4 game is not integrated and will not be claimed as integrated.
- A2. Commands use `python` (works in this Git Bash) instead of `python3`.
- A3. `W5_ATTEMPT` workspaces live in `final-project/attempts/` (instead of `mktemp -d`) so evidence is easy to find; key logs are copied into `evidence/`.

## 6. Gaps to resolve later

| Gap | Blocks | Proposed action | Decision needed by |
|---|---|---|---|
| Playwright not installed | automated browser test (Stage 5) | ask facilitator, or install into a **copy** of `browser/` (downloads ~150 MB Chromium) | Stage 5 |
| No Podman | real container image, real Grafana | accept labelled local-archive / local-mock evidence, mark Grafana `NOT VERIFIED` | Stage 7/9 |
| Node 26 vs pin 22 | hint server, browser test | run Stage 1 baseline; act only if it fails | Stage 1 |
