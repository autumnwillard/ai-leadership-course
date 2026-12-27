"use client";

import { useState } from "react";
import { ALL, answer, HEADLINES, keyOf, type Choice, type Group } from "./cohort-model";
import { Segments, Toy } from "./toy";
import "./cohort-toy.css";

const points = (d: number) => `${d < 0 ? "−" : "+"}${Math.abs(Math.round(d))}`;
/** The scale runs from −30 to +15 points. */
const at = (d: number) => `${((d + 30) / 45) * 100}%`;

function Dots({ name, g }: { name: string; g: Group }) {
  return (
    <div className="cohort-g">
      <p>{name}</p>
      <p><b className="toy-n">{Math.round(g.rate)}%</b> <span>{g.stayed} of {g.total} stayed</span></p>
      <div className="cohort-dots" aria-hidden>
        {Array.from({ length: g.total }, (_, i) => <i key={i} className={i < g.stayed ? "is-in" : i < g.stayed + g.left ? "" : "is-blank"} />)}
      </div>
    </div>
  );
}

export function CohortToy() {
  const [choice, setChoice] = useState<Choice>({ who: "self", split: "date", blanks: "out" });
  const [seen, setSeen] = useState<string[]>([keyOf(choice)]);
  const { before, after, diff } = answer(choice);
  const tried = ALL.filter((c) => seen.includes(keyOf(c)));
  const found = HEADLINES.filter((h) => tried.some(h.found));

  function set(part: Partial<Choice>) {
    const next = { ...choice, ...part };
    setChoice(next);
    setSeen((s) => (s.includes(keyOf(next)) ? s : [...s, keyOf(next)]));
  }

  return (
    <Toy
      title="One spreadsheet, eight answers"
      goal={<>These are the 144 accounts from the lab, and the arithmetic is always right. You only choose the definitions. <b>Find all three headlines.</b></>}
      note="Larkspur’s accounts are invented."
    >
      <ul className="cohort-find">
        {HEADLINES.map((h) => {
          const ok = found.includes(h);
          return <li key={h.id} className={ok ? "is-found" : ""}><span aria-hidden>{ok ? "✓" : "○"}</span> {h.text}<span className="sr-only">{ok ? " (found)" : " (not found yet)"}</span></li>;
        })}
      </ul>
      <div className="cohort-ctl">
        <Segments label="Who’s in it?" value={choice.who} onChange={(who) => set({ who })} options={[{ value: "all", label: "Everyone" }, { value: "self", label: "Self-serve only" }]} />
        <Segments label="Split by what?" value={choice.split} onChange={(split) => set({ split })} options={[{ value: "date", label: "Launch date" }, { value: "saw", label: "Saw the checklist" }]} />
        <Segments label="No week 4 yet?" value={choice.blanks} onChange={(blanks) => set({ blanks })} options={[{ value: "out", label: "Leave out" }, { value: "zero", label: "Count as gone" }]} />
      </div>
      <div className="cohort-stage">
        <div className="cohort-gs">
          <Dots name={choice.split === "date" ? "Created before Sep 14" : "Never saw the checklist"} g={before} />
          <Dots name={choice.split === "date" ? "Created since Sep 14" : "Saw the checklist"} g={after} />
        </div>
        <p className="cohort-key" aria-hidden><i className="is-in" /> stayed <i /> left {choice.blanks === "zero" && <><i className="is-blank" /> no week 4 yet</>}</p>
        <div className="cohort-scale" aria-hidden>
          {tried.map((c) => <i key={keyOf(c)} style={{ left: at(answer(c).diff) }} />)}
          <span className="cohort-zero" style={{ left: at(0) }}>0</span>
          <span className="cohort-end" style={{ left: at(-30) }}>−30</span>
          <span className="cohort-end" style={{ left: at(15) }}>+15</span>
          <b style={{ left: at(diff) }}>{points(diff)}</b>
        </div>
      </div>
      <p className="toy-say" role="status">
        Headline: <b>retention {diff < 0 ? "down" : "up"} {Math.abs(Math.round(diff))} points.</b> {HEADLINES[2].found(choice) && "This is the team’s definition. Report it with the account counts."}
      </p>
      {found.length === HEADLINES.length && (
        <p className="toy-win">You got a win, a flop and a shrug from the same rows. That’s why you ask for the definitions before you react to the number.</p>
      )}
    </Toy>
  );
}
