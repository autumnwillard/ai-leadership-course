"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { asked, CHOICES, IDEAS, quarter, ROOM, WEEKS, weeksOf, type End, type Idea, type Plan } from "./legalplan-model";
import { Segments, Toy } from "./toy";
import "./legalplan.css";

/** Amara at a desk, with one sheet of paper for each idea you send. */
function Amara({ papers }: { papers: number }) {
  return (
    <svg viewBox="0 0 170 112" className="lplan-amara" aria-hidden="true">
      <path className="q" d="M10 14h34v44H10zM10 28h34M10 43h34M17 14v14M24 14v14M31 28v15M20 43v15" />
      <path className="b" d="M50 96c1-20 14-28 36-28s35 8 36 28" />
      <path d="M74 69l12 14 12-14M86 83v12" />
      <path className="b" d="M67 40c0-27 38-27 38 0v8c0 26-38 26-38 0z" />
      <path className="h" d="M65 44c-9-4-9-15-2-19 1-12 14-17 23-14 9-3 22 2 23 14 7 4 7 15-2 19-1-9-6-14-13-15-8 4-17 4-22 1-4 3-6 8-7 14z" />
      <path d="M77 43v2M95 43v2M80 55q6 4 12 0" />
      <path d="M4 97h162" />
      {Array.from({ length: papers }, (_, i) => (
        <path key={i} className={i < ROOM ? "p" : "p over"} d={`M${128 + (i % 2) * 3} ${89 - i * 9}h30v6h-30z`} />
      ))}
    </svg>
  );
}

function Weeks({ idea, plan, end }: { idea: Idea; plan: Partial<Plan>; end: boolean }) {
  const choice = plan[idea.id];
  if (!choice) return <p className="lplan-when">Not decided yet</p>;
  const { begin, ready } = weeksOf(idea, choice, asked(plan).length);
  const { week } = idea.then[choice];
  const kind = (w: number) => (w < begin ? "wait" : w <= ready ? "work" : end && week && w > week ? "off" : end && week === w ? "stop" : "out");
  return (
    <>
      <div className="lplan-weeks" aria-hidden="true">
        {Array.from({ length: WEEKS }, (_, i) => <i key={i} data-k={kind(i + 1)}>{kind(i + 1) === "stop" && "✕"}</i>)}
      </div>
      <p className="lplan-when">{end && week ? `Ready in week ${ready}, stopped in week ${week}` : `${choice === "ask" ? `Starts in week ${begin}, after Amara answers. ` : ""}Ready in week ${ready}`}</p>
    </>
  );
}

const TONE = { ok: "teal", slow: "amber", pulled: "red" };
const SAID = { ok: "✓ It worked.", slow: "! It could have just started.", pulled: "✕ You had to stop." };

export function LegalPlanToy() {
  const [plan, setPlan] = useState<Partial<Plan>>({});
  const [end, setEnd] = useState<End | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const n = asked(plan).length;
  const left = IDEAS.filter((i) => !plan[i.id]).length;

  // The choices disappear when the quarter runs, so focus moves to the heading above the results.
  function go(next: End | null) {
    flushSync(() => setEnd(next));
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "start" });
  }

  return (
    <Toy
      title="Seven ideas, and an hour with a lawyer"
      goal={<>For each idea, you can start it as planned, make one suggested change, or ask Amara before anybody builds it. Amara has time to answer <b>three ideas</b> before Friday. <b>Can you get through the quarter without having to stop anything, or holding up work that was fine?</b></>}
      note="Larkspur, the ideas and everything that happens to them are invented. Real answers depend on where you are and what your contracts say."
    >
      <div className="lplan">
        <h4 ref={head} tabIndex={-1}>{end ? "Thirteen weeks later" : "Next quarter's ideas"}</h4>
        {end && (
          <div role="status" className="lplan-end" data-tone={end.good ? "teal" : end.id === "pulled" ? "red" : "amber"}>
            <p className="lplan-title"><span aria-hidden="true">{end.good ? "✓ " : "! "}</span>{end.title}</p>
            <p>{end.text}</p>
            {end.cost && <p><b>What it cost:</b> {end.cost}</p>}
          </div>
        )}
        <p className="lplan-key" aria-hidden="true">
          <span><i data-k="wait" />Waiting for an answer</span><span><i data-k="work" />Being built</span><span><i data-k="out" />In use</span>{end && <span><i data-k="stop">✕</i>Stopped</span>}
        </p>
        <ol className="lplan-ideas">
          {IDEAS.map((i) => {
            const choice = plan[i.id];
            const then = choice && i.then[choice];
            return (
              <li key={i.id} data-tone={end && then ? TONE[then.state] : undefined}>
                <div>
                  <h5>{i.name}</h5>
                  <p>{i.what}</p>
                </div>
                <div>
                  {end && then ? (
                    <p className="lplan-did"><b>You chose:</b> {CHOICES.find((c) => c.value === choice)!.label.toLowerCase().replace("amara", "Amara")}{choice === "change" && <>. {i.instead}</>}</p>
                  ) : (
                    <Segments label={<span className="sr-only">{i.name}</span>} options={CHOICES} value={choice as "start"} onChange={(v) => setPlan({ ...plan, [i.id]: v })} />
                  )}
                  {!end && choice === "change" && <p className="lplan-instead"><b>The change:</b> {i.instead}</p>}
                  <Weeks idea={i} plan={plan} end={!!end} />
                </div>
                {end && then && <p className="lplan-then"><b>{SAID[then.state]}</b> {then.text}</p>}
              </li>
            );
          })}
        </ol>
        {!end && (
          <div className="lplan-foot">
            <Amara papers={n} />
            <div>
              <p role="status" data-over={n > ROOM || undefined}>
                <b>For Amara: {n} {n === 1 ? "idea" : "ideas"}.</b> {n > ROOM ? `That's more than three, so all of the answers would come in week 6.` : "Amara can answer three before Friday."}
                {left > 0 && ` You still have ${left} to decide.`}
              </p>
              <Button size="sm" disabled={left > 0} onClick={() => go(quarter(plan as Plan))}>Run the quarter</Button>
            </div>
          </div>
        )}
        {end && (
          <div className="toy-row">
            <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={() => go(null)}>Change the plan</Button>
            <Button size="sm" variant="ghost" onClick={() => { setPlan({}); go(null); }}>Start over</Button>
          </div>
        )}
      </div>
    </Toy>
  );
}
