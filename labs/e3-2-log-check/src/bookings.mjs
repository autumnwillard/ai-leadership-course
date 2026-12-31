import { log } from "./log.mjs";

/** Moves a booking and emails the client. `email` takes an address and the text. */
export function moveBooking(booking, client, day, time, email) {
  const moved = { ...booking, day, time };
  email(client.email, `Your appointment is now on ${day} at ${time}.`);
  log("Booking moved", { bookingId: booking.id, clientId: client.id });
  return moved;
}
