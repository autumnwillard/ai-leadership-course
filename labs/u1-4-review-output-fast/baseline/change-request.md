# Change request: Team plan price

From: Priya (PM) and Kofi (Finance) · Mon Nov 2, 2026

## What to change
1. **Team plan price: $12 → $14 per seat per month** for new customers, effective Jan 1, 2027.
2. **Existing Team customers keep $12** until their first renewal on or after **Feb 1, 2027**. Nobody's price goes up before Feb 1.
3. **Starter and Business don't change.** The 20% annual discount doesn't change on any plan.

## Files
- `plans.csv` (billing reads this), `pricing.md`, `faq.md`: update the Team price.
- New `customer-email.md`: a draft notice to existing Team customers. It goes out Dec 1, 2026, which gives them the 60 days' notice our terms require.
- `terms.md` is owned by Legal. Don't edit it.

## Done means
`bash check-prices.sh` passes, and nothing outside this request changed.
