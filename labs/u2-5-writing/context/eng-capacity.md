# Engineering capacity and dependencies, Q1

From Lena (Staff Eng), Nov 5, 2026:

- **Raj** is on the Exchange 2016 sync fix until at least mid-December (target Wed Dec 9, 2026, not committed until the Nov 20 spike). If it slips, Raj stays on it into January.
- Self-serve rescheduling is **not** a three-week job as scoped in the October brainstorm. Rough estimate: 5–7 weeks for one engineer plus design, because it needs:
  - a client-facing reschedule page (mobile first),
  - business rules (minimum notice, same practitioner only, limits per client),
  - notifying the practitioner when a client moves,
  - and the calendar update. **Every client-initiated move writes to the practitioner's Outlook or Google calendar.** Until the Outlook fix ships for everyone, moved appointments can still show at the old time for Exchange 2016 customers. More moves means more of that.
- Recurring series and the timezone bug are separate tickets.
