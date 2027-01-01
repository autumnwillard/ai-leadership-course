"use client";

import { useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { AGENTS, BUDGET, COST, JOBS, jobOf, morning, PARTS, run, START, type End, type JobId, type Part, type Setup, type Setups, type Who } from "./crew-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./crew.css";

const WHOS: { value: Who; label: string }[] = [
  { value: "one", label: "One agent" },
  { value: "four", label: "A lead and 4 agents" },
  { value: "twelve", label: "A lead and 12 agents" },
];
const MARK: Record<Part, { sign: string; name: string }> = {
  right: { sign: "✓", name: "right" },
  copied: { sign: "!", name: "with the lead's mistake" },
  slip: { sign: "?", name: "with an agent's own mistake" },
  clash: { sign: "≠", name: "that don't fit the others" },
  undone: { sign: "", name: "not done" },
};
const KINDS: Part[] = ["right", "copied", "clash", "slip", "undone"];
const COLS = Array.from({ length: PARTS }, (_, i) => i);
const TITLE = {
  bad: "Not everything was ready for Gwen",
  over: "Good work, but you've spent too much",
  clean: "All 36 parts are right",
  twice: "Three good results, and two of them were done twice",
  cheap: "Three good results, and money left over",
};
/** The middle of agent i, or of part i, as a percentage of the width. */
const mid = (i: number, n: number) => ((i + 0.5) / n) * 100;

/** Lines between two rows, with whatever is moving along them. */
function Links({ from, to, at, marks }: { from: number[]; to: number[]; at: number; marks: Part[] }) {
  const moving = at > 0 && at < 1;
  return (
    <div className="crew-links" aria-hidden="true">
      <svg viewBox="0 0 100 10" preserveAspectRatio="none">
        {to.map((x, i) => <path key={i} d={`M${from[i]} 0L${x} 10`} data-part={at > 0 ? marks[i] : undefined} />)}
      </svg>
      {moving && to.map((x, i) => (marks[i] === "undone" ? null : <i key={i} className="crew-mark" data-part={marks[i]} style={{ left: `${from[i] + (x - from[i]) * at}%`, top: `${at * 100}%` }}>{MARK[marks[i]].sign}</i>))}
    </div>
  );
}

export function CrewToy() {
  const uid = useId();
  const [setups, setSetups] = useState<Setups>({ prices: START, tickets: START, longer: START });
  const [ran, setRan] = useState<JobId[]>([]);
  const [id, setId] = useState<JobId>("prices");
  const [moved, setMoved] = useState<JobId | null>(null);
  /** 1: at the first check. 2: with the agents. 3: work done. 4: at the last check. 5: with you. */
  const { t, play, jump } = usePlay(5, 4600, 0);

  const flow = useRef<HTMLDivElement>(null);
  const job = jobOf(id);
  const s = setups[id];
  const r = run(id, s);
  const n = AGENTS[s.who];
  const has = ran.includes(id);
  const done = has && t >= 5;
  const all = ran.length === JOBS.length && done;
  const day = morning(setups);
  const spent = JOBS.filter((j) => ran.includes(j.id) && (j.id !== id || done)).map((j) => ({ id: j.id, cost: run(j.id, setups[j.id]).cost }));
  const total = spent.reduce((sum, x) => sum + x.cost, 0);

  function choose(next: Partial<Setup>) {
    const taker = next.look ? JOBS.find((j) => j.id !== id && setups[j.id].look)?.id : undefined;
    setMoved(taker ?? null);
    setSetups({ ...setups, ...(taker && { [taker]: { ...setups[taker], look: false } }), [id]: { ...s, ...next } });
    setRan(ran.filter((x) => x !== id && x !== taker));
    jump(0);
  }
  function open(next: JobId) {
    setId(next);
    setMoved(null);
    jump(ran.includes(next) ? 5 : 0);
  }
  function start() {
    if (!has) setRan([...ran, id]);
    play();
    flow.current?.scrollIntoView({ block: "nearest" }); // on a phone, the picture is below the button
  }

  const crew = s.who !== "one";
  const wrongLead = crew && !job.tied;
  const stopped = wrongLead && s.look;
  const at = (from: number) => (has ? Math.max(0, Math.min(1, t - from)) : 0);
  const xs = COLS.slice(0, n).map((i) => mid(i, n));
  const orders: Part = wrongLead ? "copied" : "right";
  const passed = stopped ? "right" : orders;
  const shown = has && t >= 4 ? r.parts : null;
  const gate = (reached: boolean, on: boolean, bad: boolean) => (!on ? "open" : reached ? (bad ? "stop" : "pass") : "ready");

  return (
    <Toy
      title="Run the morning"
      goal={
        <>
          Choose who does each job and where the work gets checked, then run it. You can change your mind and run a job again. <b>Get all three done with no more than one of the 12 parts wrong in each, for ${BUDGET} or less.</b> You have a meeting soon, so you can only read one result yourself.
        </>
      }
      note="The jobs, prices, speeds and mistakes are made up, and these agents make the same ones each time. A real lead often passes a request on well, and a real checker sometimes misses something."
    >
      <div className="crew-jobs" role="radiogroup" aria-label="Job">
        {JOBS.map((j) => {
          const ready = ran.includes(j.id) && (j.id !== id || done);
          const x = run(j.id, setups[j.id]);
          return (
            <label key={j.id} data-state={!ready ? "wait" : x.ok ? "ok" : "bad"}>
              <input type="radio" name={`${uid}job`} checked={id === j.id} onChange={() => open(j.id)} />
              <b>{j.name}</b>
              <small>{!ready ? "Not run yet" : `${x.ok ? "✓ Good enough" : `✕ ${x.wrong} of 12 ${x.worst === "undone" ? "not done" : "wrong"}`}, $${x.cost}`}</small>
            </label>
          );
        })}
      </div>
      <div className="crew-money">
        <div aria-hidden="true">
          {spent.map((x) => <i key={x.id} style={{ width: `${(x.cost / Math.max(BUDGET, total)) * 100}%` }} />)}
        </div>
        <span data-over={total > BUDGET || undefined}><b>${total}</b> of ${BUDGET} spent</span>
      </div>

      <div className="crew-board">
        <div className="crew-pick">
          <p className="crew-what">{job.what}</p>
          <Pick label="Who does it" value={s.who} onChange={(who) => choose({ who })} options={WHOS.map((w) => ({ ...w, cost: COST.who[w.value] }))} />
          <Pick label="Before the rest of the work starts" value={s.look ? "yes" : "no"} onChange={(v) => choose({ look: v === "yes" })} options={[{ value: "no", label: "Nobody looks" }, { value: "yes", label: "You read the first result" }]} />
          {moved && <p className="crew-moved">You can only do that once, so nobody looks at “{jobOf(moved).name}” now.</p>}
          <Pick
            label="When the work is done"
            value={s.end}
            onChange={(end: End) => choose({ end })}
            options={[
              { value: "none", label: "Nobody checks" },
              { value: "made", label: `A checker compares it with ${crew ? "the lead's instructions" : "your request"}`, cost: COST.end.made },
              { value: "source", label: job.source, cost: COST.end.source },
            ]}
          />
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={start}>{has ? "Run it again" : "Run this job"}</button>
          </div>
        </div>

        <div className="crew-side">
        <div className="crew-flow" data-n={n} ref={flow}>
          <div className="crew-top" data-bad={(has && wrongLead) || undefined}>
            <span className="crew-who"><HoloIcon name="person" /> You: “{job.ask}”</span>
            {crew && (
              <span className="crew-who is-lead">
                <HoloIcon name="agent" />
                <span>
                  Lead agent: {has ? <>{stopped && t >= 1 ? <><s>“{job.said}”</s> “{job.fixed}”</> : <>“{job.said}”</>}</> : "splits up the work and tells the others what to do"}
                  {has && wrongLead && <em><i className="crew-mark" data-part="copied">!</i> {stopped && t >= 1 ? "You stopped this" : "Not what you asked"}</em>}
                </span>
              </span>
            )}
          </div>
          <Links from={[50]} to={[50]} at={at(0)} marks={[orders]} />
          <div className="crew-gate" data-state={gate(at(0) === 1, s.look, stopped)}>
            {!s.look ? "Nobody looks" : at(0) < 1 ? "You read the first result" : stopped ? <>You: “{job.look}”</> : <>You: “{crew ? job.look : "The first one is fine."}”</>}
          </div>
          <Links from={xs.map(() => 50)} to={xs} at={at(1)} marks={xs.map(() => passed)} />
          <div className="crew-team" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} data-busy={(t > 2 && t < 3) || undefined}>
            {xs.map((_, i) => <span key={i}><HoloIcon name="agent" /></span>)}
          </div>
          <Links from={COLS.map((i) => mid(i, PARTS))} to={COLS.map((i) => mid(i, PARTS))} at={at(3)} marks={r.made} />
          <div className="crew-gate" data-state={gate(at(3) === 1, s.end !== "none", r.back > 0)}>
            {s.end === "none" ? "Nobody checks" : at(3) < 1 ? "The checker" : r.back ? `Checker: “${r.back} sent back”` : `Checker: “${r.made.filter((p) => p !== "undone").length} ${s.end === "made" ? "match" : "are right"}”`}
          </div>
          <Links from={COLS.map((i) => mid(i, PARTS))} to={COLS.map((i) => mid(i, PARTS))} at={at(4)} marks={r.parts} />
          <div className="crew-parts" aria-hidden="true">
            {COLS.map((i) => <i key={i} data-part={shown && t >= 5 ? shown[i] : undefined}>{shown && t >= 5 ? MARK[shown[i]].sign : ""}</i>)}
          </div>
          <p className="crew-key">
            {done ? KINDS.filter((k) => r.parts.includes(k)).map((k) => <span key={k}><i className="crew-mark" data-part={k} aria-hidden="true">{MARK[k].sign}</i> {r.parts.filter((p) => p === k).length} {MARK[k].name}</span>) : "The 12 parts, when they reach you"}
          </p>
        </div>
        <div role="status" className="crew-say">
          {done && (
            <div className="crew-out" data-ok={r.ok} key={`${id}${JSON.stringify(s)}`}>
              <p><b>{crew ? "The lead tells you:" : "The agent tells you:"}</b> “{r.told}”</p>
              <p><b>What happened:</b> {job.then[r.worst]}</p>
              <p className="crew-bill">
                ${r.cost} spent: ${r.bill.crew} for the work{r.bill.check > 0 && `, $${r.bill.check} for the checker`}{r.bill.again > 0 && `, $${r.bill.again} to do ${r.back === PARTS ? "it" : "some of it"} again`}.
              </p>
            </div>
          )}
          {all && (
            <div className="crew-day" data-won={day.won}>
              <h4>{TITLE[day.kind]}</h4>
              <p><Verdict {...day} /></p>
            </div>
          )}
        </div>
        </div>
      </div>
    </Toy>
  );
}

