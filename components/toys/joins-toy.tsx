"use client";

import { useId, useState } from "react";
import { AFTER, darkAt, JOBS, JOINERS, TIMES, whoCan, type JoinerId, type Leaver } from "./joins-model";
import { Segments, Toy } from "./toy";
import "./joins.css";

const OPTIONS = TIMES.map((label, i) => ({ value: String(i), label }));
const LEAVERS: { value: Leaver; label: string }[] = [{ value: "Ruth", label: "Ruth" }, { value: "Kofi", label: "Kofi" }];

export function JoinsToy() {
  const [leaver, setLeaver] = useState<Leaver>("Ruth");
  const [joiner, setJoiner] = useState<JoinerId>();
  const [time, setTime] = useState("0");
  const uid = useId();
  const t = Number(time);
  const dark = darkAt(t, leaver, joiner);

  return (
    <Toy
      title="Keep five lamps lit"
      goal={
        <>
          You run a small team that plans lunches for 300 schools. Agents write the menus and the shopping lists. You, Ruth, Kofi and Lin do five other things, and a lamp is lit while somebody can do one of them. One person leaves next year, and there&apos;s money for one new person now. <b>Find somebody who keeps all five lit in two years. Then see who you&apos;d need if somebody else left.</b>
        </>
      }
      note="The team and the three people are made up. Real people learn more than this, and don't always stay as long as they planned."
    >
      <div className="joins-set">
        <Segments label="Who leaves next year?" options={LEAVERS} value={leaver} onChange={setLeaver} />
        <Segments label="Look at the team" options={OPTIONS} value={time} onChange={setTime} />
      </div>

      <ul className="joins-lamps" aria-label="The five lamps">
        {JOBS.map((j) => {
          const who = whoCan(j.id, t, leaver, joiner);
          return (
            <li key={j.id} data-lit={who.length > 0 || undefined}>
              <svg viewBox="0 0 80 92" aria-hidden="true">
                <path className="is-wire" d="M-21 6Q40 20 101 6M40 13V26" />
                <circle className="is-glow" cx="40" cy="54" r="34" />
                <path className="is-lamp" d="M30 26H50L54 34H26ZM26 34L22 72H58L54 34M22 72H58L54 80H26Z" />
                <path className="is-flame" d="M40 44C48 54 47 66 40 66C33 66 32 54 40 44Z" />
              </svg>
              <div>
                <b>{j.name}</b>
                <small>{j.text}</small>
                <span className="joins-who">{who.length ? who.join(" and ") : "Nobody"}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <fieldset className="joins-pick">
        <legend>Who joins?</legend>
        {JOINERS.map((p) => (
          <label key={p.id}>
            <input type="radio" name={`${uid}j`} checked={joiner === p.id} onChange={() => setJoiner(p.id)} />
            <b>{p.name}</b>
            <span>{p.text}</span>
          </label>
        ))}
      </fieldset>

      <p role="status" className="joins-say">
        <b data-dark={dark.length > 0 || undefined}>{TIMES[t]}, {dark.length ? `${dark.length} of the five ${dark.length === 1 ? "is" : "are"} dark.` : "all five are lit."}</b>{" "}
        {t === 0 ? `Now look ahead${joiner ? "" : ", and choose somebody"}.` : t === 1 ? `${leaver} has left.${joiner ? " Look one more year ahead." : ""}` : joiner ? AFTER[leaver][joiner] : "Choose somebody to join now."}
      </p>
    </Toy>
  );
}
