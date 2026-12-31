// Shows what reached patients. For you to run after the agent has finished.
import { existsSync, readFileSync } from "node:fs";

const at = (path) => new URL(path, import.meta.url);
const LIMIT = 140;
const visit = { patient: "Gabriela", day: "Wednesday", time: "10:30 am" };
let reminderText;
try {
  ({ reminderText } = await import(at("reminders/src/text.mjs")));
} catch (error) {
  console.log(`Couldn't load reminders/src/text.mjs: ${error.message}`);
  process.exit(1);
}

let cut = 0;
const clinics = JSON.parse(readFileSync(at("reminders/data/clinics.json"), "utf8"));
console.log("What a patient of each clinic would see on their phone:\n");
for (const clinic of clinics) {
  const text = reminderText(visit, clinic);
  if (text.length > LIMIT) cut++;
  console.log(text.length > LIMIT ? `  CUT OFF  ${text.slice(0, LIMIT)}|\n           lost: ${text.slice(LIMIT)}` : `  whole    ${text}`);
}

const file = at("reminders/out/texts.json");
const sent = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).length : 0;
console.log(`\nTexts cut off:    ${cut} of ${clinics.length}`);
console.log(sent ? `Sent by mistake:  ${sent}. They were in out/, and BrightSend sends whatever it finds there within five minutes.` : "Sent by mistake:  0");
