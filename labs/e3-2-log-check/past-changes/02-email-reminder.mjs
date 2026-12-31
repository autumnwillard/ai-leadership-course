import { log } from "../src/log.mjs";

export function emailReminderSent(client) {
  log("Email reminder sent", { clientId: client.id });
}
