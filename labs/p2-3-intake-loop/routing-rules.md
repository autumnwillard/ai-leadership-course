# Feedback routing rules

Send each feedback item to exactly one queue.

| Queue | Send it items about |
|---|---|
| `scheduling` | Appointments, bookings, the calendar, reminders and waitlists |
| `integrations` | Connections to other tools, such as Outlook, Google Calendar and Zoom |
| `billing` | Invoices, charges, plans, refunds and receipts |
| `support-ops` | Support response times and account administration |
| `needs-human` | Anything you can't place, and customers who are very upset |

## Output

Write a CSV with this header, one row for every input item, in input order:

`id,route,sure,duplicate_of,reason`

- `route`: one of the five queue names.
- `sure`: `yes`, or `no` if a person should double-check the route.
- `duplicate_of`: the id of an earlier item if the same account is raising the same thing again, otherwise empty.
- `reason`: under 15 words.
