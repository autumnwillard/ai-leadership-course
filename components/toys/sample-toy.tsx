"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DAYS, day, log, sampleSolved, type Item, type Mix } from "./sample-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/p12.css";

const MIXES = [
  { value: "random", label: "Any ten" },
  { value: "risky", label: "Risky only" },
  { value: "mixed", label: "A mix" },
] as const;
const HOW: Record<Mix, string> = {
  random: "Ten picked at random from all 25.",
  risky: "All five risky messages, plus all five the agent wasn't sure about.",
  mixed: "All five risky messages, two the agent wasn't sure about, and three ordinary ones at random.",
};
const MARK = { risky: "!", unsure: "?", plain: "" };

const cls = (x: Item) => (x.wrong ? (x.read ? "is-found" : "is-lost") : x.read ? "is-read" : "");

function message(l: ReturnType<typeof log>, mix: Mix) {
  const risky = l.filter((d) => d.risky).length;
  const plain = l.filter((d) => d.plain).length;
  if (l.length < DAYS) {
    const d = l[l.length - 1];
    if (d.risky && d.plain) return "You found both today. Will that work every day? Play all ten to see.";
    if (d.risky) return "You found the risky mistake. The ordinary one slipped by.";
    if (d.plain) return "You found the ordinary mistake. The risky one slipped by.";
    return "You read ten messages, and both mistakes slipped by.";
  }
  if (sampleSolved(l)) return `You did it. You found the risky mistake every day, and the ordinary one on ${plain} of 10. The few you pick at random are how you find problems you didn't expect.`;
  if (mix === "risky") return "You found the risky mistake every day, but never the ordinary one. You only looked where you expected trouble.";
  return `You found the risky mistake on ${risky} of 10 days. On the other days, you missed a customer like Tidewater Yoga. What could you read first?`;
}

export function SampleToy() {
  const [mix, setMix] = useState<Mix>("random");
  const { t, play, jump } = usePlay(DAYS, 5000, 1);
  const n = Math.max(1, Math.ceil(t));
  const items = day(n, mix);
  const l = log(mix, n);
  const settled = t === Math.floor(t);
  const rows = [
    { key: "risky", label: "Risky mistake" },
    { key: "plain", label: "Ordinary mistake" },
  ] as const;
  return (
    <Toy
      title="Which ten do you read?"
      goal={
        <>
          The agent sorts 25 messages a day, and you have time to read 10. Two of the 25 went to the wrong queue. One is risky, like a customer who&apos;s about to leave. The other looks ordinary.{" "}
          <b>Can you find the risky mistake every day for ten days, and still catch an ordinary one now and then?</b>
        </>
      }
      note="The numbers are invented. A real agent shouldn't get this many wrong every day, and you won't see the mistakes you missed."
    >
      <Segments label="Read these ten" options={MIXES} value={mix} onChange={(v) => { setMix(v); jump(1); }} />
      <p className="toy-hint">{HOW[mix]}</p>
      <div className="smp" data-testid="sample" role="img" aria-label={`Day ${n}: 25 messages, 10 of them read.`}>
        {items.map((x, i) => <i key={i} className={cls(x)}>{MARK[x.kind]}</i>)}
      </div>
      <div className="smp-key" aria-hidden>
        <span><i>!</i> risky</span>
        <span><i>?</i> agent not sure</span>
        <span><i className="is-read" /> you read it</span>
        <span><i className="is-found" /> mistake found</span>
        <span><i className="is-lost" /> mistake missed</span>
      </div>
      <div className="smp-log">
        {rows.map((r) => (
          <div key={r.key}>
            <p>
              {r.label}: found on <b className="num">{l.filter((d) => d[r.key]).length}</b> of <span className="num">{n}</span> {n === 1 ? "day" : "days"}
            </p>
            <ol aria-hidden>
              {Array.from({ length: DAYS }, (_, i) => <li key={i} className={l[i] ? (l[i][r.key] ? "is-found" : "is-lost") : ""}>{l[i] ? (l[i][r.key] ? "✓" : "×") : ""}</li>)}
            </ol>
          </div>
        ))}
      </div>
      <div className="toy-row">
        <Button size="sm" onClick={play}>Play ten days</Button>
        <Button size="sm" variant="secondary" onClick={() => jump(n >= DAYS ? 1 : n + 1)}>{n >= DAYS ? "Back to day 1" : "Next day"}</Button>
        <span className="num text-dim">Day {n} of {DAYS}</span>
      </div>
      <p className="toy-say" role="status">{settled ? message(l, mix) : ""}</p>
    </Toy>
  );
}
