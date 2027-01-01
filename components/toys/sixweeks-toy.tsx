"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { canLook, CHANGE_COST, EMPTY, EXIT, GROUPS, HOURS, hoursLeft, LOOKS, MEASURE, missing, MOVE, SETUP, sum, takesOut, TALK, threeMonths, TICKET_COST, usd, WHEN, CUSTOMER_WORTH, type End, type GroupId, type LookId, type Move, type Plan } from "./sixweeks-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./sixweeks.css";

type Phase = "look" | "decide" | "end";
const ICON: Record<LookId, HoloIconName> = { total: "chart", thumbs: "check", who: "people", ask: "speech", anyway: "send", compare: "copies", cost: "money", setup: "flag" };
const hrs = (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`;
const keys = <T extends string>(o: Record<T, string>) => Object.keys(o) as T[];

const tone = (e: End) => (e.good ? "teal" : e.fair ? "cyan" : "amber");

const Mark = ({ id }: { id: GroupId }) => <i className="sixweeks-mark" data-group={id} aria-hidden="true" />;

/** A bar with its number, as a share of `of`. */
const Bar = ({ n, of, label, quiet }: { n: number; of: number; label: string; quiet?: boolean }) => (
  <span className="sixweeks-bar" data-quiet={quiet || undefined}>
    <i aria-hidden="true"><i style={{ width: `${(n / of) * 100}%` }} /></i>
    <span>{label}</span>
  </span>
);

/** What one thing you looked into says about one group. */
function Fact({ look, id }: { look: LookId; id: GroupId }) {
  const g = GROUPS.find((x) => x.id === id)!;
  if (look === "who") return <Bar n={g.used} of={g.n} label={`${g.used} of ${g.n}`} />;
  if (look === "ask") return <span>{TALK[id]}</span>;
  if (look === "cost") return <Bar n={g.cost} of={GROUPS[2].cost} label={usd(g.cost)} />;
  if (look === "anyway")
    return (
      <span className="sixweeks-ten">
        <span aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < g.again || undefined} />)}</span>
        {g.again} of 10
      </span>
    );
  if (look === "setup")
    return id === "new" ? (
      <span className="sixweeks-pair">
        <Bar n={SETUP.with} of={g.n} label={`${SETUP.with} of ${g.n} with it`} />
        <Bar quiet n={SETUP.without} of={g.n} label={`${SETUP.without} of ${g.n} without`} />
      </span>
    ) : (
      <span>Already set up</span>
    );
  return (
    <span className="sixweeks-pair">
      <Bar n={g.with} of={GROUPS[1].with} label={`${g.with} with it`} />
      <Bar quiet n={g.without} of={GROUPS[1].with} label={`${g.without} without`} />
    </span>
  );
}
const BY_GROUP: LookId[] = ["who", "ask", "anyway", "compare", "setup", "cost"];
const FACT_NAME: Partial<Record<LookId, string>> = { who: "Used it", ask: "They ask", anyway: "Wrote to Support anyway", compare: "How-to tickets", setup: "Finished setup", cost: "AI bill" };

export function SixWeeksToy() {
  const [phase, setPhase] = useState<Phase>("look");
  const [seen, setSeen] = useState<LookId[]>([]);
  const [plan, setPlan] = useState<Plan>(EMPTY);
  const [ask, setAsk] = useState<string | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const tiles = useRef<Partial<Record<LookId, HTMLHeadingElement | null>>>({});

  const left = hoursLeft(seen);
  const end = phase === "end" ? threeMonths(plan, seen) : null;
  const allOut = GROUPS.every((g) => plan.moves[g.id] === "out");

  function go(to: Phase, reset = false) {
    flushSync(() => {
      setPhase(to);
      setAsk(null);
      if (reset) {
        setSeen([]);
        setPlan(EMPTY);
      }
    });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }
  function find(id: LookId) {
    flushSync(() => setSeen([...seen, id]));
    tiles.current[id]?.focus({ preventScroll: true }); // the button just pressed has gone
  }
  function set(part: Partial<Plan>) {
    setPlan({ ...plan, ...part });
    setAsk(null);
  }
  function tell() {
    const m = missing(plan);
    if (m) return setAsk(m);
    go("end");
  }

  return (
    <Toy
      title="Look into it, then tell Gwen"
      goal={
        <>
          The meeting is tomorrow and you have five hours, which is enough for about half of what you could look into. Choose what to find out, then decide for each group of customers. You&apos;ll see what happened three months later. <b>Can you find who it helps, and stop paying where it doesn&apos;t?</b>
        </>
      }
      note="Larkspur, its customers and all the numbers are invented."
    >
      <div className="sixweeks">
        <p className="sixweeks-pin">
          <HoloIcon name="note" />
          <span><b>What you wrote before launch</b>How-to tickets should fall by a fifth within three months. If they&apos;ve fallen by less than a tenth by then, we take it out.</span>
        </p>

        <div className="sixweeks-top" data-phase={phase}>
          <h4 ref={top} tabIndex={-1}>{phase === "look" ? "The day before the meeting" : phase === "decide" ? "Your recommendation" : "Three months later"}</h4>
          {phase === "look" && (
            <>
              <p role="status"><b>{hrs(left)} left</b></p>
              <div className="sixweeks-hours" aria-hidden="true">{Array.from({ length: HOURS }, (_, i) => <i key={i} data-left={i < left || undefined} />)}</div>
            </>
          )}
          {end && <p role="status" data-tone={tone(end)}><HoloIcon name={end.good ? "check" : end.fair ? "search" : "warning"} /><b>{end.title}</b></p>}
        </div>

        {phase === "look" && (
          <>
            <Crowd />
            <ul className="sixweeks-tiles">
              {LOOKS.map((l) => {
                const open = seen.includes(l.id);
                return (
                  <li key={l.id} data-open={open || undefined}>
                    <HoloIcon name={ICON[l.id]} />
                    <h5 ref={(el) => void (tiles.current[l.id] = el)} tabIndex={-1}>{l.name}</h5>
                    {open ? (
                      <div>
                        {l.id === "total" && <p className="sixweeks-big">+40%</p>}
                        {l.id === "thumbs" && <p className="sixweeks-big">94%</p>}
                        <p>{l.found}</p>
                        {BY_GROUP.includes(l.id) && (
                          <dl>
                            {GROUPS.map((g) => <div key={g.id}><dt><Mark id={g.id} />{g.name}</dt><dd><Fact look={l.id} id={g.id} /></dd></div>)}
                            {l.id === "compare" && <div className="is-sum"><dt>All 1,000 in each half</dt><dd>{sum((g) => g.with)} with it, {sum((g) => g.without)} without</dd></div>}
                          </dl>
                        )}
                      </div>
                    ) : (
                      <button type="button" disabled={!canLook(seen, l.id)} onClick={() => find(l.id)}>
                        {canLook(seen, l.id) ? `Spend ${hrs(l.hours)}` : `Needs ${hrs(l.hours)}`}<span className="sr-only">: {l.name}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="toy-row">
              <Button size="sm" onClick={() => go("decide")}>Decide what to recommend</Button>
              {left > 0 && <span className="sixweeks-dim">You still have {hrs(left)}.</span>}
            </div>
          </>
        )}

        {phase === "decide" && (
          <>
            <p>
              Your decision covers all 2,000 customers, including the half that doesn&apos;t have it yet. <b>Change it</b> means that a group only sees it while they&apos;re setting something up, and gets the help articles it&apos;s missing. That takes an engineer three weeks for each group, or about {usd(CHANGE_COST)}, and then you need about three weeks of tickets to see if it worked.
            </p>
            <ul className="sixweeks-groups">
              {GROUPS.map((g) => (
                <li key={g.id} data-group={g.id}>
                  <h5><Mark id={g.id} />{g.name}<small>{g.about}</small></h5>
                  <dl>
                    {BY_GROUP.filter((l) => seen.includes(l)).map((l) => <div key={l}><dt>{FACT_NAME[l]}</dt><dd><Fact look={l} id={g.id} /></dd></div>)}
                  </dl>
                  {!BY_GROUP.some((l) => seen.includes(l)) && <p className="sixweeks-dim">You haven&apos;t found out anything about this group.</p>}
                  <Pick legend={`${g.name}: keep it, change it or take it out?`} hideLegend row options={MOVE} value={plan.moves[g.id]} onPick={(m: Move) => set({ moves: { ...plan.moves, [g.id]: m } })} />
                </li>
              ))}
            </ul>
            <div className="sixweeks-next">
              {takesOut(plan) && <Pick legend="How will you take it out?" options={EXIT} value={plan.exit} onPick={(exit) => set({ exit })} />}
              {!allOut && <Pick legend="Which number will you look at next?" options={MEASURE} value={plan.measure} onPick={(measure) => set({ measure })} />}
              {!allOut && <Pick legend="When will you look at it?" options={WHEN} value={plan.when} onPick={(when) => set({ when })} />}
            </div>
            <div className="toy-row">
              <Button size="sm" onClick={tell}>Tell Gwen</Button>
              <Button size="sm" variant="ghost" onClick={() => go("look")}>{left > 0 ? "Look into more first" : "Back to what you found"}</Button>
            </div>
            <p role="status" className="sixweeks-ask">{ask}</p>
          </>
        )}

        {end && (
          <div className="sixweeks-end" data-tone={tone(end)}>
            <p>{end.text}</p>
            <Result end={end} />
            <p className="sixweeks-cost"><b>{end.good ? "What it cost you" : end.fair ? "What you missed" : "What to take from it"}</b>{end.cost}</p>
            {end.good && <p>There are other good answers. Go back and try one, to see what it costs instead.</p>}
            <div className="toy-row">
              <Button size="sm" onClick={() => go("decide")}>Change your recommendation</Button>
              <Button size="sm" variant="ghost" onClick={() => go("look", true)}>Start the day over</Button>
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}

/** The 1,000 customers who have it, ten to a mark. */
function Crowd() {
  return (
    <div className="sixweeks-crowd">
      <p>The 1,000 customers who have the assistant</p>
      <div aria-hidden="true">{GROUPS.flatMap((g) => Array.from({ length: Math.round(g.n / 10) }, (_, i) => <Mark key={g.id + i} id={g.id} />))}</div>
      <ul>{GROUPS.map((g) => <li key={g.id}><Mark id={g.id} /><span><b>{g.n} {g.name.toLowerCase()}</b>, {g.about}</span></li>)}</ul>
    </div>
  );
}

function Pick<T extends string>({ legend, hideLegend, row, options, value, onPick }: { legend: string; hideLegend?: boolean; row?: boolean; options: Record<T, string>; value: T | null; onPick: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset className="sixweeks-pick" data-row={row || undefined}>
      <legend className={hideLegend ? "sr-only" : undefined}>{legend}</legend>
      {keys(options).map((o) => (
        <label key={o}>
          <input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} />
          <span>{options[o]}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** One month, three months on: tickets against what they'd be without it, then everything it's worth and everything it costs. */
function Result({ end }: { end: End }) {
  const { fewer, saved, more, worth, bill, upkeep, total } = end.sum;
  const most = Math.max(...end.rows.map((r) => Math.max(r.without, r.now)));
  return (
    <div className="sixweeks-result">
      <h5>The latest month, for all of Larkspur</h5>
      <ul>
        {end.rows.map((r) => {
          const g = GROUPS.find((x) => x.id === r.id)!;
          return (
            <li key={r.id}>
              <p><span><Mark id={r.id} /><b>{g.name}</b></span><span>{r.bill ? usd(r.bill) : "No bill"}</span></p>
              <Bar n={r.now} of={most} label={`${r.now} now`} />
              <Bar quiet n={r.without} of={most} label={`${r.without} without`} />
            </li>
          );
        })}
      </ul>
      <dl>
        <div><dt>{fewer} how-to tickets saved, at ${TICKET_COST} each</dt><dd>{usd(saved)}</dd></div>
        <div><dt>{more} more new customers finish setup, worth ${CUSTOMER_WORTH} each in their first year</dt><dd>{usd(worth)}</dd></div>
        <div><dt>AI bill</dt><dd>{usd(-bill)}</dd></div>
        <div><dt>Looking after it</dt><dd>{usd(-upkeep)}</dd></div>
        <div className="is-sum" data-over={total < 0 || undefined}><dt>{total < 0 ? "What Larkspur loses" : "What's left for Larkspur"}</dt><dd>{usd(total)}</dd></div>
      </dl>
    </div>
  );
}
