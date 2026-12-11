#!/usr/bin/env python3
"""Run one owned browser test against a fresh local stack (P5, learner-owned).

    python -I checks/browser-test.py --source project --workspace attempts/NEW \
        --test project/browser-tests/completed-game.mjs [--hint-mode success|validation|timeout] [--no-hint]

Reuses the supplied run.py Stack unchanged (copy + build, new DIR/data/game.db, explicit --migrate,
hint server unless --no-hint, API), runs `node TEST BASE_URL MODE` (MODE = hint mode or "unavailable") with W5_BROWSER_DIR set, writes DIR/browser.log and always
stops the processes it started. Exit code = the browser test's exit code.
Environment: W5_PACKAGE (default: ../Week_5/Week_5/Assests/integrated-release next to final-project),
W5_BROWSER_DIR (default: final-project/browser-runtime).
"""
import argparse
import os
import subprocess
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PKG = os.environ.get("W5_PACKAGE") or os.path.join(ROOT, "package")  # supplied package copied into this repo
sys.path.insert(0, PKG)
import w5lib as w  # noqa: E402  (supplied)
import run as supplied_run  # noqa: E402  (supplied run.py; only its Stack class is used)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", required=True)
    parser.add_argument("--workspace", required=True)
    parser.add_argument("--test", required=True)
    parser.add_argument("--hint-mode", default="success", choices=supplied_run.MODES)
    parser.add_argument("--no-hint", action="store_true",
                        help="do not start the hint server (API then answers 503 HINT_UNAVAILABLE)")
    args = parser.parse_args()
    browser_dir = os.path.abspath(os.environ.get("W5_BROWSER_DIR") or os.path.join(ROOT, "browser-runtime"))
    test = os.path.abspath(args.test)
    w.install_sigterm()
    ws = w.new_workspace(args.workspace)
    with w.Processes() as procs:
        stack = supplied_run.Stack(args, ws, procs)
        stack.prepare()
        if args.no_hint:
            w.say(f"hint server: NOT started (HINT_URL port {stack.hint_port} has no listener)")
        else:
            stack.start_hint()
        stack.start_api()
        mode = "unavailable" if args.no_hint else args.hint_mode
        w.say(f"browser test: node {test} {stack.base} {mode} (W5_BROWSER_DIR={browser_dir})")
        result = subprocess.run(["node", test, stack.base, mode], env=dict(os.environ, W5_BROWSER_DIR=browser_dir),
                                capture_output=True, text=True, encoding="utf-8", errors="replace")
    with open(os.path.join(ws, "browser.log"), "w", encoding="utf-8") as fh:
        fh.write(result.stdout + result.stderr + f"\nexit {result.returncode}\n")
    print(result.stdout.rstrip())
    if result.stderr.strip():
        print(result.stderr.strip()[-2000:])
    w.say(f"browser test exit {result.returncode} (log {ws}/browser.log)")
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
