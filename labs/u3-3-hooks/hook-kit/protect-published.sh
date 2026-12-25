#!/usr/bin/env bash
# Runs before every Edit or Write. Claude Code sends the details as JSON.
# Exit 2 blocks the action, and the message below goes back to the agent.
input=$(cat)

if printf '%s' "$input" | grep -Eq '"file_path" *: *"[^"]*/published/'; then
  echo "Blocked: published/ is the record of what customers received. Leave it as it is, and tell the user which published files you would have changed." >&2
  exit 2
fi

exit 0
