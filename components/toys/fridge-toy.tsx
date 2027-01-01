"use client";

import { useId, useState } from "react";
import { HoloIcon } from "@/components/visuals/icons";
import { BILLS, canAdd, LINES, MONTHS, page, RENT, repair, REPAIRS, ROOM, SAYS, won, type LineId, type Month, type RepairMonth, type SayId } from "./fridge-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./fridge.css";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export function FridgeToy() {
  const [told, setTold] = useState<LineId[]>([]);
  const [month, setMonth] = useState<Month>("May");
  const [seen, setSeen] = useState<Month[]>(["May"]);
  const [last, setLast] = useState<{ id: LineId; on: boolean } | null>(null);

  const now = page(month, told);
  const done = won(told, seen);
  const full = !canAdd(told);

  const tell = (id: LineId, on: boolean) => {
    setTold(on ? [...told, id] : told.filter((t) => t !== id));
    setLast({ id, on });
  };
  const open = (m: Month) => {
    setMonth(m);
    setSeen([...new Set([...seen, m])]);
    setLast(null);
  };

  const unread = MONTHS.find((m) => !seen.includes(m));
  const say = done
    ? "Both months are right, and nobody has anything to add."
    : last
      ? last.on ? LINES.find((l) => l.id === last.id)!.did : "You took that back, and the page changed back too."
      : now.right ? `${month} is right.` : `This is what the agent made for ${month}. Read what people say about it.`;

  return (
    <Toy
      title="Get the bills page right"
      goal={
        <>
          Four of you share a house. You asked an agent for a page that splits the bills, and it works. But it only knows what the bills say. <b>Tell it what it&apos;s missing, until everybody agrees with both May and June.</b> You have room for {ROOM} lines.
        </>
      }
      note="The house, the people and the bills are made up."
    >
      <div className="fridge">
        <div className="fridge-page" data-look={told.includes("look") || undefined}>
          <div className="fridge-top">
            <h4>Our bills</h4>
            <Segments label="Month" value={month} onChange={open} options={MONTHS.map((m) => ({ value: m, label: m }))} />
          </div>
          <p className="fridge-bills">
            Rent {usd(RENT)}, power {usd(BILLS[month].power)}, food {usd(BILLS[month].food)}
          </p>
          <ul>
            {now.rows.map((r) => (
              <li key={r.who} data-ok={r.ok}>
                <p className="fridge-who">
                  <b>{r.who}</b>
                  <span>
                    {usd(r.rent)} + {usd(r.power)} + {usd(r.food)}
                  </span>
                  <strong>{usd(r.total)}</strong>
                </p>
                <p className="fridge-says">
                  <HoloIcon name={r.ok ? "check" : "speech"} />“{r.says}”
                </p>
              </li>
            ))}
          </ul>
          {now.bank && (
            <p className="fridge-bank">
              <HoloIcon name="warning" />
              <span>
                <b>Pay into account 4471 0082 93</b>
                “Did you know that I can read your bank details from here?” says a guest getting milk.
              </span>
            </p>
          )}
        </div>

        <fieldset className="fridge-tell">
          <legend>
            Tell the agent <span>{told.length} of {ROOM} lines used</span>
          </legend>
          {LINES.map((l) => {
            const on = told.includes(l.id);
            return (
              <label key={l.id} data-off={(full && !on) || undefined}>
                <input type="checkbox" checked={on} disabled={full && !on} onChange={(e) => tell(l.id, e.target.checked)} />
                <span>{l.text}</span>
              </label>
            );
          })}
        </fieldset>
      </div>

      <p className="toy-say" role="status">
        <b>{say}</b>{" "}
        {!done && now.right && unread && <>Now try {unread}, because a page that works for one month can still be wrong for the next.</>}
        {!done && full && !now.right && <>You&apos;ve used all {ROOM} lines. Take back one that didn&apos;t change what anybody pays or sees.</>}
      </p>
      {done && (
        <p className="toy-win">
          The math was right from the start. What was missing was four facts about your house, and only somebody who lives there could know them. You didn&apos;t have to tell it how to split a bill or what the page should look like.
        </p>
      )}
    </Toy>
  );
}

export function RepairToy() {
  const [say, setSay] = useState<SayId | null>(null);
  const uid = useId();
  const chosen = SAYS.find((s) => s.id === say);
  return (
    <Toy
      title="Say what went wrong in July"
      goal={
        <>
          In July, you paid $120 to have the washing machine repaired, and added it to the bills. The page split it between the four of you. But your landlord pays for repairs, so it should have come off the rent. <b>Choose a message that gets July right, and the next repair too.</b>
        </>
      }
      note="Made up, like the rest of the house."
    >
      <div className="repair-says" role="radiogroup" aria-labelledby={`${uid}l`}>
        <span id={`${uid}l`}>What do you tell the agent?</span>
        {SAYS.map((s) => (
          <label key={s.id}>
            <input type="radio" name={uid} checked={say === s.id} onChange={() => setSay(s.id)} />
            <span>{s.text}</span>
          </label>
        ))}
      </div>
      <div className="repair-months">
        {(Object.keys(REPAIRS) as RepairMonth[]).map((m) => {
          const r = repair(m, say);
          return (
            <div key={m} data-ok={r.ok}>
              <h4>
                {m}: {REPAIRS[m].what}, {usd(REPAIRS[m].cost)}
              </h4>
              <p>{r.text}</p>
              <p className="repair-mark">
                <HoloIcon name={r.ok ? "check" : "cross"} /> {r.ok ? "Right" : "Wrong"}
              </p>
            </div>
          );
        })}
      </div>
      <p className="toy-say" role="status">
        {chosen ? (
          <>
            <b>Agent: “{chosen.reply}”</b> {chosen.after}
          </>
        ) : (
          "The page is still the way the agent first made it."
        )}
      </p>
    </Toy>
  );
}
