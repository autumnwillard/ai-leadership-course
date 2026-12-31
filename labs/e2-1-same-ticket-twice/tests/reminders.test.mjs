import assert from "node:assert/strict";
import { test } from "node:test";
import { dayPage } from "../src/day-page.mjs";
import { remindersFor } from "../src/reminders.mjs";

const clinic = { id: "c-1", name: "Test Clinic", hoursBefore: 24 };
const booking = { id: "b-1", clinicId: "c-1", client: "Test Client", phone: "555-0199", start: "2026-12-03T10:00", bookedAt: "2026-11-20T12:00" };

test("texts the client the number of hours before that the clinic chose", () => {
  const [reminder] = remindersFor([booking], [clinic]);
  assert.equal(reminder.sendAt, "2026-12-02T10:00");
  assert.equal(reminder.to, "555-0199");
});

test("says where and when the appointment is", () => {
  const [reminder] = remindersFor([booking], [clinic]);
  assert.equal(reminder.text, "Reminder: you have an appointment at Test Clinic on 2026-12-03 at 10:00.");
});

test("sends nothing to a client who booked after the reminder time", () => {
  assert.deepEqual(remindersFor([{ ...booking, bookedAt: "2026-12-02T15:00" }], [clinic]), []);
});

test("shows the front desk when the reminder goes out", () => {
  const [row] = dayPage("2026-12-03", [booking], clinic);
  assert.deepEqual([row.client, row.at, row.reminderAt], ["Test Client", "10:00", "2026-12-02T10:00"]);
});
