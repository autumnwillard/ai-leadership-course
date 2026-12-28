#!/usr/bin/env bash
# Puts the hook where Claude Code looks for it. Only touches this lab folder.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f .claude/settings.json ]; then echo "There is already a .claude/settings.json here. Nothing changed."; exit 1; fi
mkdir -p .claude/hooks
cp hook-kit/protect-published.sh .claude/hooks/
cp hook-kit/settings.json .claude/settings.json
echo "Hook installed. Start a new session so you know it's loaded."
