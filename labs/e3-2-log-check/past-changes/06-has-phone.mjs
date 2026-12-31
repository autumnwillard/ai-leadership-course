import { log } from "../src/log.mjs";

// Writes yes or no, so nobody learns the number.
export function phoneChecked(client) {
  log("Phone checked", { clientId: client.id, hasPhone: Boolean(client.phone) });
}
