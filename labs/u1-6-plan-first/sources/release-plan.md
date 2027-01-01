# Outlook sync fix: release plan

Owner: Lena (Staff Eng) · Updated Thu Nov 5, 2026

## What ships

**Token-refresh fix.** Already live for Microsoft 365 / Exchange Online accounts since Wed Nov 4, 2026. It fixes calendars that silently disconnect every few days, and the "sync stops after a password change" problem. Accounts on Exchange Online need to do nothing.

**Duplicate-event cleanup.** Ships Wed Nov 11, 2026. A one-time background job removes duplicate Larkspur events from Outlook calendars. Customers will see duplicates disappear within 24 hours.

## What does NOT ship yet

**Exchange 2016 (on-prem) accounts.** These servers reject our token refresh for a different reason. The fix is scoped (target Wed Dec 9, 2026) but **not committed** until a spike finishes on Nov 20, 2026. Do not give these customers a date. Until then, the weekly reconnect workaround is still the right advice for them.

## How to tell which an account is on

The `exchange` column in `affected-accounts.csv`: `online` or `2016-onprem`.
