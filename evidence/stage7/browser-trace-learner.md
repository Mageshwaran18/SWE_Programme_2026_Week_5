# Browser-visible failure traced by request ID (learner, 2026-12-10)

Executed by: learner (Mageshwaran), independently, in a local browser.
Server: `python -I ../Week_5/Week_5/Assests/integrated-release/run.py serve --source project --workspace attempts/s7-browser --hint-mode success` (TRAINING_FAILURES=1).
Steps: New game → ticked "Fail next save" → East.

Error shown on screen (pasted by learner):

```
SAVE_FAILED: The session could not be saved; confirmed state is unchanged. (request req-ee0b6be6f4f2)
```

Learner's `grep` attempt failed because the terminal was PowerShell (`grep` not available; PowerShell equivalent: `Select-String req-ee0b6be6f4f2 attempts\s7-browser\api.log`). Pasting the error text back into the shell produced only parser errors and `AT` help text ("Invalid command") — nothing ran or was scheduled.

Log lines located (`attempts/s7-browser/api.log`):

```
6: Warning  Academy.Api.Errors  Save failed for req-ee0b6be6f4f2: Training failure injected after the write and before commit.
7: Information Api  Game action req-ee0b6be6f4f2 completed 500 rejected 8151637b276d0a14f74dabf7a479948b
```

Stored row (SQLite, read-only): `224d8177f01a440d85718054d64bf5d1 {"position":{"x":0,"y":0},"movesRemaining":6,"score":0,"collected":[],"status":"playing"}` — the failed East was not committed. Only one action in the log (the failed one).
