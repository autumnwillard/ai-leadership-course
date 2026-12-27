#!/usr/bin/env bash
# Checks the format of a meeting follow-up note.
# Usage: bash check-followup.sh <follow-up note> <meeting notes>
#
# It checks that:
#   - the headings are Decisions, Actions and Open questions, in that order
#   - the note is 150 words or fewer
#   - each action reads "- Name: what (due YYYY-MM-DD)" or "(no date)"
#   - each name is in the meeting notes, or is UNASSIGNED
#   - an empty section says "None."
# It can't tell whether an action was really agreed, or given to the right person. That's on you.
# Exits 0 when everything passes, 1 otherwise.

note="${1:-}"
src="${2:-}"
if [ ! -f "$note" ] || [ ! -f "$src" ]; then
  echo "Usage: bash check-followup.sh <follow-up note> <meeting notes>"
  exit 2
fi

fail=0
bad() { echo "FAIL  $1"; fail=1; }

heads=$(grep -E '^## ' "$note" | sed 's/^## *//' | tr '\n' '|')
[ "$heads" = "Decisions|Actions|Open questions|" ] || bad "Headings should be Decisions, Actions, Open questions. Found: ${heads:-none}"

words=$(wc -w < "$note" | tr -d ' ')
[ "$words" -le 150 ] || bad "$words words. The limit is 150."

section() { awk -v h="## $1" '$0 == h {on=1; next} /^## /{on=0} on && NF' "$note"; }

for s in "Decisions" "Actions" "Open questions"; do
  [ -n "$(section "$s")" ] || bad "$s is empty. Write \"None.\""
done

while IFS= read -r line; do
  [ -z "$line" ] && continue
  [ "$line" = "None." ] && continue
  if ! printf '%s\n' "$line" | grep -qE '^- [A-Za-z]+: .+ \((due [0-9]{4}-[0-9]{2}-[0-9]{2}|no date)\)$'; then
    bad "Action isn't in the agreed form: $line"
    continue
  fi
  who=$(printf '%s\n' "$line" | sed -E 's/^- ([A-Za-z]+):.*/\1/')
  if [ "$who" != "UNASSIGNED" ] && ! grep -qw -- "$who" "$src"; then
    bad "$who isn't in the meeting notes: $line"
  fi
done <<EOF
$(section "Actions")
EOF

[ "$fail" -eq 0 ] && echo "PASS  $note ($words words)"
exit "$fail"
