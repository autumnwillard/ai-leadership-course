import assert from "node:assert/strict";
import { test } from "node:test";
import { moveBooking } from "../src/bookings.mjs";
import { sendReminder } from "../src/reminders.mjs";

const client = { id: "c-7", name: "Test Client", phone: "555-0107", email: "client@example.com" };
const booking = { id: "b-20", day: "Tuesday", time: "10:00", client };

test("sends the reminder to the client's phone", () => {
  const sent = [];
  assert.equal(sendReminder(booking, client, (to, text) => sent.push([to, text])), true);
  assert.equal(sent[0][0], "555-0107");
  assert.match(sent[0][1], /Tuesday at 10:00/);
});

test("sends nothing without a phone number", () => {
  const sent = [];
  assert.equal(sendReminder(booking, { ...client, phone: "" }, (to) => sent.push(to)), false);
  assert.deepEqual(sent, []);
});

test("moves a booking and emails the client", () => {
  const sent = [];
  const moved = moveBooking(booking, client, "Friday", "14:00", (to) => sent.push(to));
  assert.deepEqual([moved.day, moved.time], ["Friday", "14:00"]);
  assert.deepEqual(sent, ["client@example.com"]);
});
