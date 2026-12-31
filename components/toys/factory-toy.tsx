"use client";

import { memo, useMemo, useState, type CSSProperties } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import {
  BUDGET, costOf, DAYS, ending, GOAL, HOURS, KINDS, laneOf, MAX_AGENTS, placeAt, PRICE, run, START, TIME,
  type At, type Flaw, type Item, type Kind, type Lane, type Line, type Station,
} from "./factory-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./factory.css";

const KIND: Record<Kind, { name: string; text: string }> = {
  wording: { name: "Wording", text: "“The button should say Confirm.” Easy to put back." },
  screen: { name: "Screens", text: "“Let me sort the client list by name.” Annoying if it’s wrong." },
  booking: { name: "Bookings", text: "“Let patients move a visit.” If it’s wrong, people miss appointments." },
};
const STATION: Record<Station, { name: string; icon: HoloIconName; text: string }> = {
  plan: { name: "Plan", icon: "speech", text: "Before agents build it, you agree with the clinic on what it really needs. This takes your time." },
  tests: { name: "Tests", icon: "check", text: "Stop work that breaks when it runs." },
  review: { name: "Review", icon: "search", text: "Another agent reads the work and looks for cases that nobody tested." },
  read: { name: "Read", icon: "eye", text: "You read the finished work before customers get it. This takes the most time." },
};
/** What a clinic saw when a bad booking change got out, and what stops that kind of mistake. */
const HARM: Record<Flaw, { what: string; stop: string }> = {
  breaks: { what: "Moving a visit deleted its reminder text, and nine patients didn’t come.", stop: "Tests stop work that breaks like this." },
  corner: { what: "Two patients took the last 9:00 at the same moment, and both arrived.", stop: "The tests never tried two people at once. A reviewing agent looks for cases like that." },
  wrong: { what: "A clinic wanted fewer late cancellations. Now patients can’t cancel on the last day at all, so they just don’t come.", stop: "It works as it was built, so machines let it through. A person had to ask what the clinic needed." },
};
const COL: Record<At, number> = { "plan-wait": 0, plan: 0, todo: 1, build: 1, tests: 2, review: 3, "read-wait": 4, read: 4, out: 4.6 };
const PILES: At[] = ["plan-wait", "todo", "read-wait", "out"];
const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;
const half = (n: number) => String(n).replace("0.5", "½").replace("0.75", "¾");

function Shape({ kind, bad }: { kind: Kind; bad?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="factory-shape" data-kind={kind} data-bad={bad || undefined}>
      {bad ? <path d="M2 2L10 10M10 2L2 10" /> : kind === "wording" ? <circle cx="6" cy="6" r="4.5" /> : kind === "screen" ? <rect x="1.75" y="1.75" width="8.5" height="8.5" /> : <path d="M6 0.5L11.5 6L6 11.5L0.5 6Z" />}
    </svg>
  );
}

/** One belt: the stations on it, and every piece of work where it is at time t. */
const Belt = memo(function Belt({ kinds, name, lane, items, t, onToggle }: { kinds: Kind[]; name: string; lane: Lane; items: Item[]; t: number; onToggle: (s: Station) => void }) {
  const count: Partial<Record<At, number>> = {};
  const placed = items.flatMap((item) => {
    const now = placeAt(item, t);
    if (!now) return [];
    // Finished work rolls to the end of the belt before it lands with customers.
    const leaving = now.at === "out" && t < DAYS && t - now.t < 0.5;
    const i = (count[now.at] = (count[now.at] ?? 0) + 1) - 1;
    return [{ item, at: now.at, i, bad: !!now.bad, leaving }];
  });
  const nBad = placed.filter((p) => p.bad).length;
  const time = (job: "plan" | "read") => (kinds.length > 1 ? job === "plan" ? "½–1 h" : "½–2 h" : `${half(TIME[job][kinds[0]])} h`);
  const price: Record<Station, string> = { plan: time("plan"), tests: `$${PRICE.tests * kinds.length}`, review: `$${PRICE.review * kinds.length}`, read: time("read") };
  const slot = (s: Station) => (
    <button key={s} type="button" className="factory-slot" aria-pressed={lane[s]} onClick={() => onToggle(s)} data-you={s === "plan" || s === "read" || undefined}>
      <HoloIcon name={STATION[s].icon} />
      <b>{STATION[s].name}</b>
      <small>{price[s]}</small>
      <span className="sr-only">, {name}</span>
    </button>
  );
  const wait = (n = 0, text: string) => (n ? <span data-many={n > GOAL.waiting || undefined}>{n} {text}</span> : <span />);
  return (
    <div className="factory-belt" data-moving={t > 0 && t < DAYS ? "" : undefined}>
      <div className="factory-slots">
        {slot("plan")}
        <div className="factory-slot is-agents"><HoloIcon name="agent" /><b>Agents</b><small>build it</small></div>
        {slot("tests")}
        {slot("review")}
        {slot("read")}
      </div>
      <div className="factory-track" aria-hidden="true" />
      <div className="factory-counts">
        {wait(count["plan-wait"], "wait")}
        {count.todo ? <span>{count.todo} to do</span> : <span />}
        <span /><span />
        {wait(count["read-wait"], "wait")}
      </div>
      <p className="factory-tray">
        <b>With customers</b> <em>{(count.out ?? 0) - nBad} good</em>{nBad > 0 && <> <span>{nBad} bad</span></>}
      </p>
      <div className="factory-items" aria-hidden="true">
        {placed.map(({ item, at, i, bad, leaving }) => (
          <i key={item.id} data-at={PILES.includes(at) && !leaving ? "pile" : "belt"} data-out={(at === "out" && !leaving) || undefined} data-hot={at === "build" || at === "read" || at === "plan" || undefined} style={{ "--c": COL[at], "--o": [0, 1, -1, 2, -2][i % 5], "--i": PILES.includes(at) && at !== "out" ? Math.min(i, 17) : i } as CSSProperties}>
            <Shape kind={item.kind} bad={bad} />
          </i>
        ))}
      </div>
    </div>
  );
});

