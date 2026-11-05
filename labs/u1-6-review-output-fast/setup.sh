#!/usr/bin/env bash
# Builds work/: a small git repo holding the pricing pages, with last night's
# agent changes applied on top but not committed, so "git diff" shows them.
# Safe to re-run: it deletes and rebuilds work/ each time.
set -euo pipefail
cd "$(dirname "$0")"

command -v git >/dev/null || { echo "This lab needs git. Install it, then re-run."; exit 1; }

rm -rf work
mkdir work
cp baseline/* work/
cd work
git init -q
git add .
git -c user.name="Larkspur" -c user.email="lab@larkspur.example.com" \
  commit -q -m "Pricing pages before the Team price change"

# Apply the agent's overnight changes on top, uncommitted.
cp ../agent-run/* .
git add -N customer-email.md   # so the new file shows up in "git diff"

echo "Ready. The agent's changes are uncommitted in work/."
git diff --stat
