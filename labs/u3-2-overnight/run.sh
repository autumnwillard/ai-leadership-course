#!/usr/bin/env bash
# The unattended run. Nobody can approve anything while it works, so whatever
# would need approval and isn't allowed below is refused. Reading this folder
# needs no approval. Don't add a bare "Read": it also allows files outside it.
set -uo pipefail
cd "$(dirname "$0")"
[ -d .git ] || { echo "Run setup first: bash setup.sh"; exit 1; }
if grep -q '\[' contract.md; then
  echo "contract.md still has [blanks]. Fill them in first."; exit 1
fi

# Save the contract first, so the audit shows only what the run changed.
git add contract.md && git diff --cached --quiet || git commit -q -m "Contract for this run"

echo "Started $(date +%H:%M). You can walk away."
claude -p "Carry out the contract in contract.md." \
  --permission-mode dontAsk \
  --allowedTools "Edit(/articles/**)" "Edit(/log.md)" \
  --disallowedTools "Read(/answers.md)" \
  --max-turns 60 \
  --max-budget-usd 3 \
  < /dev/null > run.txt 2>&1
code=$?
echo "Finished $(date +%H:%M), exit code $code. Its last message is in run.txt."
