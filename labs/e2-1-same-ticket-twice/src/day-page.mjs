import { addHours, clockOf, dayOf } from "./time.mjs";

/** What the front desk sees for one day: each client, and when their reminder goes out. */
export function dayPage(day, bookings, clinic) {
  return bookings
    .filter((b) => b.clinicId === clinic.id && dayOf(b.start) === day)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((b) => ({
      bookingId: b.id,
      client: b.client,
      at: clockOf(b.start),
      reminderAt: addHours(b.start, -clinic.hoursBefore),
    }));
}
