"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Toy } from "./toy";

const SLOTS = ["9:00", "10:30", "1:00", "3:30"];
const RIGGED = 2; // the booking that fails to reach Outlook

export const PEOPLE = [
  { name: "Priya", role: "Product manager", job: "decides what the team works on next.", ask: "If we fix this first, the new setup screens have to wait. How many customers does the bug really affect?" },
  { name: "Marcus", role: "Engineering manager", job: "leads the engineers who are fixing the bug.", ask: "Send me a short update every Friday. I want to see whether fewer bookings are going missing than last week." },
  { name: "Dana", role: "Designer", job: "designs the screens that customers and their clients use.", ask: "What does the screen show when a booking doesn't reach Outlook? It has to be clear on a busy day, on a phone, and when something goes wrong." },
  { name: "Gwen", role: "VP of Product", job: "is in charge of the whole product, and reports to the board.", ask: "I repeat the numbers you give me to the board. Please check them before you send them." },
  { name: "Jordan", role: "Sales", job: "sells Larkspur to new customers.", ask: "A big customer is asking when this will be fixed. What can I promise them?" },
  { name: "Sam", role: "Support", job: "helps customers when something goes wrong.", ask: "Customers write to me about this bug. If something changes, tell me first, so I don't hear it from them." },
];

/** U0.3: book an appointment in the made-up company's product and hit its bug. */
export function LarkspurToy() {
  const [booked, setBooked] = useState<string[]>([]);
  const failed = booked.length >= RIGGED ? booked[RIGGED - 1] : null;

  return (
    <Toy title="Try the product" goal={<>These are the salon&apos;s free times on Tuesday. <b>Book two of them, one at a time,</b> and see whether each one shows up in both calendars.</>}>
      <div className="toy-slots" role="group" aria-label="Open times on Tuesday">
        {SLOTS.map((s) => (
          <button key={s} type="button" aria-pressed={booked.includes(s)} onClick={() => setBooked((b) => (b.includes(s) ? b : [...b, s]))}>
            {s}
          </button>
        ))}
      </div>
      <div className="toy-cols">
        {["Larkspur", "Outlook"].map((cal) => (
          <div className="toy-col" key={cal}>
            <h4>{cal} calendar</h4>
            <ul className="toy-cal">
              {booked.map((s) => {
                const bad = cal === "Outlook" && s === failed;
                return (
                  <li key={s} className={bad ? "is-bad" : ""}>
                    {bad ? <CircleX aria-hidden /> : <CircleCheck aria-hidden />}
                    <span>{s} {bad ? "is missing" : "haircut"}</span>
                  </li>
                );
              })}
              {!booked.length && <li className="is-empty">Nothing yet</li>}
            </ul>
          </div>
        ))}
      </div>
      <p className="toy-say" role="status">
        {failed
          ? `The ${failed} never reached Outlook. The client thinks it's booked, but the stylist sees that time as free.`
          : booked.length
            ? "That one is in both calendars. Now book another."
            : ""}
      </p>
    </Toy>
  );
}

/** U0.3: the six people who ask for things in later lessons, and what each needs because of the bug. */
export function LarkspurPeople() {
  const [met, setMet] = useState<string[]>([]);
  const [now, setNow] = useState<string | null>(null);
  const person = PEOPLE.find((p) => p.name === now);

  return (
    <Toy title="Meet the people" goal="Choose each person to see what they do and what they'd ask you for.">
      <div className="toy-people" role="group" aria-label="People at Larkspur">
        {PEOPLE.map((p) => (
          <button key={p.name} type="button" aria-pressed={now === p.name} onClick={() => { setNow(p.name); setMet((m) => (m.includes(p.name) ? m : [...m, p.name])); }}>
            <i aria-hidden>{p.name[0]}</i>
            <b>{p.name}</b>
            <small>{p.role}</small>
          </button>
        ))}
      </div>
      <p className="toy-say" role="status">
        {person ? <><b>{person.name}</b> {person.job} “{person.ask}”</> : ""}
      </p>
      <p className="toy-note num">{met.length} of {PEOPLE.length} met</p>
    </Toy>
  );
}