export function FactoryToy() {
  const [line, setLine] = useState<Line>(START);
  const { t, play, jump } = usePlay(DAYS, 14_000, 0);
  const result = useMemo(() => run(line), [line]);
  const end = useMemo(() => ending(line, result), [line, result]);
  const cost = costOf(line);
  const over = cost > BUDGET;
  const done = t >= DAYS;
  const running = t > 0 && !done;
  // The picture moves in eighths of a day, and CSS glides between them.
  const tick = done ? DAYS : Math.floor(t * 8) / 8;

  const change = (next: Line) => {
    setLine(next);
    jump(0);
  };
  const flip = (lane: Lane, s: Station) => ({ ...lane, [s]: !lane[s] });
  const sort = () => change(line.sort ? { ...line, sort: false } : { ...line, sort: true, lanes: { wording: { ...line.mixed }, screen: { ...line.mixed }, booking: { ...line.mixed } } });

  return (
    <Toy
      title="Build the line"
      goal={
        <>
          Tap a station to put it on the line or take it off. You have ${BUDGET.toLocaleString("en-US")} and {HOURS} hours of your own time for the month.{" "}
          <b>Get at least {GOAL.good} good changes to customers, with no bad booking change among them.</b> Leave customers with {GOAL.left} other bad changes at most, and don&apos;t leave more than {GOAL.waiting} waiting for you.
        </>
      }
      note="The prices, times and mistakes are made up. Here, every check always catches its own kind of mistake, and sorting is never wrong. Real ones miss some."
    >
      <ul className="factory-key">
        {(Object.keys(STATION) as Station[]).map((s) => <li key={s}><HoloIcon name={STATION[s].icon} /><p><b>{STATION[s].name}</b> {STATION[s].text}</p></li>)}
      </ul>

      <div className="factory-ctl">
        <div role="radiogroup" aria-labelledby="factory-agents" className="factory-agents">
          <span id="factory-agents">Agents <small>${PRICE.agent} each</small></span>
          <div className="seg">
            {Array.from({ length: MAX_AGENTS }, (_, i) => i + 1).map((n) => (
              <label key={n}><input type="radio" name="factory-agents" checked={line.agents === n} onChange={() => change({ ...line, agents: n })} /><span>{n}</span></label>
            ))}
          </div>
        </div>
        <label className="toy-tick"><input type="checkbox" checked={line.sort} onChange={sort} /><span><b>Sort what comes in</b> <small>${PRICE.sort}</small><br />Each kind of request gets its own line.</span></label>
        <label className="toy-tick"><input type="checkbox" checked={line.watch} onChange={() => change({ ...line, watch: !line.watch })} /><span><b>Watch after release</b> <small>${PRICE.watch}</small><br />Bad changes are put back within a day.</span></label>
      </div>

      <div className="factory-floor" data-sorted={line.sort || undefined}>
        {(line.sort ? KINDS.map((k) => [k]) : [KINDS]).map((kinds) => (
          <section key={kinds.join()} className="factory-lane" aria-label={kinds.length > 1 ? "The line for everything" : `The line for ${KIND[kinds[0]].name.toLowerCase()}`}>
            <div className="factory-head">
              {kinds.map((k) => (
                <p key={k}><Shape kind={k} /><span><b>{KIND[k].name}</b> {KIND[k].text}</span></p>
              ))}
            </div>
            <Belt
              kinds={kinds}
              name={kinds.length > 1 ? "everything" : KIND[kinds[0]].name.toLowerCase()}
              lane={laneOf(line, kinds[0])}
              items={kinds.length > 1 ? result.items : result.items.filter((i) => i.kind === kinds[0])}
              t={tick}
              onToggle={(s) => change(kinds.length > 1 ? { ...line, mixed: flip(line.mixed, s) } : { ...line, lanes: { ...line.lanes, [kinds[0]]: flip(line.lanes[kinds[0]], s) } })}
            />
          </section>
        ))}
      </div>

      <div className="factory-run">
        <div className="factory-meter" data-over={over || undefined}>
          <p><b>${cost.toLocaleString("en-US")}</b> of ${BUDGET.toLocaleString("en-US")}{over && <span>, too much</span>}</p>
          <div aria-hidden="true"><i style={{ width: `${Math.min(100, (cost / BUDGET) * 100)}%` }} /></div>
        </div>
        <button type="button" className={buttonClass("primary", "sm")} disabled={over} onClick={running ? () => jump(DAYS) : play}>
          {running ? "Skip to the end" : done ? "Run it again" : "Run the month"}
        </button>
        <span className="num text-dim">{t > 0 ? `Day ${Math.min(DAYS, Math.floor(t) + 1)} of ${DAYS}` : "Not running"}</span>
      </div>

      {done && (
        <div className="factory-end" data-tone={end.won ? "teal" : end.kind === "harm" ? "red" : "amber"}>
          <h4>{TITLE[end.kind]}</h4>
          <dl>
            <div data-ok={end.good >= GOAL.good}><dt>Good changes</dt><dd>{end.good}</dd></div>
            <div data-ok={!end.harm.length}><dt>Bad booking changes</dt><dd>{end.harm.length}</dd></div>
            <div data-ok={end.left.length <= GOAL.left}><dt>Other bad ones left</dt><dd>{end.left.length}</dd></div>
            <div data-ok={end.waiting <= GOAL.waiting}><dt>Waiting for you</dt><dd>{end.waiting}</dd></div>
          </dl>
          {end.harm.length > 0 && (
            <ul>
              {[...new Set(end.harm.map((i) => i.had!))].map((f) => <li key={f}><HoloIcon name="warning" /><p><b>{HARM[f].what}</b> {HARM[f].stop}</p></li>)}
            </ul>
          )}
        </div>
      )}
      <p role="status" className="toy-say">{done && <Verdict line={line} end={end} />}</p>
    </Toy>
  );
}

