#!/usr/bin/env bash
# Turns this lab folder into a small git repo with one commit. Then leaves Raj's
# half-finished work in the folder, the way it would be on a real computer. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"

command -v git >/dev/null || { echo "This lab needs git. Install it, then re-run."; exit 1; }
if [ -d .git ]; then echo "Already set up."; exit 0; fi

git init -q -b main .
# A made-up identity for this practice repo only.
git config user.name "Larkspur Lab"
git config user.email "lab@larkspur.example.com"
git config commit.gpgsign false
printf '.claude/worktrees/\nquiet-hours/\n' > .gitignore
git add .
git commit -q -m "Reminder times before LARK-418"

# Raj is halfway through using a short name for each clinic. The names aren't in clinics.json yet.
node -e '
  const fs = require("node:fs");
  const file = "src/reminders.mjs";
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("${clinic.name}", "${clinic.shortName}"));
'
echo "Ready. One commit on main, and Raj's unfinished work in src/reminders.mjs."
