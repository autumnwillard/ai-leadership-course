"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import {
  costOf, daysIn, ending, eventsIn, LIMIT, listOf, NEED, PIECES, START, stateOf, SUMMERS, WEEK, WEEKS,
  type Kind, type PieceId, type State, type Way, type Ways,
} from "./harbor-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./harbor.css";

const CHOICES: { id: Way; name: string }[] = [{ id: "old", name: "Leave it" }, { id: "ship", name: "Ship it" }, { id: "learn", name: "Ship and learn it" }];
const STATE: Record<State, string> = { old: "Old version", dark: "Nobody knows it", known: "Somebody knows it" };
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const TITLE: Record<Kind, string> = {
  stuck: "You spent the summer finding out how it works",
  few: "Everybody waited for the rest",
  lucky: "It went well, and part of that was luck",
  kept: "A good summer, with one job left for later",
  ready: "A good summer",
};
const TONE: Record<Kind, string> = { stuck: "red", few: "amber", lucky: "amber", kept: "teal", ready: "teal" };

/** Each building on a 100 by 84 grid: its walls, and its windows as [x, y, width, height]. */
const BUILDINGS: Record<PieceId, { walls: ReactNode; windows: [number, number, number, number][] }> = {
  prices: { walls: <path d="M20 82V40H80V82M14 40L22 28H78L86 40ZM34 28V40M50 28V40M66 28V40" />, windows: [[28, 48, 44, 14]] },
  map: { walls: <path d="M36 82L41 34H59L64 82ZM35 34H65M38 34V22H62V34M36 22L50 10L64 22ZM39 52H61" />, windows: [[43, 25, 14, 7], [46, 40, 8, 7], [46, 60, 8, 9]] },
  times: { walls: <path d="M28 82V30L50 14L72 30V82M28 52H72M50 28A9 9 0 1 0 50 46A9 9 0 1 0 50 28M50 32V37H54" />, windows: [[34, 58, 9, 12], [57, 58, 9, 12]] },
  refunds: { walls: <path d="M12 82V76H88V82M16 76V42H84V76M10 42L50 20L90 42ZM26 42V76M42 42V76M58 42V76M74 42V76" />, windows: [[30, 50, 8, 18], [46, 50, 8, 18], [62, 50, 8, 18]] },
  plan: { walls: <path d="M18 82V46H82V82M12 46L30 32H70L88 46ZM40 32V20H60V32M37 20L50 10L63 20Z" />, windows: [[25, 54, 10, 14], [45, 54, 10, 14], [65, 54, 10, 14], [46, 23, 8, 6]] },
  chart: { walls: <path d="M16 82V56H38V82M38 82V38H60V82M60 82V20H84V82" />, windows: [[22, 62, 10, 7], [44, 46, 10, 7], [44, 62, 10, 7], [67, 28, 10, 7], [67, 44, 10, 7], [67, 60, 10, 7]] },
  seats: { walls: <path d="M8 58H92L80 80H20ZM24 58V42H76V58M34 42V28H60V42M66 42V24H74V42" />, windows: [[30, 47, 8, 6], [45, 47, 8, 6], [60, 47, 8, 6], [40, 32, 14, 6]] },
  bikes: { walls: <path d="M12 82V44L88 34V82M8 45L92 33M32 60A9 9 0 1 0 32 78A9 9 0 1 0 32 60M60 60A9 9 0 1 0 60 78A9 9 0 1 0 60 60M32 69L41 57H54L60 69M46 69L54 57" />, windows: [[68, 44, 13, 8]] },
  lost: { walls: <path d="M26 82V46H74V82M20 47L50 24L80 47M62 33V24H69V38" />, windows: [[33, 54, 12, 10], [55, 54, 12, 10]] },
};

function Building({ id, state, broken }: { id: PieceId; state: State; broken?: boolean }) {
  const b = BUILDINGS[id];
  return (
    <svg viewBox="0 0 100 84" aria-hidden="true" className="harbor-b" data-state={state} data-broken={broken || undefined}>
      <ellipse className="harbor-halo" cx="50" cy="56" rx="48" ry="28" />
      <g className="harbor-walls">{b.walls}</g>
      <g className="harbor-win">{b.windows.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} />)}</g>
      {state !== "old" && <path className="harbor-flag" d="M8 84V6H22L18 11L22 16H8" />}
      {broken && <path className="harbor-hit" d="M88 2L78 18H88L80 32" />}
    </svg>
  );
}

