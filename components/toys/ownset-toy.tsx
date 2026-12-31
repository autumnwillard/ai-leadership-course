"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { HOURS, job, JOBS, later, passed, ROOM, toggle, type Decision, type JobId } from "./ownset-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./ownset.css";

const ICON: Record<JobId, HoloIconName> = { riddle: "brain", tidy: "note", outage: "warning", thread: "speech", rebuild: "tools", errors: "search", records: "database", verse: "book", tests: "check", estimate: "clock" };
const DECISIONS: { id: Decision; title: string; text: string; icon: HoloIconName; after: string }[] = [
  { id: "switch", title: "Switch", text: "Everybody uses the new tool for everything.", icon: "send", after: "switched to the new tool" },
  { id: "stay", title: "Stay", text: "Keep today's tool, and tell Gwen why.", icon: "lock", after: "stayed with today's tool" },
  { id: "both", title: "Use both", text: "Today's tool for whatever the new one got wrong, and the new one for the rest.", icon: "copies", after: "used both" },
];

const Runs = ({ runs }: { runs: readonly boolean[] }) => (
  <td>
    <span className="sr-only">{runs.map((r) => (r ? "passed" : "failed")).join(", ")}</span>
    <span className="ownset-runs" aria-hidden="true">{runs.map((r, i) => <i key={i} data-ok={r || undefined}>{r ? "✓" : "✕"}</i>)}</span>
  </td>
);

function Results({ ids, caption, total }: { ids: JobId[]; caption: string; total?: boolean }) {
  return (
    <table className="ownset-table">
      <caption className="sr-only">{caption}</caption>
      <thead><tr><th scope="col">Task</th><th scope="col">Today&apos;s tool</th><th scope="col">New tool</th></tr></thead>
      <tbody>
        {ids.map((id) => (
          <tr key={id}><th scope="row">{job(id).name}</th><Runs runs={job(id).now} /><Runs runs={job(id).next} /></tr>
        ))}
        {total && <tr className="ownset-total"><th scope="row">Passed</th><td>{passed(ids, "now")} of {ids.length * 2}</td><td>{passed(ids, "next")} of {ids.length * 2}</td></tr>}
      </tbody>
    </table>
  );
}

const Hours = ({ label, n }: { label: string; n: number }) => (
  <div>
    <span>{label}</span>
    <i aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <b key={i} data-on={i < n || undefined} />)}</i>
    <strong>{n} hours</strong>
  </div>
);

export function OwnSetToy() {
  const [set, setSet] = useState<JobId[]>([]);
  const [phase, setPhase] = useState<"pick" | "results" | "later">("pick");
  const [picked, setPicked] = useState<Decision>("switch");
  const [full, setFull] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const end = phase === "later" ? later(set, picked) : null;
  const rest = JOBS.map((j) => j.id).filter((id) => !set.includes(id));
  const spare = ROOM - set.length;

  // Each step replaces the last one, so focus moves to its heading.
  function go(p: typeof phase, d?: Decision) {
    flushSync(() => { setPhase(p); if (d) setPicked(d); });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "start" });
  }
  function choose(id: JobId) {
    setFull(!set.includes(id) && !spare);
    setSet(toggle(set, id));
  }

  return (
    <Toy
      title="Pick five tasks, then choose a tool"
      goal={<>Here are eight things your team used AI for last month, and two that you could try. You have time to test five. <b>Pick the five that would tell you whether to switch,</b> see how the two tools do, and decide. Then find out how it went.</>}
      note="Larkspur, both tools and all the numbers are made up."
    >
      <div className="ownset">
        {phase === "pick" && (
          <>
            <h4 ref={head} tabIndex={-1}>What goes in your set?</h4>
            <ol className="ownset-slots" aria-hidden="true">
              {Array.from({ length: ROOM }, (_, i) => <li key={i} data-on={set[i] ? "" : undefined}>{set[i] ? <HoloIcon name={ICON[set[i]]} /> : i + 1}</li>)}
            </ol>
            <ul className="ownset-jobs">
              {JOBS.map((j) => (
                <li key={j.id}>
                  <button type="button" aria-pressed={set.includes(j.id)} aria-disabled={(!spare && !set.includes(j.id)) || undefined} onClick={() => choose(j.id)}>
                    <HoloIcon name={ICON[j.id]} />
                    <span><b>{j.name}</b><em>{j.often}</em>{j.note}</span>
                    <i aria-hidden="true">{set.includes(j.id) ? "✓" : spare ? "+" : "Full"}</i>
                  </button>
                </li>
              ))}
            </ul>
            <div className="toy-row">
              <Button size="sm" variant="primary" disabled={spare > 0} onClick={() => go("results")}>Test both tools</Button>
              <p role="status">{full ? "Your set is full. Take one out first." : spare ? `Pick ${spare} more.` : "Your set is ready."}</p>
            </div>
          </>
        )}

        {phase === "results" && (
          <>
            <h4 ref={head} tabIndex={-1}>How they did on your five tasks</h4>
            <p>Each tool did every task twice. You marked the answers without knowing which tool wrote them. The new tool costs half as much and is twice as fast.</p>
            <Results ids={set} caption="Results of your five tasks" total />
            <h4>What will you do?</h4>
            <ul className="ownset-choices">
              {DECISIONS.map((d) => (
                <li key={d.id}><button type="button" onClick={() => go("later", d.id)}><HoloIcon name={d.icon} /><span><b>{d.title}</b>{d.text}</span></button></li>
              ))}
            </ul>
            <Button size="sm" variant="ghost" onClick={() => go("pick")}>Change my five tasks</Button>
          </>
        )}

        {end && (
          <>
            <p className="ownset-when">Three months later. You {DECISIONS.find((d) => d.id === picked)!.after}.</p>
            <div role="status" className="ownset-end" data-good={end.good || undefined}>
              <HoloIcon name={end.good ? "check" : "warning"} />
              <div>
                <h4 ref={head} tabIndex={-1}>{end.title}</h4>
                <p>{end.text}</p>
                <p><b>What it cost:</b> {end.cost}</p>
                {end.hint && <p><b>What to change:</b> {end.hint}</p>}
              </div>
            </div>
            <h4>Time spent correcting summaries and tests, each month</h4>
            <div className="ownset-hours"><Hours label="Before" n={HOURS.threads} /><Hours label="After" n={end.hours} /></div>
            <h4>What the other five would have shown you</h4>
            <Results ids={rest} caption="Results of the five tasks you left out" />
            <div className="toy-row">
              <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={() => go("pick")}>Change my five tasks</Button>
              <Button size="sm" variant="ghost" onClick={() => go("results")}>Decide differently</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
