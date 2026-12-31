#!/usr/bin/env bash
# Checks that every quoted passage in a file appears word for word in a sources folder.
# Usage: bash check-quotes.sh <file> [sources-folder]    (the folder defaults to sources/)
#
# A quote is any text of 15+ characters between double quotes ("..." or “...”).
# FOUND means the exact words are in a source file. NOT FOUND means they aren't:
# the quote is invented, merged, reworded, or trimmed with "...". Check those by hand.
# FOUND doesn't prove the quote is fair: the speaker, context and count are still on you.
# Exits 0 when every quote is found, 1 otherwise.

file="${1:-}"
src="${2:-sources}"
if [ -z "$file" ] || [ ! -f "$file" ] || [ ! -d "$src" ]; then
  echo "Usage: bash check-quotes.sh <file> [sources-folder]"
  exit 2
fi

# Straighten curly quotes and apostrophes, then pull out each quoted passage.
quotes=$(sed -e 's/“/"/g' -e 's/”/"/g' -e "s/’/'/g" "$file" | grep -oE '"[^"]{15,}"' | sed -e 's/^"//' -e 's/"$//')

if [ -z "$quotes" ]; then
  echo "No quotes found in $file."
  exit 0
fi

found=0
missing=0
while IFS= read -r q; do
  # Ignore a trailing full stop or comma inside the quote marks.
  needle=$(printf '%s' "$q" | sed -e 's/[.,]$//')
  hit=$(grep -rlF -- "$needle" "$src" | head -1)
  if [ -n "$hit" ]; then
    echo "FOUND      \"$q\"  ($hit)"
    found=$((found + 1))
  else
    echo "NOT FOUND  \"$q\""
    missing=$((missing + 1))
  fi
done <<EOF
$quotes
EOF

echo
echo "$found found, $missing not found."
[ "$missing" -eq 0 ]