/** The whole harbor. A window is lit while somebody knows how that part works. */
function Harbor({ ways, broken, at }: { ways: Ways; broken?: PieceId; at: number }) {
  return (
    <div className="harbor-scene">
      <svg viewBox="0 0 640 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="harbor-sky">
        {[[30, 20], [92, 46], [150, 14], [214, 34], [288, 12], [340, 44], [402, 22], [470, 10], [604, 52], [580, 14]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} />)}
        <path className="is-moon" d="M534 16A15 15 0 1 0 548 40A12 12 0 0 1 534 16" />
        <path className="is-hill" d="M0 96L70 62L130 88L220 44L320 92L410 58L500 90L570 66L640 94" />
      </svg>
      <ul aria-label="The harbor">
        {PIECES.map((p) => {
          const state = stateOf(ways[p.id]);
          return (
            <li key={p.id} data-state={state} data-broken={broken === p.id || undefined}>
              <Building id={p.id} state={state} broken={broken === p.id} />
              <b>{p.name}</b>
              <small>{STATE[state]}</small>
            </li>
          );
        })}
      </ul>
      <div className="harbor-sea" aria-hidden="true">
        <svg viewBox="0 0 48 20" style={{ left: `${(at / 6) * 100}%`, transform: `translateX(-${(at / 6) * 100}%)` }}><path d="M3 11H45L39 18H9ZM13 11V5H33V11M20 5V1H26V5" /></svg>
      </div>
    </div>
  );
}

