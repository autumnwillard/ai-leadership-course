import { log } from "../src/log.mjs";

export function reminderFailed(client) {
  // Never log(client.phone) here. The id is enough to find the client.
  log("Reminder failed", { clientId: client.id });
}
