"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WEEKS, log, sampleSolved, week, type Item, type Mix } from "./sample-model";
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
  const risky = l.filter((w) => w.risky).length;
  const plain = l.filter((w) => w.plain).length;
  if (l.length < WEEKS) {
    const w = l[l.length - 1];
    if (w.risky && w.plain) return "You found both this week. Will that work every week? Play all ten to see.";
    if (w.risky) return "You found the risky mistake. The ordinary one slipped by.";
    if (w.plain) return "You found the ordinary mistake. The risky one slipped by.";
    return "You read ten messages, and both mistakes slipped by.";
  }
  if (sampleSolved(l)) return `You did it. You found the risky mistake every week, and the ordinary one in ${plain} of 10. The few you pick at random are how you find problems you didn't expect.`;
  if (mix === "risky") return "You found the risky mistake every week, but never the ordinary one. You only looked where you expected trouble.";
  return `You found the risky mistake in ${risky} of 10 weeks. In the other weeks, you missed a customer like Tidewater Yoga. What could you read first?`;
}

export function SampleToy() {
  const [mix, setMix] = useState<Mix>("random");
  const { t, play, jump } = usePlay(WEEKS, 5000, 1);
  const n = Math.max(1, Math.ceil(t));
  const items = week(n, mix);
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
          The agent sorts 25 messages a week, and you have time to read 10. Two of the 25 went to the wrong queue. One is risky, like a customer who&apos;s about to leave. The other looks ordinary.{" "}
          <b>Can you find the risky mistake every week for ten weeks, and still catch an ordinary one now and then?</b>
        </>
      }
      note="The numbers are invented. Real weeks won't have exactly two mistakes, and you won't see the ones you missed."
    >
      <Segments label="Read these ten" options={MIXES} value={mix} onChange={(v) => { setMix(v); jump(1); }} />
      <p className="toy-hint">{HOW[mix]}</p>
      <div className="smp" data-testid="sample" role="img" aria-label={`Week ${n}: 25 messages, 10 of them read.`}>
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
              {r.label}: found in <b className="num">{l.filter((w) => w[r.key]).length}</b> of <span className="num">{n}</span> {n === 1 ? "week" : "weeks"}
            </p>
            <ol aria-hidden>
              {Array.from({ length: WEEKS }, (_, i) => <li key={i} className={l[i] ? (l[i][r.key] ? "is-found" : "is-lost") : ""}>{l[i] ? (l[i][r.key] ? "✓" : "×") : ""}</li>)}
            </ol>
          </div>
        ))}
      </div>
      <div className="toy-row">
        <Button size="sm" onClick={play}>Play ten weeks</Button>
        <Button size="sm" variant="secondary" onClick={() => jump(n >= WEEKS ? 1 : n + 1)}>{n >= WEEKS ? "Back to week 1" : "Next week"}</Button>
        <span className="num text-dim">Week {n} of {WEEKS}</span>
      </div>
      <p className="toy-say" role="status">{settled ? message(l, mix) : ""}</p>
    </Toy>
  );
}
