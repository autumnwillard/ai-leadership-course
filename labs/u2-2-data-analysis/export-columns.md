# usage-export.csv: columns

Exported from Larkspur's product analytics on Thu Nov 5, 2026. One row per account created between Aug 3 and Oct 31, 2026.

| Column | Meaning |
|---|---|
| `account_id` | Larkspur account ID |
| `created` | Date the account was created |
| `signup_source` | `self_serve` (signed up on the website), `sales_assisted` (sold by an AE), or `migration` (moved over from a competitor by our onboarding team) |
| `onboarding` | Which onboarding the account went through: `old_flow`, `checklist` (the new in-app checklist), or `csm_led` (a CSM ran onboarding calls instead of the in-app flow) |
| `plan` | Plan at creation |
| `seats` | Seats at creation |
| `active_days_d22_28` | Number of days with any activity in days 22–28 after the account was created (0–7). **Blank** if day 28 hadn't happened yet on the export date |
