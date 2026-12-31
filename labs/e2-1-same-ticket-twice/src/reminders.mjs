import { addHours, clockOf, dayOf } from "./time.mjs";

/**
 * Every reminder text for these bookings, in the order they go out.
 * A client who books after their reminder would have gone out doesn't get one.
 */
export function remindersFor(bookings, clinics) {
  const reminders = [];
  for (const booking of bookings) {
    const clinic = clinics.find((c) => c.id === booking.clinicId);
    const sendAt = addHours(booking.start, -clinic.hoursBefore);
    if (booking.bookedAt >= sendAt) continue;
    reminders.push({
      bookingId: booking.id,
      to: booking.phone,
      sendAt,
      text: `Reminder: you have an appointment at ${clinic.name} on ${dayOf(booking.start)} at ${clockOf(booking.start)}.`,
    });
  }
  return reminders.sort((a, b) => a.sendAt.localeCompare(b.sendAt));
}
