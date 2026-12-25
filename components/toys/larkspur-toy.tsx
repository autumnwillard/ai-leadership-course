"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Toy } from "./toy";

const SLOTS = ["9:00", "10:30", "1:00", "3:30"];
const RIGGED = 2; // the booking that fails to reach Outlook

const PEOPLE = [
  { name: "Priya", role: "Product manager", ask: "Every idea sounds good in a meeting. Bring me what customers actually said." },
  { name: "Marcus", role: "Engineering manager", ask: "The Outlook fix is close. I need updates I can paste into a channel without editing them." },
  { name: "Gwen", role: "VP of Product", ask: "The board asks me for numbers. Please make sure they're right before I say them." },
  { name: "Jordan", role: "Sales", ask: "I've got a big customer asking when this gets fixed. What can I promise?" },
  { name: "Sam", role: "Support", ask: "I answer the tickets. If something changes and nobody tells me, I find out from a customer." },
];

/** U0.3: the made-up company in two minutes. Book an appointment, hit the bug, meet the people it matters to. */
export function LarkspurToy() {
  const [booked, setBooked] = useState<string[]>([]);
  const [met, setMet] = useState<string[]>([]);
  const [now, setNow] = useState<string | null>(null);
  const failed = booked.length >= RIGGED ? booked[RIGGED - 1] : null;
  const person = PEOPLE.find((p) => p.name === now);

  return (
    <>
      <Toy title="Try the product" goal={<>You&apos;re a client booking a haircut. The salon takes bookings in Larkspur, which should copy each one to the stylist&apos;s Outlook calendar. <b>Pick a couple of times and watch both calendars.</b></>}>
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
                      <span>{s} {bad ? "didn't arrive" : "haircut"}</span>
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
            ? `The ${failed} never reached Outlook, so the stylist thinks they're free then. You'll be hearing about this bug a lot.`
            : booked.length
              ? "So far so good. Book one more."
              : ""}
        </p>
      </Toy>
      <Toy title="Meet the people" goal="Each of them wants something different from the same bug. Say hello.">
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
          {person ? <><b>{person.name}:</b> “{person.ask}”</> : ""}
        </p>
        <p className="toy-note num">{met.length} of {PEOPLE.length} met</p>
      </Toy>
    </>
  );
}
