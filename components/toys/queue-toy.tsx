"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DAY, queueAt, queueSolved, simulateQueue } from "./queue-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";

const clock = (t: number) => {
  const h = 9 + Math.floor(t / 60);
  return `${((h + 11) % 12) + 1}:${String(Math.floor(t % 60)).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

function message(s: ReturnType<typeof queueAt>, agents: number) {
  const n = s.shipped.length;
  if (queueSolved(s)) return "You did it. The small, easy-to-undo drafts skipped your review, so you had time to read the rest properly.";
  if (s.missed) return `${n} shipped, and ${s.missed} of them had a mistake you missed because you were reading too fast.`;
  if (s.waiting > 2)
    return agents >= 3
      ? `${n} shipped, ${s.waiting} waiting. You can't read any more than this in a day, so extra drafts just wait. What else could you change?`
      : `${n} shipped, ${s.waiting} waiting. Try one more agent and watch which number moves.`;
  return `${n} shipped, ${s.waiting} waiting. You're keeping up. Now try to reach 30.`;
}

export function QueueToy() {
  const [agents, setAgents] = useState(1);
  const [minutes, setMinutes] = useState(20);
  const [light, setLight] = useState(false);
  const { t, play, jump } = usePlay(DAY, 6000, DAY);
  const s = queueAt(simulateQueue(agents, minutes, light), t);
  const over = t >= DAY;

  return (
    <Toy
      title="Where does the work pile up?"
      goal={
        <>
          AI agents write drafts, and you check each one before it goes to customers (ships). It&apos;s 9 am. You&apos;re the only reviewer, and each agent finishes a draft every 30 minutes.{" "}
          <b>Can you ship 30 drafts by 5 pm, with 2 or fewer waiting and no mistakes getting past you?</b>
        </>
      }
      note="The numbers are invented to show the pattern."
    >
      <div className="toy-ctl">
        <label>
          <span className="toy-lab">
            Agents running <b className="num">{agents}</b>
          </span>
          <input type="range" min={1} max={8} value={agents} onChange={(e) => { setAgents(+e.target.value); jump(DAY); }} />
        </label>
        <label>
          <span className="toy-lab">
            Minutes you spend on each draft <b className="num">{minutes}</b>
          </span>
          <input type="range" min={5} max={30} step={5} value={minutes} onChange={(e) => { setMinutes(+e.target.value); jump(DAY); }} />
        </label>
      </div>
      <label className="toy-tick">
        <input type="checkbox" checked={light} onChange={(e) => { setLight(e.target.checked); jump(DAY); }} />
        <span>Let small, easy-to-undo drafts go out without your review (about half of all drafts)</span>
      </label>
      <div className="toy-cols">
        <div className="toy-col">
          <h4>Waiting for you</h4>
          <p className="toy-n" data-testid="waiting">{s.waiting}</p>
          <div className="toy-sq" aria-hidden>
            {Array.from({ length: s.waiting }, (_, i) => <i key={i} />)}
          </div>
        </div>
        <div className="toy-col">
          <h4>Shipped</h4>
          <p className="toy-n" data-testid="shipped">{s.shipped.length}</p>
          <div className="toy-sq is-done" aria-hidden>
            {s.shipped.map((d, i) => <i key={i} className={d.missed ? "is-bad" : d.skipped ? "is-light" : ""} />)}
          </div>
        </div>
      </div>
      <p className="toy-key" aria-hidden>
        <span className="toy-sq is-done"><i /></span> you read it
        <span className="toy-sq is-done"><i className="is-light" /></span> went out without you
        <span className="toy-sq is-done"><i className="is-bad" /></span> has a mistake
      </p>
      <div className="toy-row">
        <Button size="sm" onClick={play}>Play the day</Button>
        <span className="num text-dim">{clock(t)}</span>
      </div>
      <p className="toy-say" role="status">{over ? message(s, agents) : ""}</p>
    </Toy>
  );
}
