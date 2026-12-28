"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { assign, broken, clock, closing, DEADLINE, disagree, ENDS, HOURS, isClash, JOBS, moveUp, papers, slots, type JobId, type Plan } from "./lanes-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./lanes.css";

const ICON: Record<JobId, HoloIconName> = { map: "search", booths: "note", raffle: "code", parking: "code", poster: "flag", letter: "send" };
const name = (id: JobId) => JOBS.find((j) => j.id === id)!.name;
type Phase = "plan" | "run" | "read" | "printed";
type Pick = { poster?: number; letter?: number };

export function LanesToy() {
  const [plan, setPlan] = useState<Plan>([[], []]);
  const [phase, setPhase] = useState<Phase>("plan");
  const [pick, setPick] = useState<Pick>({});
  const [found, setFound] = useState(false); // has ever picked out the two lines that disagree
  const [nudge, setNudge] = useState("");
  const planHead = useRef<HTMLHeadingElement>(null);
  const readHead = useRef<HTMLHeadingElement>(null);
  const blocks = useRef<Partial<Record<JobId, HTMLButtonElement | null>>>({});
  const moved = useRef<JobId | null>(null);

  const all = slots(plan);
  const placed = all.length;
  const end = Math.max(0, ...all.map((s) => s.end));
  const height = Math.max(DEADLINE + 10, end);
  const { t, play, jump } = usePlay(end, end * 60, 0);
  const running = phase === "run" && t < end;
  const ran = phase !== "plan" && !running;
  const bad = ran ? broken(plan) : [];
  const reading = phase === "read" || phase === "printed";
  const { poster, letter } = pick;
  const both = poster !== undefined && letter !== undefined;
  const clash = both && isClash(plan, poster, letter);
  const won = phase === "printed" && !disagree(plan);

  // Reordering moves the block in the page, and some browsers drop its focus.
  useEffect(() => {
    if (phase === "read") readHead.current?.focus();
  }, [phase]);
  useEffect(() => {
    if (moved.current) blocks.current[moved.current]?.focus({ preventScroll: true });
    moved.current = null;
  }, [plan]);

  function change(next: Plan) {
    setPlan(next);
    setPhase("plan");
    setPick({});
    setNudge("");
    jump(0);
  }
  function main() {
    if (running) return jump(end);
    if (ran && !bad.length) return setPhase("read");
    if (placed < JOBS.length) return setNudge(`${JOBS.length - placed === 1 ? "One job still needs" : `${JOBS.length - placed} jobs still need`} an agent.`);
    setNudge("");
    setPhase("run");
    play();
  }
  function choose(paper: keyof Pick, i: number) {
    if (phase === "printed") return;
    const next = { ...pick, [paper]: pick[paper] === i ? undefined : i };
    setPick(next);
    if (next.poster !== undefined && next.letter !== undefined && isClash(plan, next.poster, next.letter)) setFound(true);
  }
  function print() {
    setPick({});
    setPhase("printed");
  }

  let say: ReactNode = nudge;
  let tone = "";
  if (ran && phase === "run") {
    tone = bad.length ? "red" : "cyan";
    say = bad.length ? (
      <>
        <b>{bad.length === 1 ? "One thing went wrong." : `${bad.length} things went wrong.`}</b>
        <span className="toy-lanes-bad">{bad.map((b) => <span key={b.id + b.tag}><b>{b.tag}:</b> {b.text}</span>)}</span>
        Move the jobs around and run them again.
      </>
    ) : (
      <><b>All six are finished, and nothing is missing.</b> You have ten minutes left. The poster and the letter go out tonight, so read those two before you send them.</>
    );
  } else if (phase === "read" && clash) {
    tone = "amber";
    say = <><b>You found it.</b> The volunteers would take the booths down at 3 pm, while families are still arriving. You never told either agent when the fair ends, so each one picked a time, and neither could see the other&apos;s. If one starts after the other has finished, it can read the time that&apos;s already there.</>;
  } else if (phase === "read" && both) say = <>Both of those can be true at the same time.</>;
  else if (won) {
    tone = "teal";
    say = (
      <>
        <b>Everything is right, and it&apos;s on time.</b> The two agents worked at the same time, but never on two jobs that share something. The poster and the letter both say the fair ends at {closing(plan).poster}, because the second agent could read what the first one wrote. You could also have told both agents the time yourself before they started.
        {!found && <> To see what you avoided, run the poster and the letter at the same time.</>}
      </>
    );
  } else if (phase === "printed") {
    tone = "red";
    say = <><b>You sent two different closing times.</b> The poster says 4 pm and the letter says 3 pm. At 3, the volunteers start taking the booths down while families are still arriving. Change the plan so that the second agent can see what the first one wrote.</>;
  }

  const foot = (
    <>
      <div role="status" className="toy-lanes-say" data-tone={tone}>{say && <p>{say}</p>}</div>
      <div className="toy-row">
        {!reading && (
          <button type="button" className={buttonClass("primary", "sm")} onClick={main}>
            {running ? "Skip to the end" : ran && !bad.length ? "Read the poster and the letter" : ran ? "Run them again" : "Run both agents"}
          </button>
        )}
        {phase === "read" && <button type="button" className={buttonClass(clash ? "ghost" : "primary", "sm")} onClick={print}>They agree, so send both</button>}
        {reading && (
          <button type="button" className={buttonClass(clash || (phase === "printed" && !won) ? "primary" : "ghost", "sm")} onClick={() => { change(plan); planHead.current?.focus(); }}>
            Change the plan
          </button>
        )}
      </div>
    </>
  );

  return (
    <Toy
      title="Plan the school fair"
      goal={
        <>
          An agent reads the folder when it starts a job, and saves its work when it finishes. In between, it can&apos;t see what the other agent is doing. Share out the jobs and run them. <b>Can you have all six finished by 4:50, with no mistakes in them?</b>
        </>
      }
      note="The fair and the times are made up. Real agents often finish jobs like these in a few minutes."
    >
      <div className="toy-lanes">
        <ul className="toy-lanes-jobs" aria-label="Jobs">
          {JOBS.map((j) => (
            <li key={j.id} className={plan.flat().includes(j.id) ? "is-in" : ""}>
              <HoloIcon name={ICON[j.id]} />
              <p>
                <b>{j.name}</b> <span className="num">{j.mins} min</span>
                <small>{j.text}</small>
              </p>
              <div>
                {[0, 1].map((a) => (
                  <button key={a} type="button" aria-pressed={plan[a].includes(j.id)} disabled={running} onClick={() => change(assign(plan, j.id, a))}>
                    Agent {a + 1}
                    <span className="sr-only"> for {j.name}</span>
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <div className="toy-lanes-plan">
          <h4 ref={planHead} tabIndex={-1}>The plan</h4>
          <p className="toy-hint">Press a job here to move it earlier.</p>
          <div className="toy-lanes-cal" style={{ "--tens": height / 10 } as CSSProperties}>
            <div className="toy-lanes-axis" aria-hidden="true">
              {Array.from({ length: height / 10 }, (_, i) => <span key={i}>{clock(i * 10)}</span>)}
            </div>
            {plan.map((ids, a) => (
              <div key={a} className="toy-lanes-lane">
                <h5><HoloIcon name="agent" /> Agent {a + 1}</h5>
                <ol aria-label={`Agent ${a + 1}'s jobs`}>
                  {ids.map((id) => {
                    const s = all.find((x) => x.id === id)!;
                    const b = bad.find((x) => x.id === id);
                    const state = b ? "bad" : phase === "plan" ? "" : t >= s.end ? "done" : t > s.start ? "on" : "";
                    return (
                      <li key={id} style={{ "--len": (s.end - s.start) / 10, "--did": Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start))) } as CSSProperties} data-state={state}>
                        <button
                          type="button"
                          ref={(el) => { blocks.current[id] = el; }}
                          disabled={running}
                          onClick={() => { moved.current = id; change(moveUp(plan, id)); }}
                        >
                          <b>{name(id)}<span className="sr-only"> {clock(s.start)} to {clock(s.end)}. Move earlier.</span></b>
                          {b ? <em><span aria-hidden="true">✗</span> {b.tag}</em> : state === "done" && <em aria-hidden="true">✓</em>}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
            <p className="toy-lanes-due"><span>Finish by 4:50</span></p>
            {running && <i className="toy-lanes-now" style={{ "--at": t / 10 } as CSSProperties} aria-hidden="true" />}
          </div>
          {!reading && foot}
        </div>
      </div>

      {reading && (
        <div className="toy-lanes-read">
          <h4 ref={readHead} tabIndex={-1}>Do they agree?</h4>
          <p className="toy-hint">If two lines can&apos;t both be true, pick one from each side. If you don&apos;t find any, send them.</p>
          <div>
            {(["poster", "letter"] as const).map((paper) => (
              <div key={paper} className={`toy-lanes-paper is-${paper}`} role="group" aria-label={paper === "poster" ? "Poster" : "Volunteer letter"}>
                <h5>{paper === "poster" ? "Poster" : "Volunteer letter"}</h5>
                {papers(plan)[paper].map((line, i) => {
                  const shown = phase === "printed" && !won && i === (paper === "poster" ? HOURS : ENDS);
                  return (
                    <button key={i} type="button" aria-pressed={pick[paper] === i} data-clash={shown || (clash && pick[paper] === i) || undefined} onClick={() => choose(paper, i)}>
                      {line}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {reading && foot}
    </Toy>
  );
}
