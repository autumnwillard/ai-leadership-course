"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { JOBS, PLACES, send, type Place, type Result } from "./sortdata-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./sortdata.css";

const ICON: Record<Place, HoloIconName> = { any: "speech", approved: "lock", ask: "person" };
const SAYS: Record<Result["kind"], string> = { done: "✓ Done.", broken: "✕ It can't do the job.", out: "✕ Something went out that shouldn't have.", late: "✕ Safe, but too late." };

export function SortdataToy() {
  const [at, setAt] = useState(0);
  const [out, setOut] = useState<Record<string, string[]>>({});
  const [sent, setSent] = useState<Record<string, { place: Place; result: Result }>>({});
  const head = useRef<HTMLHeadingElement>(null);

  const job = JOBS[at];
  const left = out[job.id] ?? [];
  const last = sent[job.id];
  const isDone = (id: string) => sent[id]?.result.kind === "done";
  const next = JOBS.findIndex((j) => !isDone(j.id));
  const all = next === -1;

  function open(i: number) {
    setAt(i);
    requestAnimationFrame(() => head.current?.focus());
  }
  function toggle(id: string) {
    setOut({ ...out, [job.id]: left.includes(id) ? left.filter((x) => x !== id) : [...left, id] });
    // The old result was about a different paste.
    setSent(Object.fromEntries(Object.entries(sent).filter(([k]) => k !== job.id)));
  }

  return (
    <Toy
      title="Get four jobs done without sending the wrong thing"
      goal={
        <>
          You want AI to help with each of these. <b>Leave out what the job doesn&apos;t need, then send the rest to the easiest place that&apos;s allowed.</b>
        </>
      }
      note="These are made-up rules for a made-up company. Your own company's list decides what goes where."
    >
      <div className="sortdata">
        <ol className="sortdata-jobs" aria-label="Jobs">
          {JOBS.map((j, i) => (
            <li key={j.id}>
              <button type="button" aria-current={i === at ? "step" : undefined} data-done={isDone(j.id) || undefined} onClick={() => open(i)}>
                <span aria-hidden="true">{isDone(j.id) ? "✓" : i + 1}</span>
                <span className="sr-only">
                  Job {i + 1}: {j.name}
                  {isDone(j.id) && ", done"}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <section className="sortdata-paste" aria-label="What you're about to paste">
          <h4 ref={head} tabIndex={-1}>
            {job.name}
          </h4>
          <p className="sortdata-dim">{job.due}. Choose a line to leave it out.</p>
          <ul>
            {job.pieces.map((p) => {
              const off = left.includes(p.id);
              const bad = last?.result.pieces.includes(p.id);
              return (
                <li key={p.id}>
                  <button type="button" aria-pressed={off} data-bad={bad || undefined} onClick={() => toggle(p.id)}>
                    <span className="sortdata-text">{p.text}</span>
                    <small>{off ? "Left out" : bad ? "✕ Went out" : "In the paste"}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <div role="group" aria-label="Where to send it" className="sortdata-places">
          {PLACES.map((p) => (
            <button key={p.id} type="button" data-sent={last?.place === p.id ? (last.result.kind === "done" ? "ok" : "bad") : undefined} onClick={() => setSent({ ...sent, [job.id]: { place: p.id, result: send(job, left, p.id) } })}>
              <HoloIcon name={ICON[p.id]} />
              <span>
                <b>{p.name}</b>
                <small>{p.rule}</small>
              </span>
            </button>
          ))}
        </div>

        <div role="status" className="sortdata-say" data-tone={last ? (last.result.kind === "done" ? "teal" : "amber") : undefined}>
          {last && (
            <p>
              <b>{SAYS[last.result.kind]}</b> {last.result.text}
            </p>
          )}
          {all && <p>All four jobs are done. In most of them, taking out something the job never needed is what made it safe.</p>}
        </div>
        {last?.result.kind === "done" && !all && (
          <button type="button" className={buttonClass("primary", "sm")} onClick={() => open(next)}>
            Next job
          </button>
        )}
      </div>
    </Toy>
  );
}
