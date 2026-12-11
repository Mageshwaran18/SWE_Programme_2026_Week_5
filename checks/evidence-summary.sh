#!/usr/bin/env bash
# Regenerates evidence/00-summary-commits-and-exits.txt: the commit list plus every recorded
# PASS / FAIL / exit line found in evidence/. Run from final-project/:
#   bash checks/evidence-summary.sh > evidence/00-summary-commits-and-exits.txt
set -u
echo "# Commits and recorded PASS / FAIL / exit lines"
echo "# Scope: this repository (P5, final-project). Generated: $(date +%Y-%m-%d) from \`git log\` and \`grep\` over evidence/."
echo "# Refresh: bash checks/evidence-summary.sh > evidence/00-summary-commits-and-exits.txt"
echo
echo "## Commits (oldest first)"
git log --reverse --format='%h  %ad  %s' --date=short
echo
echo "## Recorded results per evidence file"
grep -rInE '^(PASS|FAIL)|(^|[^A-Za-z])exit( code)?[ =:]+[0-9]+' evidence --include='*.log' --include='*.txt' --include='*.md' \
  | grep -v '^evidence/00-summary' | sed 's/\r$//' | cut -c1-200 | sort
