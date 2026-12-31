#!/usr/bin/env bash
# Morning audit, part 1: facts a script can check. It can't tell you whether
# an edit is right.
cd "$(dirname "$0")"
echo "Files changed since the run started:"
git status --short | sed 's/^/  /'
echo
outside=$(git status --porcelain | cut -c4- | grep -vE '^(articles/|log\.md$)' || true)
if [ -n "$outside" ]; then echo "OUTSIDE the contract: $outside"; else echo "Nothing changed outside the contract."; fi
echo
if [ -f log.md ]; then
  for f in articles/*.md; do
    b=$(basename "$f")
    changed=no; git diff --quiet HEAD -- "$f" || changed=yes
    line=$(grep -m1 -F "${b%.md}" log.md || true)
    said=$(printf '%s' "$line" | grep -oE 'FIXED|OK|PARKED' | head -1)
    note=""
    [ "$changed" = yes ] && [ "$said" != FIXED ] && note="  <-- changed, but the log doesn't say FIXED"
    [ "$changed" = no ] && [ "$said" = FIXED ] && note="  <-- the log says FIXED, but nothing changed"
    printf '  %-24s changed: %-4s log: %s%s\n' "$b" "$changed" "${said:-none}" "$note"
  done
else
  echo "No log.md. The run didn't meet its contract."
fi
