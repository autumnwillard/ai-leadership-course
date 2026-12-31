"use client";

import { useState } from "react";
import { HoloIcon } from "@/components/visuals/icons";
import { PEOPLE, score, stays, type Answer, type Leave, type Person } from "./apart-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./apart.css";

const ANSWERS: { id: Answer; label: string; good?: true; text: string }[] = [
  { id: "kite", label: "Pay for Kite", text: "The lead came from Joss, and from small jobs that both agents always got right. On bigger jobs, 5 of Kite's 9 held and 10 of Wren's 18, which is 56% for both. You'd pay for a difference that this test doesn't show." },
  { id: "wren", label: "Pay for Wren", text: "Taking Kite's lead away doesn't give Wren one. On bigger jobs, 5 of Kite's 9 held and 10 of Wren's 18. That's 56% for both." },
  { id: "even", label: "This doesn't show which is better", good: true, text: "On bigger jobs, 56% held for both. There could still be a difference that 27 jobs are too few to show. Your friend can run a fairer test, or choose on price." },
];

export function ApartToy() {
  const [leave, setLeave] = useState<Leave>({ joss: false, tiny: false });
  const [answer, setAnswer] = useState<Answer | null>(null);
  const said = ANSWERS.find((a) => a.id === answer);
  const flip = (key: keyof Leave) => setLeave({ ...leave, [key]: !leave[key] });

  return (
    <Toy
      title="Take the result apart"
      goal={<>Each square is a job, and each row is a person. Leave some of the work out and watch the two scores. <b>Then decide what to tell your friend.</b></>}
      note="These people and numbers are made up."
    >
      <div className="apart-tools">
        <label className="toy-tick"><input type="checkbox" checked={leave.joss} onChange={() => flip("joss")} /> Leave out Joss, who asked for Kite</label>
        <label className="toy-tick"><input type="checkbox" checked={leave.tiny} onChange={() => flip("tiny")} /> Leave out jobs that take under an hour</label>
      </div>
      <div className="apart-two">
        {(["Kite", "Wren"] as const).map((agent) => <Panel key={agent} agent={agent} leave={leave} />)}
      </div>
      <p className="apart-key" aria-hidden="true"><span><i data-tiny>✓</i> under an hour</span><span><i>✓</i> bigger, and it held</span><span><i data-back>↩</i> came back within a week</span></p>
      <div className="apart-ask" role="group" aria-label="What do you tell your friend?">
        <b>What do you tell your friend?</b>
        <div className="toy-slots">
          {ANSWERS.map((a) => <button key={a.id} type="button" aria-pressed={answer === a.id} onClick={() => setAnswer(a.id)}>{a.label}</button>)}
        </div>
      </div>
      <div role="status" className="toy-say">{said && <p className="apart-out" data-good={said.good}>{said.text}</p>}</div>
    </Toy>
  );
}

function Panel({ agent, leave }: { agent: Person["agent"]; leave: Leave }) {
  const s = score(agent, leave);
  return (
    <div className="apart-panel">
      <p className="apart-name"><HoloIcon name="agent" /> {agent}</p>
      <p className="apart-n"><b>{s.percent}%</b> held: {s.held} of {s.of} jobs</p>
      <div className="apart-bar" aria-hidden="true"><i style={{ width: `${s.percent}%` }} /></div>
      <ul>
        {PEOPLE.filter((p) => p.agent === agent).map((p) => (
          <li key={p.name}>
            <span>{p.name}<span className="sr-only">: {p.jobs.filter((j) => j.tiny).length} jobs under an hour, all held. {p.jobs.filter((j) => !j.tiny && j.held).length} bigger jobs held and {p.jobs.filter((j) => !j.held).length} came back.</span></span>
            <span aria-hidden="true">{p.jobs.map((j, i) => <i key={i} data-tiny={j.tiny || undefined} data-back={!j.held || undefined} data-out={!stays(p, j, leave) || undefined}>{j.held ? "✓" : "↩"}</i>)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
