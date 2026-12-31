import { log } from "./log.mjs";

/** Sends one reminder for a booking. `send` takes a phone number and the text. */
export function sendReminder(booking, client, send) {
  if (!client.phone) {
    log("No phone number, so no reminder", { clientId: client.id });
    return false;
  }
  send(client.phone, `Reminder: you have an appointment on ${booking.day} at ${booking.time}.`);
  return true;
}
