"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import * as first from "./bets-model";
import * as next from "./bets-next-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./bets.css";

type History = string[][];
type Line = { id: string; tone: string; text: string };
type Progress = { text: string; total: number; on: number };
type Option = { pick: string; label: string };
type Idea = { id: string; name: string; from: string; know: string; did?: string[] };
/** One quarter to plan: what there is to choose from, what happens, and how it can end. */
type Quarter = {
  title: string;
  ask: string;
  before: string;
  after: string;
  months: string[];
  month: number;
  icon: Record<string, HoloIconName>;
  ideas: Idea[];
  options: (h: History, id: string) => Option[];
  weeks: (picks: string[]) => number;
  unused: (h: History, p: string) => boolean;
  done: (h: History, id: string) => boolean;
  progress: (h: History, id: string) => Progress;
  /** Why an idea can't be chosen any more, if that needs saying. */
  closed?: (h: History, id: string) => string | false;
  news: (h: History) => Line[];
  waited: (h: History) => string[];
  end: (h: History) => { id: string; title: string; text: string; tone: string };
  fates: (h: History) => (Line & { label: string })[];
  good: string[];
};

const wk = (n: number) => `${n} ${n === 1 ? "week" : "weeks"}`;
const small = (p: string) => p.startsWith("small:");

const FIRST: Quarter = {
  title: "Plan the first quarter",
  ask: "Can you reach the end of March with Brightpath still a customer, and something finished that people use?",
  before: "December: four ideas",
  after: "March 31: how it turned out",
  months: first.MONTHS,
  month: first.MONTH,
  icon: { outlook: "plug", moves: "clock", setup: "note", assistant: "agent" },
  ideas: first.IDEAS,
  options: (h, id) => {
    const idea = first.IDEAS.find((i) => i.id === id)!;
    const all: { pick: first.Pick; label: string }[] = [
      { pick: `build:${idea.id}`, label: first.built(h as first.History, idea.id) ? "Carry on this month" : "Build it this month" },
      { pick: `small:${idea.id}`, label: idea.small },
    ];
    return all.filter((o) => first.canPick(h as first.History, o.pick));
  },
  weeks: (picks) => first.weeks(picks as first.Pick[]),
  unused: (h, p) => !small(p) && !first.done(h as first.History, p.split(":")[1] as first.Id),
  done: (h, id) => first.done(h as first.History, id as first.Id),
  progress: (h, id) => {
    const on = first.built(h as first.History, id as first.Id);
    const total = first.needs(h as first.History, id as first.Id);
    const text = first.done(h as first.History, id as first.Id) ? "Finished" : on ? `${wk(on * 3)} spent, ${wk((total - on) * 3)} to go` : `About ${wk(total * 3)} to build`;
    return { text, total, on };
  },
  closed: (h, id) => id === "outlook" && h.length > 0 && !first.done(h as first.History, id) && !first.canPick(h as first.History, "build:outlook") && "Brightpath has left.",
  news: (h) => first.news(h as first.History),
  waited: (h) => first.waited(h as first.History),
  end: (h) => {
    const id = first.ending(h as first.History);
    return { id, ...first.ENDS[id], tone: first.GOOD.includes(id) ? "teal" : ["late", "detour", "idle", "thin"].includes(id) ? "amber" : "red" };
  },
  fates: (h) => first.fates(h as first.History),
  good: first.GOOD,
};

const NEXT: Quarter = {
  title: "Plan the second quarter",
  ask: "Can you reach the end of June with every customer still here, each reminder sent once, and a good reason for whatever you do next?",
  before: "The end of March: three ideas",
  after: "June 30: how it turned out",
  months: next.MONTHS,
  month: next.MONTH,
  icon: { assistant: "agent", reminders: "clock", colors: "tools" },
  ideas: next.IDEAS,
  options: (h, id) => {
    const open = next.IDEAS.find((i) => i.id === id)!.options.filter((o) => next.canPick(h as next.History, o.pick));
    return open.map((o) => ({ pick: o.pick, label: !small(o.pick) && h.some((m) => m.includes(o.pick)) ? "Carry on this month" + (o.pick === "full:assistant" ? " with all of it" : "") : o.label }));
  },
  weeks: (picks) => next.weeks(picks as next.Pick[]),
  unused: (h, p) => next.unused(h as next.History, p as next.Pick),
  done: (h, id) => next.done(h as next.History, id as next.Id),
  progress: (h, id) => next.progress(h as next.History, id as next.Id),
  news: (h) => next.news(h as next.History),
  waited: (h) => next.waited(h as next.History),
  end: (h) => {
    const id = next.ending(h as next.History);
    return { id, ...next.ENDS[id], tone: next.GOOD.includes(id) ? "teal" : next.CLOSE.includes(id) ? "amber" : "red" };
  },
  fates: (h) => next.fates(h as next.History),
  good: next.GOOD,
};

/** The December plan, where the AI assistant isn't worth it yet. */
export const BetsToy = () => <Planner q={FIRST} />;
/** The March plan, where it is. */
export const NextBetsToy = () => <Planner q={NEXT} />;