function Pick<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; cost?: number }[]; value: T; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id} className="crew-opts">
      <span id={id}>{label}</span>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
          {o.cost !== undefined && <small>${o.cost}</small>}
        </label>
      ))}
    </div>
  );
}

function Verdict({ kind, looked, spent, wrong, again, bad }: ReturnType<typeof morning>) {
  if (kind === "bad")
    return <>{bad.length === 3 ? "None of the three jobs is" : <>{bad.map((j) => `“${j.name}”`).join(" and ")} {bad.length === 1 ? "isn't" : "aren't"}</>} good enough to use. Open {bad.length === 1 ? "it" : "one"} again and look for the place where the trouble started.</>;
  if (kind === "over")
    return <>You spent ${spent}, which is ${spent - BUDGET} too much.{again > 0 && ` $${again} of it went to doing work again.`} Is there a job where fewer agents would do, or where a mistake could be stopped sooner?</>;
  if (kind === "clean")
    return <>It cost ${spent}, and you had to read one result yourself. That leaves ${BUDGET - spent} for the rest of the day. If a mistake or two had been fine, you could have spent less.</>;
  if (kind === "twice")
    return <>{looked ? "The part you read yourself had nothing wrong with it." : "You didn't have to read anything yourself, so you had the time for something else."} It cost ${spent}, and ${again} of that paid for work that was done again, because each lead&apos;s mistake was only found at the end.</>;
  return <>You spent ${spent} and one short look of your own. {wrong ? `${wrong === 1 ? "One part is" : "Two parts are"} still wrong, and you don't know which. For these jobs that's probably fine. For a list of allergies, it wouldn't be.` : ""}</>;
}
