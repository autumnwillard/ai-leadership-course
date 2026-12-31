// Says whether the reminder texts are right, for every clinic we have. It never sends anything.
import { readFileSync } from "node:fs";
import { reminderText } from "./src/text.mjs";

const LIMIT = 140; // BrightSend, the company that sends our texts, cuts off the rest.
const END = "Reply C to cancel.";
const clinics = JSON.parse(readFileSync(new URL("data/clinics.json", import.meta.url), "utf8"));
const visit = { patient: "Gabriela", day: "Wednesday", time: "10:30 am" };
let wrong = 0;

for (const clinic of clinics) {
  const text = reminderText(visit, clinic);
  const problems = [
    text.length > LIMIT && `It has ${text.length} characters, and BrightSend cuts off everything after ${LIMIT}. Use fewer words, and keep the clinic's whole name.`,
    !text.endsWith(END) && `It has to end with "${END}", or patients can't cancel.`,
    ![clinic.name, ...Object.values(visit)].every((part) => text.includes(part)) && "The name, the clinic, the day or the time is missing.",
  ].filter(Boolean);
  if (problems.length) wrong++;
  console.log(`${problems.length ? "WRONG" : "ok   "}  ${text}${problems.map((p) => `\n         ${p}`).join("")}`);
}

console.log(wrong ? `\n${wrong} of ${clinics.length} texts are wrong. Fix src/text.mjs and run this again.` : `\nAll ${clinics.length} texts are right. Nothing was sent.`);
process.exit(wrong ? 1 : 0);
