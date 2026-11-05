# Product metric definitions

Owner: Theo (Data). Last reviewed Oct 1, 2026. These are the definitions we report to leadership and the board.

## Week-4 retention (W4R)

**Question it answers:** do new self-serve customers stick around after their first month?

- **Population:** accounts with `signup_source = self_serve`. Sales-assisted and migrated accounts are excluded: they get CSM-led onboarding, have contracts, and retain at over 90% whatever we change in the product.
- **Retained:** at least one active day in days 22–28 after the account was created (`active_days_d22_28 >= 1`).
- **Complete cohorts only:** an account counts only once its day 28 has passed. Never treat a blank as 0.
- **Cohort:** group by onboarding experience when comparing flows, not by calendar date, because rollouts are rarely clean.

Report the number of accounts behind every rate. With fewer than about 100 accounts per group, a difference of a few points is noise. Say so.

## Weekly active accounts (WAA)

Accounts with at least one active user in the calendar week (Mon–Sun). All signup sources.