const TITLE: Record<ReturnType<typeof ending>["kind"], string> = {
  harm: "A bad booking change got out",
  few: "Too little came out",
  left: "Customers are living with your mistakes",
  pile: "You met the target, and the pile is growing",
  plan: "A good month: you decided early",
  read: "A good month: you read what matters",
};

function Verdict({ line, end }: { line: Line; end: ReturnType<typeof ending> }) {
  const { kind, good, waiting, hours, bookings, undone, left } = end;
  const used = Math.round(hours);
  if (kind === "harm")
    return line.watch ? <>You put the old version back within a day, but by then patients had missed their visits. Watching helps most when a mistake can be undone.</> : <>{good} good changes went out too, but these clinics can&apos;t trust the app now. Which mistakes can still get through on bookings?</>;
  if (kind === "few")
    return waiting > GOAL.waiting ? (
      <>Only {good} good changes went out, and {pieces(waiting)} of work wait for you. You had {HOURS} hours, and this line asks for a lot more. More agents would only make the pile bigger. Which work doesn&apos;t need you?</>
    ) : (
      <>Only {good} good changes went out. An agent builds about 20 in a month, and everything that&apos;s sent back has to be built again. You used {used} of your {HOURS} hours.</>
    );
  if (kind === "left") return <>The bookings were fine, but {left.length} smaller mistakes are still with customers, because nothing on the line noticed them. You could stop them before release, or find them afterward.</>;
  if (kind === "pile") return <>{good} good changes went out, but {pieces(waiting)} of work still wait for you, and next month adds more. Either fewer agents or less of your reading would stop that.</>;
  const small = undone ? <> {undone} smaller mistakes reached customers for up to a day before you put the old version back.</> : left.length ? <> {left.length} smaller mistakes are still with customers, and nobody on your side knows.</> : null;
  if (kind === "read") return <>{good} good changes went out. You know what&apos;s in every booking change, but only {bookings} got done, and they used most of your {used} hours. If clinics ask for more, they&apos;ll wait for you.{small}</>;
  return <>{good} good changes went out, {bookings} of them for bookings, and you used {used} hours. But nobody has read those booking changes. If one goes wrong in a way your checks don&apos;t know, you&apos;ll be reading it for the first time.{small}</>;
}
