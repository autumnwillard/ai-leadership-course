import { log } from "../src/log.mjs";

export function reminderSent(client) {
  log("Reminder sent to " + client.phone);
}