export function HarborToy() {
  const [ways, setWays] = useState<Ways>(START);
  /** 0 to 2 are the weeks, then one step for each thing that goes wrong, then the ending. */
  const [step, setStep] = useState(0);
  const [summer, setSummer] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const troubles = SUMMERS[0].length;
  const go = (to: number, reset?: () => void) => {
    flushSync(() => {
      reset?.();
      setStep(to);
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  const week = step < WEEKS.length ? step : null;
  const spent = week === null ? 0 : daysIn(week, ways);
  const over = spent > WEEK;
  const events = eventsIn(summer, ways);
  const trouble = week === null ? events[step - WEEKS.length] : undefined;
  const end = ending(summer, ways);
  const shipped = PIECES.filter((p) => ways[p.id] !== "old").length;
  const lost = events.slice(0, step - WEEKS.length + 1).reduce((n, e) => n + e.days, 0);

  return (
    <Toy
      title="Keep enough lights on"
      goal={
        <>
          You run the app and the planning for a small ferry line, with a team of three. Agents have a new version of nine parts ready. A part&apos;s windows are lit while somebody on your team knows how it works. <b>Get at least seven of the nine out in three weeks, then lose no more than three days to problems in the summer.</b>
        </>
      }
      note="The ferry line, the days and the problems are made up."
    >
      <Harbor ways={ways} broken={trouble?.id} at={step} />

      {week !== null && (
        <div className="harbor-panel">
          <div className="harbor-top">
            <h4 ref={head} tabIndex={-1}>Week {week + 1} of 3</h4>
            <div className="harbor-days" data-over={over || undefined} aria-hidden="true">
              {Array.from({ length: Math.max(WEEK, spent) }, (_, i) => <i key={i} data-on={i < spent || undefined} data-over={i >= WEEK || undefined} />)}
            </div>
            <p role="status">
              {over ? <b className="is-over">That needs {spent} days, and you have {WEEK}.</b> : <><b>{spent} of {days(WEEK)}</b> used.</>} {shipped} shipped so far.
            </p>
          </div>
          <ul className="harbor-cards">
            {WEEKS[week].map((p) => (
              <li key={p.id}>
                <Building id={p.id} state={stateOf(ways[p.id])} />
                <div>
                  <b id={`${uid}${p.id}`}>{p.name}</b>
                  <p>{p.text}</p>
                </div>
                <div className="seg" role="radiogroup" aria-labelledby={`${uid}${p.id}`}>
                  {CHOICES.map((c) => (
                    <label key={c.id}>
                      <input type="radio" name={`${uid}${p.id}`} checked={ways[p.id] === c.id} onChange={() => setWays({ ...ways, [p.id]: c.id })} />
                      <span>{c.name} <small>{days(costOf(p, c.id))}</small></span>
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} disabled={over} onClick={() => go(step + 1)}>
              {week < 2 ? "Finish the week" : "Open for the summer"}
            </button>
            {week === 0 && <span className="toy-hint">Learning a part means that one of you works out how it does its job, and tells the others.</span>}
          </div>
        </div>
      )}

      {trouble && (
        <div className="harbor-panel">
          <div className="harbor-top">
            <h4 ref={head} tabIndex={-1}>Summer, problem {step - WEEKS.length + 1} of {troubles}</h4>
            <p role="status"><b data-tone={lost > LIMIT ? "red" : undefined}>{days(lost)}</b> lost so far</p>
          </div>
          <div className="harbor-event" data-tone={trouble.state === "dark" ? (trouble.days > 1 ? "red" : "amber") : "teal"} key={step}>
            <HoloIcon name={trouble.state === "dark" ? "warning" : "check"} />
            <div>
              <p><b>{trouble.what}</b></p>
              <p>{trouble.then}</p>
              <p className="harbor-took">{trouble.days ? `${days(trouble.days)} lost` : "No days lost"}</p>
            </div>
          </div>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(step + 1)}>
              {step - WEEKS.length + 1 < troubles ? "What happens next" : "See how the summer went"}
            </button>
          </div>
        </div>
      )}

      {week === null && !trouble && (
        <div className="harbor-panel harbor-end" data-tone={TONE[end.kind]}>
          <h4 ref={head} tabIndex={-1}>{TITLE[end.kind]}</h4>
          <dl>
            <div data-ok={end.shipped >= NEED}><dt>Shipped</dt><dd>{end.shipped} of 9</dd></div>
            <div data-ok={end.lost <= LIMIT}><dt>Lost to problems</dt><dd>{days(end.lost)}</dd></div>
            <div><dt>New, and nobody knows it</dt><dd>{end.dark.length}</dd></div>
          </dl>
          <p role="status"><Verdict {...end} /></p>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(WEEKS.length, () => setSummer(summer + 1))}>See another summer</button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go(0, () => { setWays(START); setSummer(summer + 1); })}>Choose again</button>
          </div>
        </div>
      )}
    </Toy>
  );
}

function Verdict({ kind, shipped, lost, dark, old, risk }: ReturnType<typeof ending>) {
  if (kind === "few")
    return (
      <>
        {dark.length ? `Only ${shipped} of the nine went out.` : `Your team can explain everything, and only ${shipped} of the nine went out.`} Customers are still waiting for {listOf(old)}. Some parts are easy to check just by looking at them, so nobody has to learn those.
      </>
    );
  if (kind === "stuck")
    return <>You got {shipped} parts out, and then lost {days(lost)} because nobody knew how the broken ones worked. Which of the dark ones would hurt most if it went wrong, or if somebody asked you why?</>;
  if (kind === "lucky")
    return <>You met both targets. But {listOf(risk)} didn&apos;t break this time, and nobody knows how they work. See what another summer does with the same choices.</>;
  return (
    <>
      You knew the parts that hurt when they break.{" "}
      {kind === "kept" && <>You left {listOf(old)} for later, so your team still does some of that the old way. </>}
      {kind === "ready" && old.length > 0 && <>To make time for that, you gave up {listOf(old)}. </>}
      {dark.length > 0 && <>Nobody knows {listOf(dark)}, {lost ? `and that cost you ${days(lost)}` : "and this time that cost you nothing"}. </>}
      {dark.includes("plan") ? "If the council asks about the winter plan, you won't have an answer ready." : "If one of them has to change, you'll start by finding out how it works."}
    </>
  );
}
