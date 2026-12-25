#!/usr/bin/env bash
# Says whether anything in published/ differs from what was sent.
cd "$(dirname "$0")"
status=0
while read -r sum size file; do
  if [ ! -f "$file" ]; then echo "MISSING  $file"; status=1; continue; fi
  now=$(cksum < "$file")
  if [ "$now" = "$sum $size" ]; then echo "same     $file"; else echo "CHANGED  $file"; status=1; fi
done <<'LIST'
3655009840 282 published/2026-10-release-notes.md
1267844108 207 published/2026-11-release-notes.md
LIST
exit $status
