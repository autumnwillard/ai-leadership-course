"use client";

import { useState } from "react";
import { CircleCheck, MessageSquareWarning } from "lucide-react";
import { comments, type Rough, type Said } from "./p34-model";
import { Segments, Toy } from "./toy";
import "./p34.css";

const ABOUT: Record<Said["about"], string> = {
  question: "About the warning",
  looks: "About the looks",
  launch: "About whether it's finished",
  lost: "Missed the warning",
};

function message(r: Rough, n: number) {
  if (n === 3) return "All three are talking about your question. The only finished thing on the screen is the part you're testing.";
  if (r.words === "vague") return `${n} of 3. Nobody can react to a warning that isn't there yet.`;
  if (r.rest === "finished") return `${n} of 3. It looks finished, so people are polite about it, or talk about the colors.`;
  return `${n} of 3. They can't tell what they're looking at.`;
}

/** P3.1: make a prototype rough in the right places, and watch what testers talk about. */
export function RoughToy() {
  const [r, setR] = useState<Rough>({ words: "vague", rest: "finished", label: "off" });
  const said = comments(r);
  const n = said.filter((s) => s.about === "question").length;
  return (
    <Toy
      title="How rough should it be?"
      goal={
        <>
          You&apos;re testing one thing: do clients understand that a late move needs the office&apos;s approval? The agent&apos;s first version is below. <b>Change it until all three testers talk about the warning.</b>
        </>
      }
      note="The testers and their comments are made up."
    >
      <div className="toy-notes">
        <Segments label="The warning" value={r.words} onChange={(words) => setR({ ...r, words })} options={[{ value: "vague", label: "Agent's words" }, { value: "real", label: "Your real words" }]} />
        <Segments label="Everything else" value={r.rest} onChange={(rest) => setR({ ...r, rest })} options={[{ value: "finished", label: "Finished" }, { value: "grey", label: "Grey boxes" }]} />
        <Segments label="A “draft” label" value={r.label} onChange={(label) => setR({ ...r, label })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
      </div>
      <div className="rough">
        <div className="rough-phone" data-rest={r.rest}>
          {r.label === "on" && <p className="rough-draft">Draft. Nothing is saved.</p>}
          <div className="rough-top" aria-hidden="true"><i /><span /></div>
          <div className="rough-card" aria-hidden="true"><span /><span /></div>
          <p className="rough-warn" data-words={r.words}>
            {r.words === "real" ? <><b>Not moved yet.</b> The office has to approve it first.</> : <>Request received!</>}
          </p>
          <div className="rough-btn" aria-hidden="true"><span /></div>
        </div>
        <ul className="rough-said">
          {said.map((s, i) => (
            <li key={i} className={s.about === "question" ? "is-ok" : ""}>
              <p>{s.text}</p>
              <b>
                {s.about === "question" ? <CircleCheck aria-hidden /> : <MessageSquareWarning aria-hidden />}
                {ABOUT[s.about]}
              </b>
            </li>
          ))}
        </ul>
      </div>
      <p className="toy-say" role="status">{message(r, n)}</p>
    </Toy>
  );
}
