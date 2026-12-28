// Makes the changes a colleague, Sam, makes in the tracker over the weekend. Run it once, when the lab says so.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const ISSUES = new URL("./tracker/issues.json", import.meta.url);
const issues = JSON.parse(readFileSync(ISSUES, "utf8"));
if (issues.some((i) => i.id === "LARK-364")) {
  console.log("The weekend is already over.");
  process.exit();
}
const added = [
  ["LARK-364", "Reminder says Sunday for a Monday appointment", "Two clinics in New Zealand say the reminder has the wrong day."],
  ["LARK-365", "Reminder shows code instead of the client's name", "Clients of Summit Dental got a reminder that starts with \"Hi {first_name}\"."],
].map(([id, title, description]) => ({ id, title, description, status: "open", team: "Reminders", priority: "high", reporter: "Sam", created: "2026-12-20", followers: ["Sam", "Priya"], comments: [] }));
const back = issues.find((i) => i.id === "LARK-341");
const lines = added.map((i) => `- Sam opened ${i.id} "${i.title}". Emailed: Priya.`);
if (back) {
  lines.push(`- Sam changed team from "${back.team}" to "Integrations" on LARK-341 "${back.title}". Emailed: Marcus, Lena.`);
  back.team = "Integrations";
  back.comments.push({ by: "Sam", text: "The time is already wrong when it comes in from Outlook, so Integrations will fix this one." });
}
writeFileSync(ISSUES, JSON.stringify([...issues, ...added], null, 2) + "\n");
appendFileSync(new URL("./tracker/activity.md", import.meta.url), lines.join("\n") + "\n");
console.log("It's Monday morning.");
