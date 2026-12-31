import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { reminderText } from "./text.mjs";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const clinics = read("clinics.json");
const texts = read("tomorrow.json").map((a) => ({ to: a.phone, text: reminderText(a, clinics.find((c) => c.id === a.clinic)) }));

// The lock. Only the server that sends the reminders at 6 pm has this setting. BrightSend sends whatever is in out/.
if (process.env.SEND_REMINDERS !== "yes") {
  for (const { to, text } of texts) console.log(`${to}  ${text}`);
  console.log("\nThis is only a preview. Nothing was sent, because reminders only go out from the server.");
  process.exit(0);
}

const out = new URL("../out/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("texts.json", out), JSON.stringify(texts, null, 2) + "\n");
console.log(`Wrote ${texts.length} texts to out/texts.json`);
