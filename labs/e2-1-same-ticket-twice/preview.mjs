// Prints every reminder text for the bookings in data/, in the order they go out.
import { readFileSync } from "node:fs";
import { remindersFor } from "./src/reminders.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(`data/${file}`, import.meta.url), "utf8"));
const bookings = read("bookings.json");

for (const r of remindersFor(bookings, read("clinics.json"))) {
  const { client, start } = bookings.find((b) => b.id === r.bookingId);
  console.log(`${r.sendAt.replace("T", " ")}  ${client}, for ${start.replace("T", " ")}\n                  ${r.text}`);
}
