#!/usr/bin/env bash
# Checks that the Team price is consistent. Usage: bash check-prices.sh
# It only checks the Team price. It does not check anything else.
cd "$(dirname "$0")" || exit 1
fail=0

team=$(awk -F, '$1 == "Team" { print $2 }' plans.csv)
if [ "$team" = "14" ]; then
  echo "PASS  plans.csv Team price is 14"
else
  echo "FAIL  plans.csv Team price is $team (expected 14)"
  fail=1
fi

if grep -q 'Team: \$14' pricing.md; then
  echo "PASS  pricing.md shows Team at \$14"
else
  echo "FAIL  pricing.md doesn't show 'Team: \$14'"
  fail=1
fi

# Any remaining $12 on the public pages is stale, unless it's about renewals.
for f in pricing.md faq.md; do
  stale=$(grep -n '\$12' "$f" | grep -vi 'renewal')
  if [ -n "$stale" ]; then
    echo "FAIL  $f still mentions \$12:"
    echo "$stale" | sed 's/^/        /'
    fail=1
  else
    echo "PASS  $f has no stale \$12"
  fi
done

if [ "$fail" -eq 0 ]; then echo "ALL CHECKS PASSED"; else echo "CHECKS FAILED"; fi
exit "$fail"
