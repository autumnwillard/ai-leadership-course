#!/usr/bin/env bash
# Pre-publish check for release notes. Usage: bash check.sh
# Exits 0 when every check passes, 1 otherwise.
cd "$(dirname "$0")" || exit 1

NOTES="release-notes.md"
fail=0

if [ ! -f "$NOTES" ]; then
  echo "FAIL  $NOTES does not exist"
  exit 1
fi

words=$(wc -w < "$NOTES" | tr -d ' ')
if [ "$words" -le 250 ]; then
  echo "PASS  word count: $words (max 250)"
else
  echo "FAIL  word count: $words (max 250)"
  fail=1
fi

# Every ticket that shipped this week must be referenced.
for id in $(awk -F, 'NR > 1 { print $1 }' data/shipped.csv); do
  if grep -q "$id" "$NOTES"; then
    echo "PASS  mentions $id"
  else
    echo "FAIL  missing $id"
    fail=1
  fi
done

if grep -qi "TBD" "$NOTES"; then
  echo "FAIL  contains TBD"
  fail=1
else
  echo "PASS  no TBD"
fi

if [ "$fail" -eq 0 ]; then
  echo "ALL CHECKS PASSED"
else
  echo "CHECKS FAILED"
fi
exit "$fail"
