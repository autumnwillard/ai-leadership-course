import { log } from "../src/log.mjs";

export function emailBounced(client) {
  log(`Message to ${client.email} bounced`);
}
