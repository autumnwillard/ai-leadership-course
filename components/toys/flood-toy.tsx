"use client";

import Link from "next/link";
import { Fragment, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { EvidenceDesk, ProveIt } from "./desk";
import { EMPTY_DESK, hoursLeft } from "./desk-model";
import {
  BEFORE, BUDGET, BY_TEAM, call, CAUSES, DECEMBER, DOCS, doubts, ending, GOAL, halfYear, HOURS, known, LESSONS, MONTHS, NO_CASE, NO_CHANGE, PAUSE, POINTS, READ, revisit, ROOM, START, TEAMS, VERDICTS,
  type Answer, type Case, type Flow, type LessonId, type Month, type Plan,
} from "./flood-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "./flood.css";

type Phase = "desk" | "settle" | "plan" | "winter" | "spring";
const TOP: Record<Phase, string> = { desk: "The day before you see Odile", settle: "Odile has two questions", plan: "Plan the next six months", winter: "January and February", spring: "March to June" };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

export function FloodToy() {
  const [phase, setPhase] = useState<Phase>("desk");
  const [desk, setDesk] = useState(EMPTY_DESK);
  const [mine, setMine] = useState<Case>(NO_CASE);
  const [says, setSays] = useState<Answer[]>([]);
  const [plan, setPlan] = useState<Plan>(NO_CHANGE);
  /** The plan that January and February have already gone by with. */
  const [first, setFirst] = useState<Plan | null>(null);
  const [missed, setMissed] = useState<LessonId[]>([]);
  const winter = usePlay(PAUSE, 4400, PAUSE);
  const spring = usePlay(MONTHS.length - PAUSE, 7200, MONTHS.length - PAUSE);
  const top = useRef<HTMLHeadingElement>(null);

  const left = hoursLeft(DOCS, HOURS, desk.read);
  const months = halfYear(first ?? plan, plan);
  const at = phase === "winter" ? winter.t : phase === "spring" ? PAUSE + spring.t : first ? PAUSE : 0;
  const settled = (phase === "winter" && winter.t >= PAUSE) || (phase === "spring" && at >= MONTHS.length);
  const end = phase === "spring" && settled ? ending(first ?? plan, plan) : null;
  const miss = (ids: LessonId[]) => setMissed((m) => [...new Set([...m, ...ids])]);

  function go(to: Phase, more?: () => void) {
    flushSync(() => {
      setPhase(to);
      setSays([]);
      more?.();
    });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }
  function answer() {
    const d = doubts(mine, desk.pins);
    if (!d.length) return go("plan");
    setSays(d);
    miss(revisit(mine));
  }
  function start() {
    if (first) return goOn();
    go("winter", () => setFirst(plan));
    winter.play();
  }
  function goOn() {
    miss(ending(first ?? plan, plan).revisit);
    go("spring");
    spring.play();
  }
  const change = (p: Partial<Case>) => { setMine({ ...mine, ...p }); setSays([]); };
  const over = () => { setDesk(EMPTY_DESK); setMine(NO_CASE); setPlan(NO_CHANGE); setFirst(null); setMissed([]); };

  return (
    <Toy
      title="Why everybody is waiting"
      goal={
        <>
          You have eight hours, which is enough for a little more than half of what there is to look at. Some papers will seem to say opposite things. Pin the findings you&apos;ll need, and then plan six months. <b>Can you explain why everybody is waiting, and get more to theaters by June?</b>
        </>
      }
      note="Footlight, its theaters and all the numbers are invented."
    >
      <div className="flood">
        <h4 ref={top} tabIndex={-1} className="flood-top">{first && phase === "plan" ? "Change the plan from March" : TOP[phase]}</h4>

        {phase === "desk" && (
          <>
            <EvidenceDesk docs={DOCS} hours={HOURS} room={ROOM} state={desk} onChange={setDesk} show={SHOW} />
            <div className="toy-row">
              <Button size="sm" disabled={desk.pins.length < 3} onClick={() => go("settle")}>See Odile</Button>
              <span className="flood-dim">{desk.pins.length < 3 ? "You'll need at least three findings on your board." : "You can come back for anything you have time for."}</span>
            </div>
          </>
        )}

        {phase === "settle" && (
          <>
            <Choices legend="“Is AI working for us?”" list={keys(VERDICTS).map((id) => ({ id, text: VERDICTS[id] }))} value={mine.verdict} onChange={(verdict) => change({ verdict })} />
            <Choices legend="“And why is everybody waiting?”" list={keys(CAUSES).map((id) => ({ id, text: CAUSES[id] }))} value={mine.cause} onChange={(cause) => change({ cause })} />
            <p><b>“How do you know?”</b> Choose one finding that shows whether AI is working, and two from different papers that back up your reason.</p>
            <ProveIt docs={DOCS} pins={desk.pins} points={POINTS} proof={mine.proof} onProof={(proof) => change({ proof })} />
            <div role="status" className="flood-says">
              {says.length > 0 && (
                <>
                  <p><b>{2 - says.length} of 2 settled.</b> Odile says:</p>
                  <ul>{says.map((a) => <li key={a.point}><HoloIcon name="speech" /><span><b>{a.point === "working" ? "Is AI working?" : "Why is everybody waiting?"}</b>{a.says}</span></li>)}</ul>
                </>
              )}
            </div>
            <div className="toy-row">
              <Button size="sm" onClick={answer}>Answer Odile</Button>
              <Button size="sm" variant="ghost" onClick={() => go("desk")}>{`Back to the desk (${left} ${left === 1 ? "hour" : "hours"} left)`}</Button>
              {left < 2 && says.length > 0 && <Button size="sm" variant="ghost" onClick={() => go("desk", over)}>Start the day over</Button>}
            </div>
          </>
        )}

        {(phase === "plan" || phase === "winter" || phase === "spring") && (
          <>
            {phase === "plan" && !first && (
              <p>Odile agrees with you. “So what do we do? By June, I&apos;d like theaters to get {GOAL.got} things a month. I want no more than {GOAL.broke} releases that break something, and nobody should wait more than {GOAL.wait} days to have a change read.” This is where you are at the end of December:</p>
            )}
            {phase === "plan" && first && <p>January and February are over. What changes on the first of March?</p>}
            <Flows months={months} at={at} />
            {phase !== "plan" && <Chart months={months} at={at} />}
          </>
        )}

        {phase === "plan" && (
          <>
            <Choices legend="How much may people start?" list={known(START, desk.read)} value={plan.start} onChange={(s) => setPlan({ ...plan, start: s })} />
            {plan.start !== "off" && (
              <>
                <Choices legend="What happens on Seats and Money before a change is sent in?" list={known(BEFORE, desk.read)} value={plan.before} onChange={(b) => setPlan({ ...plan, before: b })} />
                <Choices legend="Who reads it?" list={READ} value={plan.read} onChange={(r) => setPlan({ ...plan, read: r })} />
              </>
            )}
            {(known(START, desk.read).length < START.length || known(BEFORE, desk.read).length < BEFORE.length) && <p className="flood-dim">There&apos;s at least one more idea in the papers you haven&apos;t read.</p>}
            {first?.before === "build" && first.start !== "off" && (plan.before !== "build" || plan.start === "off") && <p className="flood-warn">The practice theaters won&apos;t be finished.</p>}
            <div className="toy-row">
              <Button size="sm" onClick={start}>{first ? "Run March to June" : "Run January and February"}</Button>
              <Button size="sm" variant="ghost" onClick={() => go("desk", () => setFirst(null))}>Look at the evidence again</Button>
            </div>
          </>
        )}

        {phase === "winter" && (
          <div role="status" className="flood-end" data-tone="cyan">
            {settled && (
              <>
                <h5>Odile calls at the end of February</h5>
                <p>{call(plan)}</p>
              </>
            )}
          </div>
        )}
        {phase === "winter" && settled && (
          <div className="toy-row">
            <Button size="sm" onClick={goOn}>Go on with this plan</Button>
            <Button size="sm" variant="ghost" onClick={() => go("plan")}>Change the plan</Button>
          </div>
        )}

        {phase === "spring" && (
          <div role="status" className="flood-end" data-tone={end ? (end.good ? "teal" : "amber") : "cyan"}>
            {end && (
              <>
                <h5><HoloIcon name={end.good ? "check" : "warning"} />{end.title}</h5>
                <Goals m={end.months[5]} />
                <p>{end.text}</p>
                <p className="flood-cost"><b>{end.good ? "What it cost" : "Where that leaves you"}</b>{end.cost}</p>
              </>
            )}
          </div>
        )}
        {end && (
          <>
            {end.good && <p>There&apos;s another good plan, and it costs something different. Go back to January to compare them, or try one of the ideas you didn&apos;t like.</p>}
            {missed.length > 0 && (
              <div className="flood-again">
                <h5>{end.good ? "Where you got stuck on the way" : "Lessons that would help here"}</h5>
                <ul>{missed.map((id) => <li key={id}><Link href={LESSONS[id].href}>{LESSONS[id].name}</Link>, for {LESSONS[id].for}</li>)}</ul>
              </div>
            )}
            <div className="toy-row">
              <Button size="sm" onClick={() => go("plan", () => setFirst(null))}>Go back to January</Button>
              <Button size="sm" variant="ghost" onClick={() => go("desk", over)}>Start the case over</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}

function Choices<T extends string>({ legend, list, value, onChange }: { legend: string; list: { id: T; text: string; note?: string }[]; value: T | null; onChange: (id: T) => void }) {
  const name = useId();
  return (
    <fieldset className="flood-pick">
      <legend>{legend}</legend>
      {list.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.text}{o.note && <small>{o.note}</small>}</span>
        </label>
      ))}
    </fieldset>
  );
}

/* ---------- The flow of changes, which moves while the months run ---------- */

/** One square stands for this many waiting changes. */
const SQUARE = 5;
const LAST = MONTHS.length - 1;

function Flows({ months, at }: { months: Month[]; at: number }) {
  const i = Math.min(LAST, Math.max(0, Math.ceil(at) - 1));
  const part = at === 0 ? 1 : at - i;
  const before = i === 0 ? DECEMBER : months[i - 1];
  const now = at === 0 ? DECEMBER : months[i];
  const moving = at > 0 && !Number.isInteger(at);
  return (
    <div className="flood-flows" data-moving={moving || undefined}>
      <p className="flood-month"><b>{at === 0 ? "December" : MONTHS[i]}</b></p>
      <Lane name="Seats and Money" people="20 engineers" was={before.pair} now={now.pair} part={part} />
      <Lane name="Door" people="10 engineers" was={before.door} now={now.door} part={part} />
      <ul className="flood-key">
        <li><i data-k="line" aria-hidden="true" />{SQUARE} changes waiting to be read</li>
        <li><i data-k="back" aria-hidden="true" />Sent back, to be read again</li>
        <li><i data-k="got" aria-hidden="true" />A thing that theaters asked for</li>
        <li><i data-k="broke" aria-hidden="true" />A release that broke something</li>
      </ul>
    </div>
  );
}

function Lane({ name, people, was, now, part }: { name: string; people: string; was: Flow; now: Flow; part: number }) {
  const line = Math.round(was.line + (now.line - was.line) * part);
  const got = Math.round(now.got), broke = Math.round(now.broke), back = Math.round(now.back / 10) * 10;
  const lit = Math.floor(got * part + 0.001), bad = Math.floor(broke * part + 0.001);
  return (
    <section className="flood-lane" aria-label={name}>
      <h5>{name} <small>{people}</small></h5>
      <div className="flood-road">
        <div className="flood-line">
          <p><b>{line}</b> {line === 1 ? "change waits" : "changes wait"}</p>
          <div aria-hidden="true">{Array.from({ length: Math.ceil(line / SQUARE) }, (_, k) => <i key={k} />)}</div>
        </div>
        <div className="flood-reader">
          <HoloIcon name={now.reads ? "eye" : "agent"} />
          <p>{now.reads ? <><b>{Math.round(now.reads / 10) * 10}</b> readings</> : "Nobody reads"}</p>
        </div>
        <div className="flood-back" style={{ "--w": `${Math.max(3, now.back / 9)}px` } as CSSProperties} data-none={back === 0 || undefined}>
          <span aria-hidden="true" className="amb" />
          <p><b>{back}</b> sent back</p>
        </div>
        <div className="flood-out">
          <p><b>{lit}</b> {lit === 1 ? "thing" : "things"} for theaters</p>
          <p className="flood-broke">{bad > 0 && <><b className="is-bad">{bad}</b> {bad === 1 ? "release" : "releases"} broke something</>}</p>
          <div aria-hidden="true">
            {Array.from({ length: got }, (_, k) => <i key={k} data-lit={k < lit || undefined} />)}
            {Array.from({ length: bad }, (_, k) => <i key={`b${k}`} data-bad />)}
          </div>
        </div>
      </div>
    </section>
  );
}

/** A column for each month that's over, with two rows of numbers under it. */
function Chart({ months, at }: { months: Month[]; at: number }) {
  const all = [DECEMBER, ...months];
  const max = Math.max(...months.map((m) => m.got), GOAL.got + 10);
  const name = (i: number) => (i ? MONTHS[i - 1] : "December");
  const row = (label: string, of: (m: Month) => number, most: number) => (
    <>
      <p>{label}</p>
      <ol>{all.map((m, i) => <li key={i} data-bad={(i <= at && of(m) > most) || undefined}><span className="sr-only">{name(i)}: </span>{i <= at ? of(m) : <span aria-label="not yet" role="img">·</span>}</li>)}</ol>
    </>
  );
  return (
    <div className="flood-chart">
      <p>Things that theaters got <small>The dashed line is the {GOAL.got} that Odile wants</small></p>
      <ol className="flood-cols" style={{ "--goal": GOAL.got / max } as CSSProperties}>
        {all.map((m, i) => (
          <li key={i} data-ok={(i <= at && m.got >= GOAL.got) || undefined}>
            <div>{i <= at && <><b>{m.got}</b><i aria-hidden="true" style={{ height: `${(m.got / max) * 82}%` }} /></>}</div>
            <span>{name(i).slice(0, 3)}</span>
          </li>
        ))}
      </ol>
      {row("Releases that broke something", (m) => m.broke, GOAL.broke)}
      {row("Days until a change is read, on Seats and Money", (m) => m.wait, GOAL.wait)}
    </div>
  );
}

function Goals({ m }: { m: Month }) {
  const rows: [string, string, boolean | null][] = [
    ["Things theaters get in a month", `${m.got}`, m.got >= GOAL.got],
    ["Releases that break something", `${m.broke}`, m.broke <= GOAL.broke],
    ["Days until a change is read", m.wait < 1 ? "Under 1" : `${m.wait}`, m.wait <= GOAL.wait],
    [`The bill (${usd(BUDGET)} was planned)`, usd(m.bill), null],
  ];
  return (
    <dl className="flood-goals">
      {rows.map(([name, n, ok]) => <div key={name} data-ok={ok ?? undefined}><dt>{name}</dt><dd>{n}{ok !== null && <span className="sr-only">{ok ? ", as Odile wanted" : ", not what Odile wanted"}</span>}</dd></div>)}
    </dl>
  );
}

/* ---------- What's in each document ---------- */

/** One row for each team, with a bar for every number in it. */
function ByTeam({ rows, max, key2 }: { rows: { name: string; bars: [string, number, string][] }[]; max: number; key2?: ReactNode }) {
  return (
    <>
      {key2}
      <dl className="flood-bars">
        {rows.map((r) => (
          <Fragment key={r.name}>
            <dt>{r.name}</dt>
            {r.bars.map(([label, n, tone]) => <dd key={label} data-t={tone}><i aria-hidden="true" style={{ width: `${(n / max) * 100}%` }} /><span>{label}</span></dd>)}
          </Fragment>
        ))}
      </dl>
    </>
  );
}
const BACKS: [string, string][] = [
  ["Seats", "“Row K is missing from the seat map.”"],
  ["Money", "“If you press Refund twice, it pays twice.”"],
  ["Seats", "“The Buy button does nothing on a phone.”"],
  ["Money", "“The prices are in pounds. This theater is in Ohio.”"],
  ["Money", "“Schools pay after the show, so don't cancel their seats.”"],
  ["Seats", "“The page is empty if a show has no intermission.”"],
  ["Seats", "“It only works if the theater has a balcony.”"],
  ["Money", "“There's no date on the receipt.”"],
  ["Seats", "“We promised theaters not to show how many seats are left.”"],
  ["Money", "“The total is wrong as soon as you add a second ticket.”"],
];

const SHOW: Record<string, ReactNode> = {
  report: (
    <>
      <p>Anders runs engineering. This is the page they showed the board: how many changes were sent in each month, and what engineers think.</p>
      <ByTeam max={720} rows={[{ name: "September", bars: [["240 changes", 240, "dim"]] }, { name: "October, when agents arrived", bars: [["430 changes", 430, "cyan"]] }, { name: "November", bars: [["600 changes", 600, "cyan"]] }, { name: "December", bars: [["720 changes", 720, "cyan"]] }]} />
      <p>“We&apos;ve tripled. All we need now is more people to read it all.”</p>
    </>
  ),
  theaters: (
    <>
      <p>The support team keeps a list of everything that theaters ask for, and ticks it off when they have it. You count the ticks for each engineering team.</p>
      <ByTeam max={34} rows={TEAMS.map((t, i) => ({ name: t, bars: [[`September: ${BY_TEAM.september[i]}`, BY_TEAM.september[i], "dim"], [`December: ${BY_TEAM.december[i]}`, BY_TEAM.december[i], BY_TEAM.december[i] > BY_TEAM.september[i] ? "teal" : "amber"]] }))} />
      <p>At the bottom, somebody has written: “The theater in Dayton asked for wheelchair seats in October. It&apos;s still waiting to be read.”</p>
    </>
  ),
  bill: (
    <>
      <p>Imre looks after the money. They planned {usd(BUDGET)} for agents in December, and it came to $54,000. There&apos;s a red circle around the first line.</p>
      <ByTeam max={25000} rows={TEAMS.map((t, i) => ({ name: `${t}, 10 engineers`, bars: [[usd(BY_TEAM.bill[i]), BY_TEAM.bill[i], i ? "cyan" : "amber"]] }))} />
      <p>“If nobody could spend more than $1,200 a month, we&apos;d be on plan. Door is twice over that.”</p>
    </>
  ),
  line: (
    <>
      <p>This is the list of changes that are waiting for somebody to read them, on the last day of December.</p>
      <table className="flood-table">
        <thead><tr><th scope="col">Team</th><th scope="col">Waiting</th><th scope="col">Days</th><th scope="col">Read in a day</th></tr></thead>
        <tbody>
          <tr><th scope="row">Door</th><td>0</td><td>0.2</td><td>9</td></tr>
          <tr><th scope="row">Seats</th><td>60</td><td>6</td><td>10</td></tr>
          <tr><th scope="row">Money</th><td>60</td><td>6</td><td>10</td></tr>
        </tbody>
      </table>
      <p>Two people on each team do the reading. In September, nothing waited longer than a day.</p>
    </>
  ),
  kinds: (
    <>
      <p>When a reader sends a change back, the engineer&apos;s agent repairs it and sends it in again. Anders&apos;s report counts that as another change. So you sort December&apos;s 720 into first tries and later ones.</p>
      <ByTeam max={170} rows={TEAMS.map((t, i) => ({ name: t, bars: [[`${BY_TEAM.first[i]} first tries`, BY_TEAM.first[i], "cyan"], [`${BY_TEAM.again[i]} later tries`, BY_TEAM.again[i], "amber"]] }))} />
    </>
  ),
  broke: (
    <>
      <p>A release is when the changes that have been read go out to theaters. Eight releases broke something in December, and in September it was two. On one Saturday, a theater sold the same 40 seats twice.</p>
      <ByTeam max={8} rows={TEAMS.map((t, i) => ({ name: t, bars: [[`${BY_TEAM.broke[i]} of the 8`, BY_TEAM.broke[i], i ? "amber" : "teal"]] }))} />
    </>
  ),
  trial: (
    <>
      <p>An AI reviewer is an agent that reads other agents&apos; changes and writes comments on them. It costs $6,000 a month. Anders tried one for a week, on 50 old changes that people had sent back, to see if it would notice the same things.</p>
      <div className="flood-fifty" role="img" aria-label="20 of 50 squares are filled">{Array.from({ length: 50 }, (_, i) => <i key={i} data-on={i < 20 || undefined} />)}</div>
      <p>It did well when the mistake was in the code itself, like a sum that came out wrong. It said nothing about a button that was hidden behind a picture.</p>
    </>
  ),
  back: (
    <>
      <p>You pick ten changes that came back in December, and copy out what the reader wrote on each of them.</p>
      <ul className="flood-notes">{BACKS.map(([t, q]) => <li key={q}><small>{t}</small>{q}</li>)}</ul>
      <p>Each one took the agent about ten minutes to repair. Then it went to the end of the line and waited another six days.</p>
    </>
  ),
  reader: (
    <>
      <p>Sven is one of the two people who read for the Seats team. For each change, they start the app, click through it, and then read the code. That takes an hour and a half. By five o&apos;clock they&apos;ve done five.</p>
      <blockquote>“This one&apos;s here for the third time. I&apos;ll just look at what they changed.”<cite>Sven, at half past four</cite></blockquote>
    </>
  ),
  door: (
    <>
      <p>Door makes the part of the app that scans tickets. When you visit, an agent is letting 80 made-up people into a made-up theater. Two of them have the same ticket, and one has a cracked phone. The agent finds that the cracked phone doesn&apos;t scan, repairs it, and tries again. Only then does it send the change in.</p>
      <blockquote>“It isn&apos;t clever. We just wrote down everything that goes wrong on a Saturday night.”<cite>Tova, who reads for Door</cite></blockquote>
    </>
  ),
};
