# Product metric definitions

Owner: Theo (PM). Last reviewed Oct 1, 2026. These are the definitions we report to leadership and the board.

## Week-4 retention (W4R)

**Question it answers:** do new self-serve customers stick around after their first month?

- **Population:** accounts with `signup_source = self_serve`. Sales-assisted and migrated accounts are excluded: they get CSM-led onboarding, have contracts, and retain at over 90% whatever we change in the product.
- **Retained:** still using Larkspur in their fourth week, days 22–28 after the account was created (`active_days_d22_28`).
- **Complete cohorts only:** an account counts only once its day 28 has passed. Never treat a blank as 0.
- **Cohort:** group by onboarding experience when comparing flows, not by calendar date, because rollouts are rarely clean.

Report the number of accounts behind every rate, and say so when the groups are too small to show a difference that size. Rough guide, for 80% power at 5% significance:

| Difference | Accounts needed in each group |
|---|---|
| 50% to 53% | more than 4,000 |
| 50% to 60% | about 400 |
| 40% to 60% | about 100 |

About 40 self-serve accounts sign up a month, so W4R can't show a small effect from one change. Use a measure closer to the change instead, such as calendar connection.

## First-week calendar connection

**Question it answers:** does onboarding get new self-serve customers through the step that matters most?

- **Population:** the same as W4R.
- **Connected:** at least one calendar connected in days 1–7 after the account was created. Count an account only once its day 7 has passed.
- **What it doesn't show:** whether customers stay. Report it next to W4R, and watch a few new customers go through setup.

It isn't in the usage export. Ask Theo for it.

## Weekly active accounts (WAA)

Accounts with at least one active user in the calendar week (Mon–Sun). All signup sources.
