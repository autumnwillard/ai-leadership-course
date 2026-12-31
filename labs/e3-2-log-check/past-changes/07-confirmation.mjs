import { log } from "../src/log.mjs";

export function confirm(client, email) {
  email(client.email, "Your booking is confirmed.");
  log("Confirmation sent", { clientId: client.id });
}
