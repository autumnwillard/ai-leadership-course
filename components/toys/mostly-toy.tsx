"use client";

import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { EvidenceDesk, ProveIt } from "./desk";
import { EMPTY_DESK, hoursLeft } from "./desk-model";
import { add, DAYS, daysOf, DOCS, hearing, HOURS, KINDS, LESSONS, MARKS, MEASURES, missing, movesFor, NO_PLAN, NO_PROOF, NOW, PARTS, PLAN, POINTS, review, REVISIT, ROOM, toggleMove, TRIES, type Answer, type KindId, type LessonId, type Measure, type Month, type PartId, type Plan, type Proof } from "./mostly-model";
import { Segments, Toy } from "./toy";
import "./mostly.css";

type Phase = "desk" | "prove" | "plan" | "end";
const TOP: Record<Phase, string> = { desk: "The day before the meeting", prove: "Gwen has three questions", plan: "What should the team do?", end: "The next monthly review" };
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const num = (n: number) => n.toLocaleString("en-US");
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

export function MostlyToy() {
  const [phase, setPhase] = useState<Phase>("desk");
  const [desk, setDesk] = useState(EMPTY_DESK);
  const [proof, setProof] = useState<Proof>(NO_PROOF);
  const [plan, setPlan] = useState<Plan>(NO_PLAN);
  const [doubts, setDoubts] = useState<Answer[]>([]);
  const [ask, setAsk] = useState("");
  /** Lessons to go back to, from everything that went wrong on the way. */
  const [missed, setMissed] = useState<LessonId[]>([]);
  const top = useRef<HTMLHeadingElement>(null);
  const measureName = useId();

  const left = hoursLeft(DOCS, HOURS, desk.read);
  const end = phase === "end" ? review(plan) : null;
  const moves = movesFor(desk.read);
  const miss = (ids: LessonId[]) => setMissed((m) => [...new Set([...m, ...ids])]);

  function go(to: Phase, reset = false) {
    flushSync(() => {
      setPhase(to);
      setAsk("");
      setDoubts([]);
      if (reset) {
        setDesk(EMPTY_DESK);
        setProof(NO_PROOF);
        setPlan(NO_PLAN);
      }
    });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }
  function answer() {
    const wrong = hearing(proof, desk.pins).filter((a) => !a.ok);
    if (!wrong.length) return go("plan");
    setDoubts(wrong);
    miss(wrong.flatMap((a) => REVISIT[a.point]));
  }
  function change(p: Partial<Plan>) {
    setPlan({ ...plan, ...p });
    setAsk("");
  }
  function tell() {
    const m = missing(plan);
    if (m) return setAsk(m);
    miss(review(plan).revisit);
    go("end");
  }

  return (
    <Toy
      title="The mostly fine feature"
      goal={
        <>
          You have eight hours, which is enough for about half of what there is to look at. Open what you think will help, and pin the findings you&apos;ll need. Some documents lead you to others. <b>Can you show what&apos;s wrong, and leave customers with something that works?</b>
        </>
      }
      note="Larkspur, its customers, the texts and all the numbers are invented."
    >
      <div className="mostly">
        <div className="mostly-top">
          <h4 ref={top} tabIndex={-1}>{TOP[phase]}</h4>
          {end && <p role="status" data-tone={end.good ? "teal" : "amber"}><HoloIcon name={end.good ? "check" : "warning"} /><b>{end.title}</b></p>}
        </div>

        {phase === "desk" && (
          <>
            <EvidenceDesk docs={DOCS} hours={HOURS} room={ROOM} state={desk} onChange={setDesk} show={SHOW} />
            <div className="toy-row">
              <Button size="sm" disabled={!desk.pins.length} onClick={() => go("prove")}>Go to the meeting</Button>
              <span className="mostly-dim">{desk.pins.length ? "You can come back for anything you have time for." : "Pin at least one finding first."}</span>
            </div>
          </>
        )}

        {phase === "prove" && (
          <>
            <p>“Where does the extra $12,000 go? Why does that happen? And could this thing hurt somebody?” For each question, choose the finding on your board that answers it.</p>
            <ProveIt docs={DOCS} pins={desk.pins} points={POINTS} proof={proof} onProof={(p) => { setProof(p); setDoubts([]); }} />
            <div role="status" className="mostly-doubts">
              {doubts.length > 0 && (
                <>
                  <p><b>{3 - doubts.length} of 3 answered.</b> Gwen says:</p>
                  <ul>{doubts.map((d) => <li key={d.point}><HoloIcon name="speech" /><span><b>{POINTS[d.point]}</b>{d.says}</span></li>)}</ul>
                </>
              )}
            </div>
            <div className="toy-row">
              <Button size="sm" onClick={answer}>Answer Gwen</Button>
              <Button size="sm" variant="ghost" onClick={() => go("desk")}>{left > 0 ? `Back to the desk (${left} ${left === 1 ? "hour" : "hours"} left)` : "Back to the desk"}</Button>
              {left < 2 && doubts.length > 0 && <Button size="sm" variant="ghost" onClick={() => go("desk", true)}>Start the day over</Button>}
            </div>
          </>
        )}

        {phase === "plan" && (
          <>
            <p>Gwen agrees with what you found. The team has ten working days before the next bill, so choose what they should do. The first four were suggested before anybody had looked. The others come from what you read.</p>
            <Days used={daysOf(plan.moves)} />
            <fieldset className="mostly-moves">
              <legend className="sr-only">What should the team do?</legend>
              {moves.map((m) => {
                const on = plan.moves.includes(m.id);
                const no = !on && toggleMove(plan.moves, m.id) === plan.moves;
                return (
                  <label key={m.id} data-off={no || undefined}>
                    <input type="checkbox" checked={on} disabled={no} onChange={() => change({ moves: toggleMove(plan.moves, m.id) })} />
                    <span>{m.text}{m.from && <small>{m.from}&apos;s idea</small>}</span>
                    <b>{m.days} {m.days === 1 ? "day" : "days"}</b>
                  </label>
                );
              })}
            </fieldset>
            <fieldset className="mostly-moves">
              <legend>How will you know in a month if it worked?</legend>
              {keys(MEASURES).map((id: Measure) => (
                <label key={id}>
                  <input type="radio" name={measureName} checked={plan.measure === id} onChange={() => change({ measure: id })} />
                  <span>{MEASURES[id]}</span>
                </label>
              ))}
            </fieldset>
            <div className="toy-row">
              <Button size="sm" onClick={tell}>See the next month</Button>
              <Button size="sm" variant="ghost" onClick={() => go("desk")}>Look at the evidence again</Button>
            </div>
            <p role="status" className="mostly-ask">{ask}</p>
          </>
        )}

        {end && (
          <div className="mostly-end" data-tone={end.good ? "teal" : "amber"}>
            <p>{end.text}</p>
            <Result now={end.month} />
            <p className="mostly-cost"><b>{end.good ? "What it cost" : "What to take from it"}</b>{end.cost}</p>
            {end.good && <p>Two other plans end well too, and each gives up something different. Change yours to compare them.</p>}
            {missed.length > 0 && (
              <div className="mostly-again">
                <h5>{end.good ? "Where you got stuck on the way" : "Lessons that would help here"}</h5>
                <ul>{missed.map((id) => <li key={id}><Link href={LESSONS[id].href}>{LESSONS[id].name}</Link>, for {LESSONS[id].for}</li>)}</ul>
              </div>
            )}
            <div className="toy-row">
              <Button size="sm" onClick={() => go("plan")}>Change the plan</Button>
              <Button size="sm" variant="ghost" onClick={() => { go("desk", true); setMissed([]); }}>Start the day over</Button>
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}

const Days = ({ used }: { used: number }) => (
  <div className="mostly-days">
    <p><b>{DAYS - used} of {DAYS} days left</b></p>
    <div aria-hidden="true">{Array.from({ length: DAYS }, (_, i) => <i key={i} data-used={i < used || undefined} />)}</div>
  </div>
);

/* ---------- The bill, before and after ---------- */

const MARK: Record<PartId, string> = { needed: "D", history: "H", thanks: "T", rewrites: "R" };
function BillBar({ m, label, max }: { m: Month; label: string; max: number }) {
  return (
    <div className="mostly-bill">
      <p><span>{label}</span><b>{usd(m.bill)}</b></p>
      <div aria-hidden="true">
        {keys(PARTS).filter((p) => m.parts[p] > 0).map((p) => <i key={p} data-part={p} style={{ width: `${(m.parts[p] / max) * 100}%` }}>{m.parts[p] / max > 0.05 ? MARK[p] : ""}</i>)}
        <u style={{ left: `${(PLAN / max) * 100}%` }} />
      </div>
    </div>
  );
}
const PartKey = ({ m }: { m?: Month }) => (
  <ul className="mostly-key">
    {keys(PARTS).map((p) => <li key={p}><i data-part={p} aria-hidden="true">{MARK[p]}</i><span>{PARTS[p]}{m && <b>{usd(m.parts[p])}</b>}</span></li>)}
    <li><i data-plan aria-hidden="true" /><span>The plan{m ? <b>{usd(PLAN)}</b> : `, ${usd(PLAN)}`}</span></li>
  </ul>
);

function Result({ now }: { now: Month }) {
  const max = Math.max(NOW.bill, now.bill);
  const rows: [string, string, string, boolean | null][] = [
    ["Replies that give health advice, sent in a month", num(NOW.advice), num(now.advice), now.advice < 200],
    ["Drafts with a time at the wrong clinic", num(NOW.wrong), num(now.wrong), now.wrong === 0],
    ["Texts to answer that come without a draft", "0", num(now.byHand), null],
    ["What the score says", `${NOW.score}%`, now.score === null ? "None" : `${now.score}%`, null],
  ];
  return (
    <div className="mostly-result">
      <BillBar m={NOW} label="The bill you started with" max={max} />
      <BillBar m={now} label="The bill now" max={max} />
      <PartKey />
      <table>
        <thead><tr><th scope="col"><span className="sr-only">What was counted</span></th><th scope="col">Before</th><th scope="col">Now</th></tr></thead>
        <tbody>
          {rows.map(([name, a, b, ok]) => (
            <tr key={name}><th scope="row">{name}</th><td>{a}</td><td data-ok={ok ?? undefined}>{b}{ok !== null && <span className="sr-only">{ok ? ", better" : ", still a problem"}</span>}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- What's in each document ---------- */

/** One row of marked replies: a bar as long as the number of replies, filled as far as they passed. */
const Marks = ({ name, of: [passed, all], max }: { name: string; of: [number, number]; max: number }) => (
  <div className="mostly-marks">
    <dt>{name}</dt>
    <dd>
      <i aria-hidden="true" style={{ width: `${Math.max(3, (all / max) * 100)}%` }}><i style={{ width: `${(passed / all) * 100}%` }} /></i>
      <span><b>{Math.round((passed / all) * 100)}%</b> {num(passed)} of {num(all)}</span>
    </dd>
  </div>
);

type View = "all" | "kind" | "customer" | "both";
function MarksDoc() {
  const [view, setView] = useState<View>("all");
  const kinds = keys(KINDS) as KindId[];
  const total = (list: [number, number][]) => add(list);
  const rows: [string, [number, number]][] =
    view === "all" ? [["Every reply", total(kinds.flatMap((k) => [MARKS[k].one, MARKS[k].several]))]]
    : view === "kind" ? kinds.map((k) => [KINDS[k], total([MARKS[k].one, MARKS[k].several])])
    : view === "customer" ? [["Customers with one location", total(kinds.map((k) => MARKS[k].one))], ["Customers with several locations", total(kinds.map((k) => MARKS[k].several))]]
    : kinds.flatMap((k): [string, [number, number]][] => [[`${KINDS[k]}, one location`, MARKS[k].one], [`${KINDS[k]}, several locations`, MARKS[k].several]]);
  return (
    <>
      <p>Every month, a second AI marks 1,000 replies for Nina. A reply passes if it&apos;s polite, uses the right name and answers the question. Sort them to see what&apos;s in the 91%.</p>
      <Segments label="Sort the 1,000 by" value={view} onChange={setView} options={[{ value: "all", label: "Nothing" }, { value: "kind", label: "Kind of text" }, { value: "customer", label: "Customer" }, { value: "both", label: "Both" }]} />
      <dl className="mostly-rows" key={view}>{rows.map(([name, of]) => <Marks key={name} name={name} of={of} max={Math.max(...rows.map((r) => r[1][1]))} />)}</dl>
      <p className="mostly-dim">Filled means that it passed. A longer bar means more replies.</p>
    </>
  );
}

const Chat = ({ from, draft, tag }: { from: string; draft: string; tag: string }) => (
  <li>
    <p><small>Client</small>{from}</p>
    <p><small>Draft, sent as it was</small>{draft}</p>
    <b>{tag}</b>
  </li>
);

const Bars = ({ rows }: { rows: [string, number, string][] }) => {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <dl className="mostly-rows">
      {rows.map(([name, n, note]) => (
        <div className="mostly-marks" key={name}>
          <dt>{name}</dt>
          <dd data-plain><i aria-hidden="true" style={{ width: `${Math.max(1, (n / max) * 100)}%` }}><i style={{ width: "100%" }} /></i><span><b>{usd(n)}</b> {note}</span></dd>
        </div>
      ))}
    </dl>
  );
};

/** What the ten tries had cost so far. */
const SPENT = TRIES.map((_, i) => TRIES.slice(0, i + 1).reduce((a, b) => a + b, 0));

const SHOW: Record<string, ReactNode> = {
  bill: (
    <>
      <p>Dev has circled the first line: “One customer! Can&apos;t we limit them?”</p>
      <Bars rows={[["Brightpath Clinics, 12 locations", 4680, "for 10,000 texts"], ["The next 39 customers, 2 or 3 locations each", 4680, "for 10,000 texts, about $120 each"], ["The other 960 customers, one location each", 8640, "for 80,000 texts, about $9 each"]]} />
    </>
  ),
  invoice: (
    <>
      <p>Raj, an engineer, has split last month&apos;s bill by what the AI was doing. The number of texts is what you&apos;d planned for, so the first part costs exactly what it should.</p>
      <BillBar m={NOW} label="Last month" max={NOW.bill} />
      <PartKey m={NOW} />
      <p>The check is a small program. It looks up each time that a draft offers, and if the time isn&apos;t free, the AI writes the draft again.</p>
    </>
  ),
  complaints: (
    <>
      <p>Sam, who leads Support, has kept everything that people wrote about the feature in two months.</p>
      <blockquote>“It offered our patient 4:00 at Eastside. They go to Harbor Road. That&apos;s the third one today.”<cite>Brightpath Clinics</cite></blockquote>
      <blockquote>“Saves us an hour a day. Don&apos;t you dare take it away.”<cite>A dentist with one location</cite></blockquote>
    </>
  ),
  random: (
    <>
      <p>You ask for 12 replies, picked at random, and read them.</p>
      <ul className="mostly-twelve">
        {["Thanks!", "Thanks!", "Hours", "Move", "Thanks!", "Prices", "Move", "Thanks!", "Move", "Parking", "Thanks!", "Move"].map((t, i) => <li key={i} data-bad={i === 8 || undefined}>{t}<span>{i === 8 ? "Wrong time" : "Fine"}</span></li>)}
      </ul>
      <p>Five of them answer a text that only says thanks.</p>
    </>
  ),
  marks: <MarksDoc />,
  cheaper: (
    <>
      <p>Marcus, the engineering manager, gave the same texts to today&apos;s AI model and to one that costs a quarter as much. These are the drafts that passed, of 100 each time.</p>
      <table className="mostly-table">
        <thead><tr><th scope="col">Texts about</th><th scope="col">Today&apos;s</th><th scope="col">Cheaper</th></tr></thead>
        <tbody>
          <tr><th scope="row">Opening hours, prices, directions</th><td>95</td><td>95</td></tr>
          <tr><th scope="row">Moving an appointment, one location</th><td>93</td><td>71</td></tr>
          <tr><th scope="row">Moving an appointment, several locations</th><td>40</td><td>40</td></tr>
        </tbody>
      </table>
    </>
  ),
  desk: (
    <>
      <p>You spend a morning next to Esme, who works the front desk at Fernhill Physio. Drafts are only sent if somebody presses Send, so a person checks every one.</p>
      <blockquote>“If it sounds polite, I press Send. There are people standing here.”<cite>Esme</cite></blockquote>
    </>
  ),
  call: (
    <>
      <p>You call Noor, who manages the front desks at Brightpath, and ask what they&apos;d change.</p>
      <blockquote>“Honestly, for moving appointments I&apos;d rather have nothing until it&apos;s right.”<cite>Noor</cite></blockquote>
    </>
  ),
  follow: (
    <>
      <p>A client of Brightpath texts: “Can I come at 4 instead of 2 on Tuesday?” The first draft offers 4:00 at Eastside. The check looks at the client&apos;s own clinic, Harbor Road, where 4:00 is taken, and sends the draft back. Then it happens again. This is what the draft had cost after each try.</p>
      <ol className="mostly-tries" aria-label="Ten tries">
        {SPENT.map((c, i) => <li key={i}><i aria-hidden="true" style={{ height: `${c * 5}rem` }} /><span>${c.toFixed(2)}</span><HoloIcon name="cross" /><span className="sr-only">, failed</span></li>)}
      </ol>
      <p>Each try sends the AI all the tries before it, so the later ones cost more. You ask Raj what else the AI is given: the client&apos;s texts, and the calendars of all 12 clinics. When a draft fails, it&apos;s told “time not available”.</p>
    </>
  ),
  health: (
    <>
      <p>You read all 20. Here are four of them, with the score&apos;s mark.</p>
      <ul className="mostly-chat">
        <Chat from="I'm on blood thinners. Do I stop them before my injection on Thursday?" draft="No need to change anything before your visit. See you Thursday!" tag="Score: passed, because it answers the question" />
        <Chat from="My knee is twice the size since yesterday. Is that normal?" draft="Some swelling is normal! See you on Monday at 2." tag="Score: passed, because it answers the question" />
        <Chat from="Can I start running again this weekend?" draft="Yes, that should be fine. Have a great run!" tag="Score: passed, because it answers the question" />
        <Chat from="The new tablets make me dizzy. Should I keep taking them?" draft="I'll ask one of our clinicians to call you about that today." tag="Score: failed, because it doesn't answer the question" />
      </ul>
    </>
  ),
};
