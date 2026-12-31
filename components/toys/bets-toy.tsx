"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { built, canPick, COST, done, ending, ENDS, fates, GOOD, IDEAS, MONTH, MONTHS, needs, news, waited, weeks, type End, type History, type Id, type Kind, type Pick } from "./bets-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./bets.css";

const ICON: Record<Id, HoloIconName> = { outlook: "plug", moves: "clock", setup: "note", assistant: "agent" };
const wk = (n: number) => `${n} ${n === 1 ? "week" : "weeks"}`;
const nameOf = (id: string) => IDEAS.find((i) => i.id === id)!.name;

/** The twelve weeks: four squares a month, filled by what you've paid for. */
function Quarter({ history, plan }: { history: History; plan: Pick[] }) {
  return (
    <ol className="bets-q">
      {MONTHS.map((m, i) => {
        const picks = history[i] ?? (i === history.length ? plan : []);
        return (
          <li key={m} data-now={i === history.length || undefined} data-past={i < history.length || undefined}>
            <b>{m}</b>
            <div aria-hidden="true">
              {picks.map((p) => {
                const [kind, id] = p.split(":") as [Kind, Id];
                const unused = kind === "build" && i < history.length && !done(history, id);
                return (
                  <i key={p} data-kind={kind} data-unused={unused || undefined}>
                    <HoloIcon name={ICON[id]} />
                  </i>
                );
              })}
              {Array.from({ length: MONTH - weeks(picks) }, (_, k) => (
                <i key={k} />
              ))}
            </div>
            <span className="sr-only">
              {picks.length ? picks.map((p) => `${p.startsWith("build") ? "Building" : "Small step"}: ${nameOf(p.split(":")[1])}`).join(". ") : "Nothing planned yet"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function BetsToy() {
  const [history, setHistory] = useState<History>([]);
  const [plan, setPlan] = useState<Pick[]>([]);
  const [found, setFound] = useState<End[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const move = useRef(false);

  useEffect(() => {
    if (move.current) head.current?.focus();
    move.current = false;
  }, [history]);

  const month = history.length;
  const over = month === MONTHS.length;
  const end = over ? ending(history) : null;
  const good = !!end && GOOD.includes(end);
  const left = MONTH - weeks(plan);

  function toggle(p: Pick) {
    setPlan(plan.includes(p) ? plan.filter((x) => x !== p) : [...plan, p]);
  }
  function go() {
    const next = [...history, plan];
    move.current = true;
    setHistory(next);
    setPlan([]);
    if (next.length === MONTHS.length) {
      const e = ending(next);
      if (GOOD.includes(e) && !found.includes(e)) setFound([...found, e]);
    }
  }
  function restart() {
    move.current = true;
    setHistory([]);
    setPlan([]);
  }

  return (
    <Toy
      title="Plan the first quarter"
      goal={
        <>
          You have 4 weeks of engineering time to give out each month. Building takes 3 weeks a month, and a small step takes 1. You can change your mind every month.{" "}
          <b>Can you reach the end of March with Brightpath still a customer, and something finished that people use?</b>
        </>
      }
      note="Larkspur, its customers and all the numbers here are made up."
    >
      <div className="bets-top" data-over={over || undefined}>
        <Quarter history={history} plan={plan} />
      </div>
      <p className="bets-key" aria-hidden="true">
        <i data-kind="build" /> Building <i data-kind="small" /> Small step {month > 0 && <><i data-kind="build" data-unused /> Not finished</>}
      </p>

      <h4 ref={head} tabIndex={-1} className="bets-h">
        {over ? "March 31: how it turned out" : month ? `The end of ${MONTHS[month - 1]}: what you've learned` : "December: four ideas"}
      </h4>

      <div role="status">
        {end && (
          <div className="bets-end" data-tone={good ? "teal" : ["late", "detour", "idle", "thin"].includes(end) ? "amber" : "red"}>
            <HoloIcon name={good ? "flag" : "warning"} />
            <p>
              <b>{ENDS[end].title}</b> {ENDS[end].text}
            </p>
          </div>
        )}
        {month > 0 && !over && (
          <div className="bets-news">
            <ul>
              {news(history).map((n) => (
                <li key={n.text} data-tone={n.tone}>
                  <HoloIcon name={ICON[n.id]} />
                  <p>{n.text}</p>
                </li>
              ))}
            </ul>
            <p className="bets-wait">
              <b>Meanwhile, what waited:</b> {waited(history).join(" ")}
            </p>
          </div>
        )}
      </div>

      {over ? (
        <>
          <ul className="bets-fates">
            {fates(history).map((f) => (
              <li key={f.id} data-tone={f.tone}>
                <HoloIcon name={ICON[f.id]} />
                <p>
                  <span>{nameOf(f.id)}</span> <b>{f.label}</b>
                  <small>{f.text}</small>
                </p>
              </li>
            ))}
          </ul>
          <div className="toy-row">
            <Button size="sm" onClick={restart}>
              Plan it again
            </Button>
            <span className="text-dim">
              {found.length === GOOD.length ? "You've found all three good quarters." : `Good quarters you've found: ${found.length} of ${GOOD.length}`}
            </span>
          </div>
        </>
      ) : (
        <>
          {month > 0 && <h4 className="bets-h">Plan {MONTHS[month]}</h4>}
          <ul className="bets-ideas">
            {IDEAS.map((idea) => {
              const b = built(history, idea.id);
              const finished = done(history, idea.id);
              const total = needs(history, idea.id);
              return (
                <li key={idea.id} data-on={plan.some((p) => p.endsWith(idea.id)) || undefined} data-done={finished || undefined}>
                  <HoloIcon name={ICON[idea.id]} />
                  <h5>
                    {idea.name}
                    <small>{idea.from}</small>
                  </h5>
                  {month === 0 && <p>{idea.know}</p>}
                  <p className="bets-need">
                    {finished ? "Finished" : b ? `${wk(b * COST.build)} spent, ${wk((total - b) * COST.build)} to go` : `About ${wk(total * COST.build)} to build`}
                    <span aria-hidden="true">
                      {Array.from({ length: total }, (_, i) => (
                        <i key={i} data-on={i < b || undefined} />
                      ))}
                    </span>
                  </p>
                  {(["build", "small"] as const).map((kind) => {
                    const p: Pick = `${kind}:${idea.id}`;
                    if (!canPick(history, p)) return null;
                    const on = plan.includes(p);
                    const label = kind === "small" ? idea.small : b ? "Carry on this month" : "Build it this month";
                    return (
                      <button key={kind} type="button" aria-pressed={on} disabled={!on && COST[kind] > left} onClick={() => toggle(p)}>
                        <span>{label}</span> <b>{wk(COST[kind])}</b>
                        <span className="sr-only">: {idea.name}</span>
                      </button>
                    );
                  })}
                  {month > 0 && idea.id === "outlook" && !canPick(history, "build:outlook") && !finished && <p>Brightpath has left.</p>}
                </li>
              );
            })}
          </ul>
          <div className="toy-row">
            <Button size="sm" disabled={!plan.length} onClick={go}>
              Start {MONTHS[month]}
            </Button>
            <span className="text-dim">{left ? `${wk(left)} still to give out` : "All 4 weeks given out"}</span>
            {month > 0 && (
              <Button size="sm" variant="ghost" onClick={restart}>
                Start over
              </Button>
            )}
          </div>
        </>
      )}
    </Toy>
  );
}
