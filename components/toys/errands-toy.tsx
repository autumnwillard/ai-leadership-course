"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { motionOK } from "@/lib/prefs";
import { ALL_HERE, clock, conversation, did, ending, JOBS, NOON, pages, reasons, slots, spare, TALK, wins, wrong, type JobId, type Plan, type Slot } from "./errands-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./errands.css";

const ICON: Record<JobId, HoloIconName> = { invite: "plug", tickets: "folder", calls: "speech", opening: "person", rivals: "search", check: "note" };
const WHERE = [
  { value: "here", label: "Here" },
  { value: "subagent", label: "New subagent" },
  { value: "fork", label: "Fork" },
] as const;
/** One bar in a pile is up to ten pages. */
const Bars = ({ n }: { n: number }) => Array.from({ length: Math.ceil(n / 10) }, (_, i) => <i key={i} />);

export function ErrandsToy() {
  const [plan, setPlan] = useState<Plan>(ALL_HERE);
  const [ran, setRan] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const tank = useRef<HTMLDivElement>(null);
  const slips = useRef<Partial<Record<JobId, HTMLElement | null>>>({});

  const end = ending(plan);
  const { t, play, jump } = usePlay(end, end * 560, 0);
  const running = ran && t < end;
  const over = ran && !running;
  const now = ran ? t : 0;
  const all = slots(plan);
  const sent = all.filter((s) => s.where !== "here");
  const load = conversation(plan, now);
  const landed = ran ? sent.filter((s) => t >= s.end).map((s) => s.id).join(" ") : "";
  const win = over && wins(plan);
  const extra = spare(plan);

  // A finished report flies from its card to the conversation.
  const flown = useRef("");
  useEffect(() => {
    const before = flown.current.split(" ");
    flown.current = landed;
    if (!landed || !motionOK() || !tank.current) return;
    const to = tank.current.getBoundingClientRect();
    for (const id of landed.split(" ").filter((x) => !before.includes(x))) {
      const slip = slips.current[id as JobId];
      if (!slip) continue;
      const from = slip.getBoundingClientRect();
      const move = `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px)`;
      slip.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: move, offset: 0.8 }, { opacity: 0, transform: `${move} scale(0.4)` }], { duration: 900, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
    }
  }, [landed]);

  function press() {
    if (running) return jump(end);
    if (over) {
      setRan(false);
      return jump(0);
    }
    setRan(true);
    play();
  }
  // The cards get shorter when the work starts, so bring the top back into view.
  useEffect(() => {
    if (ran && stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: "start" });
  }, [ran]);

  return (
    <Toy
      title="Get ready in fifteen minutes"
      goal={
        <>
          It&apos;s 11:45. For each job, choose who does it. Your agent does its own jobs <b>here</b>, one at a time, in this order. A <b>new subagent</b> only gets a short message about the job, and a <b>fork</b> starts with your whole conversation. Those all work at once. <b>Can you have all six jobs done properly by noon?</b>
        </>
      }
      note="The case and the times are made up, and real ones vary. Here, your agent keeps its message to a new subagent short. A fuller one would have prevented some of the mistakes."
    >
      <div ref={stage} className="toy-errands" data-ran={ran || undefined}>
        <div className="toy-errands-talk">
          <h4>
            <HoloIcon name="agent" /> Your conversation
          </h4>
          <p className="toy-errands-clock">
            <span className="sr-only">Time: </span>
            {clock(now)}
          </p>
          <div ref={tank} className="toy-errands-tank" aria-hidden="true">
            {load.map((l) => (
              <span key={l.id} data-kind={l.kind}>
                <Bars n={l.pages} />
              </span>
            ))}
          </div>
          <p className="toy-errands-count">
            <b>{pages(plan, now)}</b> pages
          </p>
          <ul className="toy-errands-key">
            <li data-kind="talk">This morning&apos;s talk</li>
            <li data-kind="read">Work done here</li>
            <li data-kind="report">Reports</li>
            <li data-kind="away">Read somewhere else</li>
          </ul>
        </div>

        <ol className="toy-errands-jobs">
          {all.map((s, i) => (
            <li key={s.id} data-where={s.where} data-state={ran ? state(s, t, over) : "plan"}>
              <HoloIcon name={ICON[s.id]} />
              {ran ? (
                <div className="toy-errands-run">
                  <h5>
                    {i + 1}. {s.name}
                  </h5>
                  <p>{says(s, t, over)}</p>
                  <div className="toy-errands-bar" aria-hidden="true">
                    <i style={{ transform: `scaleX(${did(s, t)})` }} />
                  </div>
                  {s.where !== "here" && (
                    <>
                      <div className="toy-errands-pile" aria-hidden="true">
                        {s.where === "fork" && <span data-kind="talk"><Bars n={TALK} /></span>}
                        <Bars n={s.pages * did(s, t)} />
                      </div>
                      <span ref={(el) => { slips.current[s.id] = el; }} className="toy-errands-slip" data-bad={!!wrong(s) || undefined} aria-hidden="true">
                        Report
                      </span>
                    </>
                  )}
                </div>
              ) : (
                <Segments
                  label={
                    <>
                      <b>
                        {i + 1}. {s.name}
                      </b>{" "}
                      <small>about {s.mins} min</small> <span>{s.text}</span>
                    </>
                  }
                  options={WHERE}
                  value={s.where}
                  onChange={(v) => setPlan({ ...plan, [s.id]: v })}
                />
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={press}>
          {running ? "Skip to the end" : over ? (win ? "Try another plan" : "Change the plan") : "Start the clock"}
        </button>
        <p className="toy-errands-cost">
          {sent.length === 0 ? "Nothing sent, so no extra usage." : `${count(sent)}, and ${sent.length === 1 ? "it uses" : "each uses"} some of your allowance.`}
        </p>
      </div>
      <div role="status" className="toy-errands-end" data-tone={over ? (win ? "teal" : "amber") : undefined}>
        {over &&
          (win ? (
            <p>
              <b>All six were done by {clock(end)}.</b> The fork picked clinics by rules that only your conversation had. The last check found a mistake, because that subagent hadn&apos;t helped to write the plan. And you had your agent to yourself for the opening. What you sent away read {sent.reduce((n, s) => n + s.pages, 0).toLocaleString("en-US")} pages, and {sent.length} short reports came back.
              {extra.length > 0 && <> You could have spent less, though. {extra.length === 1 ? "One fork" : `${extra.length} forks`} did a job that didn&apos;t need your conversation ({extra.map((s) => s.name).join(", ")}), and carried it along anyway.</>}
            </p>
          ) : (
            <>
              <p>
                <b>{JOBS.length - all.filter(wrong).length} of the 6 jobs were done properly by {end < NOON ? clock(end) : "noon"}.</b>
              </p>
              <ul>
                {reasons(plan).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          ))}
      </div>
    </Toy>
  );
}

function count(sent: Slot[]) {
  const forks = sent.filter((s) => s.where === "fork").length;
  const fresh = sent.length - forks;
  return [fresh && `${fresh} new subagent${fresh === 1 ? "" : "s"}`, forks && `${forks} fork${forks === 1 ? "" : "s"}`].filter(Boolean).join(" and ");
}

function state(s: Slot, t: number, over: boolean) {
  if (t >= s.end) return wrong(s) ? "bad" : "done";
  if (over) return "bad";
  return s.where !== "here" || t >= s.start ? "on" : "wait";
}

/** The line under a job's name while the clock runs, and after it. */
function says(s: Slot, t: number, over: boolean) {
  if (t >= s.end || over) {
    const tag = wrong(s);
    return (
      <>
        <b>
          <span aria-hidden="true">{tag ? "✗ " : "✓ "}</span>
          {tag ?? `Done at ${clock(s.end)}`}
        </b>
        {t >= s.end && ` ${s.flaws[s.where]?.got ?? s.got}`}
      </>
    );
  }
  if (s.where === "fork") return "The fork is working";
  if (s.where === "subagent") return t < s.start ? "The subagent is getting started" : "The subagent is working";
  return t >= s.start ? "Your agent is on this" : "Waiting for your agent";
}
