#!/usr/bin/env bash
# Turns this lab folder into a small git repo with one commit, so
# "claude --worktree" can make separate checkouts. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"

command -v git >/dev/null || { echo "This lab needs git. Install it, then re-run."; exit 1; }
if [ -d .git ]; then echo "Already set up."; exit 0; fi

git init -q -b main .
# A made-up identity for this practice repo only.
git config user.name "Larkspur Lab"
git config user.email "lab@larkspur.example.com"
git config commit.gpgsign false
echo ".claude/worktrees/" > .gitignore
git add .
git commit -q -m "Help center before this week's changes"
echo "Ready. One commit on main."