/** The twelve weeks: four squares a month, filled by what you've paid for. */
function Weeks({ q, history, plan }: { q: Quarter; history: History; plan: string[] }) {
  const nameOf = (p: string) => q.ideas.find((i) => i.id === p.split(":")[1])!.name;
  return (
    <ol className="bets-q">
      {q.months.map((m, i) => {
        const picks = history[i] ?? (i === history.length ? plan : []);
        return (
          <li key={m} data-now={i === history.length || undefined} data-past={i < history.length || undefined}>
            <b>{m}</b>
            <div aria-hidden="true">
              {picks.map((p) => (
                <i key={p} data-kind={small(p) ? "small" : "build"} data-unused={(i < history.length && q.unused(history, p)) || undefined}>
                  <HoloIcon name={q.icon[p.split(":")[1]]} />
                </i>
              ))}
              {Array.from({ length: q.month - q.weeks(picks) }, (_, k) => (
                <i key={k} />
              ))}
            </div>
            <span className="sr-only">
              {picks.length ? picks.map((p) => `${small(p) ? "Small step" : "Building"}: ${nameOf(p)}`).join(". ") : "Nothing planned yet"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Planner({ q }: { q: Quarter }) {
  const [history, setHistory] = useState<History>([]);
  const [plan, setPlan] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const move = useRef(false);

  useEffect(() => {
    if (move.current) head.current?.focus();
    move.current = false;
  }, [history]);

  const month = history.length;
  const over = month === q.months.length;
  const end = over ? q.end(history) : null;
  const left = q.month - q.weeks(plan);

  function toggle(p: string) {
    setPlan(plan.includes(p) ? plan.filter((x) => x !== p) : [...plan, p]);
  }
  function go() {
    const played = [...history, plan];
    move.current = true;
    setHistory(played);
    setPlan([]);
    if (played.length === q.months.length) {
      const e = q.end(played).id;
      if (q.good.includes(e) && !found.includes(e)) setFound([...found, e]);
    }
  }
  function restart() {
    move.current = true;
    setHistory([]);
    setPlan([]);
  }

  return (
    <Toy
      title={q.title}
      goal={
        <>
          You have 4 weeks of engineering time to give out each month. Building takes 3 weeks a month, and a small step takes 1. You can change your mind every month.{" "}
          <b>{q.ask}</b>
        </>
      }
      note="Larkspur, its customers and all the numbers here are made up."
    >
      <div className="bets-top" data-over={over || undefined}>
        <Weeks q={q} history={history} plan={plan} />
      </div>
      <p className="bets-key" aria-hidden="true">
        <i data-kind="build" /> Building <i data-kind="small" /> Small step {month > 0 && <><i data-kind="build" data-unused /> Not finished</>}
      </p>

      <h4 ref={head} tabIndex={-1} className="bets-h">
        {over ? q.after : month ? `The end of ${q.months[month - 1]}: what you've learned` : q.before}
      </h4>

      <div role="status">
        {end && (
          <div className="bets-end" data-tone={end.tone}>
            <HoloIcon name={end.tone === "teal" ? "flag" : "warning"} />
            <p>
              <b>{end.title}</b> {end.text}
            </p>
          </div>
        )}
        {month > 0 && !over && (
          <div className="bets-news">
            <ul>
              {q.news(history).map((n) => (
                <li key={n.text} data-tone={n.tone}>
                  <HoloIcon name={q.icon[n.id]} />
                  <p>{n.text}</p>
                </li>
              ))}
            </ul>
            <p className="bets-wait">
              <b>Meanwhile, what waited:</b> {q.waited(history).join(" ")}
            </p>
          </div>
        )}
      </div>

      {over ? (
        <>
          <ul className="bets-fates">
            {q.fates(history).map((f) => (
              <li key={f.id} data-tone={f.tone}>
                <HoloIcon name={q.icon[f.id]} />
                <p>
                  <span>{q.ideas.find((i) => i.id === f.id)!.name}</span> <b>{f.label}</b>
                  <small>{f.text}</small>
                </p>
              </li>
            ))}
          </ul>
          <div className="toy-row">
            <Button size="sm" onClick={restart}>
              Plan it again
            </Button>
            {q.good.length > 1 && (
              <span className="text-dim">
                {found.length === q.good.length ? "You've found all three good quarters." : `Good quarters you've found: ${found.length} of ${q.good.length}`}
              </span>
            )}
          </div>
        </>
      ) : (
        <>
          {month > 0 && <h4 className="bets-h">Plan {q.months[month]}</h4>}
          <ul className="bets-ideas">
            {q.ideas.map((idea) => {
              const need = q.progress(history, idea.id);
              const closed = q.closed?.(history, idea.id);
              return (
                <li key={idea.id} data-on={plan.some((p) => p.endsWith(idea.id)) || undefined} data-done={q.done(history, idea.id) || undefined}>
                  <HoloIcon name={q.icon[idea.id]} />
                  <h5>
                    {idea.name}
                    <small>{idea.from}</small>
                  </h5>
                  {month === 0 && <p>{idea.know}</p>}
                  {idea.did && (
                    <details>
                      <summary>
                        What customers did<span className="sr-only">: {idea.name}</span>
                      </summary>
                      {idea.did.map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                    </details>
                  )}
                  <p className="bets-need">
                    {need.text}
                    <span aria-hidden="true">
                      {Array.from({ length: need.total }, (_, i) => (
                        <i key={i} data-on={i < need.on || undefined} />
                      ))}
                    </span>
                  </p>
                  {q.options(history, idea.id).map(({ pick: p, label }) => {
                    const on = plan.includes(p);
                    const cost = q.weeks([p]);
                    return (
                      <button key={p} type="button" aria-pressed={on} disabled={!on && cost > left} onClick={() => toggle(p)}>
                        <span>{label}</span> <b>{wk(cost)}</b>
                        <span className="sr-only">: {idea.name}</span>
                      </button>
                    );
                  })}
                  {closed && <p>{closed}</p>}
                </li>
              );
            })}
          </ul>
          <div className="toy-row">
            <Button size="sm" disabled={!plan.length} onClick={go}>
              Start {q.months[month]}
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
