#!/usr/bin/env bash
# P5 integrated quality gate (learner-owned). Runs every suite on the committed source.
#   bash checks/quality-gate.sh attempts/<new-prefix>
# Run from final-project/. Needs: dotnet, python, node, browser-runtime/node_modules (Playwright).
# Each suite gets a NEW workspace <prefix>-<name>. Exit 0 only if every suite passes.
set -u
PREFIX="${1:?usage: bash checks/quality-gate.sh attempts/<new-prefix>}"
PKG="${W5_PACKAGE:-package}"   # supplied package copied into this repo (run from final-project/)
PY="python -I"

if [ -n "$(git status --porcelain)" ]; then
  echo "FAIL quality gate: uncommitted changes. Commit first so results belong to one revision."
  git status --short
  exit 1
fi
echo "source revision: $(git rev-parse HEAD)"
echo "tools: dotnet $(dotnet --version), $(python --version), node $(node --version)"

results=()
run() { # name, command...
  local name="$1"; shift
  echo; echo "===== $name: $*"
  "$@"; local code=$?
  results+=("$(printf '%-28s exit %s' "$name" "$code")")
  [ $code -eq 0 ]
}

run xunit-rules        dotnet test project/Rules.Tests/Rules.Tests.csproj -c Release --nologo -v q
run js-rules-parity    node checks/js-rules-parity.mjs project
run http-suite         $PY "$PKG/run.py" test --source project --workspace "$PREFIX-http"
for m in success validation timeout; do
  run "rehearse-$m"    $PY "$PKG/run.py" rehearse --source project --workspace "$PREFIX-rehearse-$m" --hint-mode "$m"
done
run browser-supplied   $PY checks/browser-test.py --source project --workspace "$PREFIX-browser-supplied" --test browser-runtime/rehearse.mjs
run browser-g1         $PY checks/browser-test.py --source project --workspace "$PREFIX-browser-g1" --test project/browser-tests/completed-game.mjs
for m in success validation timeout; do
  run "browser-hints-$m" $PY checks/browser-test.py --source project --workspace "$PREFIX-hints-$m" --test project/browser-tests/hints.mjs --hint-mode "$m"
done
run browser-hints-unavailable $PY checks/browser-test.py --source project --workspace "$PREFIX-hints-unavailable" --test project/browser-tests/hints.mjs --no-hint

echo; echo "===== SUMMARY (revision $(git rev-parse --short HEAD))"
failed=0
for r in "${results[@]}"; do echo "  $r"; case "$r" in *"exit 0") ;; *) failed=$((failed+1));; esac; done
if [ $failed -eq 0 ]; then echo "PASS quality gate (${#results[@]} suites)"; exit 0; fi
echo "FAIL quality gate ($failed of ${#results[@]} suites failed)"; exit 1
