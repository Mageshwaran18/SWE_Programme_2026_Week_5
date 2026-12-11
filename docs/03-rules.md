# Stage 3 — C# rules verification

Date: 2026-12-08 · Environment: LOCAL · Production code changed: **none**.

## Rule → evidence map

| Rule (guide / contract) | Code | Proven by |
|---|---|---|
| Unknown / missing direction rejected, state unchanged | `Rules.cs:24-28` | F10A, F10B |
| Edge rejected, state unchanged, no move charged | `Rules.cs:32` | F04 |
| Wall rejected, state unchanged | `Rules.cs:33` | F03 |
| Accepted move costs exactly one move | `Rules.cs:48` | F02, F05, F06, F08 |
| Treasure worth 10, recorded once | `Rules.cs:39-46` | F05 (first visit) **+ new** `ReenteringCollectedTreasureDoesNotScoreAgain` (re-entry) |
| Exit without treasure does not win | `Rules.cs:49-51` | F11 |
| Win checked before zero-budget loss (final-move win) | `Rules.cs:50-53` | F07 |
| Last move without winning loses | `Rules.cs:52` | F08 |
| Actions after win/loss rejected (`GAME_COMPLETE`) | `Rules.cs:23` | F09A, F09B |
| Inputs never mutated | `Reject` copies; `ToList()` | `FixtureParityTests.cs:50` on all 13 fixtures; JS parity "input not mutated" ×13 |
| Deterministic (same input → same output) | pure static function | **new** `SameInputAlwaysGivesSameOutput` |
| Full public-start game, not only seeded states | — | **new** `PublicStartEastEastSouthSouthWinsWithScoreTen` |
| C# and hint-server JS rules agree | `hint-server/treasure-rules.mjs` | **new** `checks/js-rules-parity.mjs` (13 fixtures + re-entry case) |

## Commands and results

| # | Command | Result | Evidence |
|---|---|---|---|
| R1 | `dotnet test project/Rules.Tests/Rules.Tests.csproj -c Release` | 17/17 passed (14 supplied + 3 new), exit 0 | `evidence/stage3/xunit.log` |
| R2 | `node checks/js-rules-parity.mjs project` | 28/28 ok, `PASS JS rules parity`, exit 0 | `evidence/stage3/js-parity.log` |
| R3 | Mutation check: copy to `attempts/stage3-mutant`, remove `&& !collected.Contains(t.Id)` from the copy's `Rules.cs`, run R1 there | **1 failed** (`ReenteringCollectedTreasureDoesNotScoreAgain`, `Assert.Equal() Failure`), 16 passed, exit 1. All 13 supplied fixtures still passed with the defect. | `evidence/stage3/mutant-treasure.log` |

R3 shows the new test detects a defect the supplied fixtures cannot. The real `project/Rules/Rules.cs` was not modified (`git status` clean).

## Decisions

- No rule defect found → no production change (guide: fix only genuine defects).
- Fixtures were **not** changed or extended: they are shared with the JavaScript/TypeScript rules, and `All13FixturesArePresent` pins the count. New cases live in a separate owned test file.
- These are verification tests, not one of the P5 gaps (G1/G2 unchanged).

## Gate

xUnit and JS parity pass, including the final-move win (F07). **Gate met.**
