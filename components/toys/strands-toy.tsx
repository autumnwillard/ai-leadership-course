"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import {
  BEGIN, costNow, ending, INSIDE, KEEPER, LIMIT, listOf, MONTHS, NEED, next, SPREAD, START, TEAMS, TEST, TOO_LONG, usingIn, wrongIn,
  type Choices, type Kind, type State,
} from "./strands-model";
import { Toy } from "./toy";
import "./strands.css";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const LEVERS = [
  { key: "spread", name: "How do teams get it?", options: SPREAD },
  { key: "keeper", name: "Who looks after it?", options: KEEPER },
  { key: "test", name: "Who gets a change first?", options: TEST },
  { key: "inside", name: "What goes in?", options: INSIDE },
] as const;
const TITLE: Record<Kind, string> = {
  all: "Six teams, one setup",
  small: "A small setup that lasted",
  copies: "Six setups that used to be one",
  folder: "Most teams never went to look",
  bad: "One bad line reached everybody",
  broken: "It broke, and nobody was there to repair it",
  waited: "The repair was waiting for six teams",
  long: "It got too long to follow",
  cost: "It took more time than it was worth",
};

/* The picture: 344 by 250, with a lane for each team. */
const X0 = 92, STEP = 40, MID = 125;
const PULL = [10, 7, 4, 4, 7, 10];
const xAt = (month: number) => X0 + month * STEP;
const yAt = (lane: number, drift: number) => MID + (lane - 2.5) * 20 + (lane < 3 ? -1 : 1) * PULL[lane] * Math.min(drift, 6);

const describe = (s: State) => {
  const said = (["shared", "own", "old"] as const).flatMap((m) => {
    const n = usingIn(s, m).length;
    return n ? [`${n} ${m === "shared" ? "on the shared version" : m === "own" ? (n > 1 ? "on copies of their own" : "on its own copy") : "on what they found in the folder"}`] : [];
  });
  const out = usingIn(s, "out").length;
  if (out) said.push(`${out} not using it`);
  return said.join(", ");
};

function Strands({ past }: { past: State[] }) {
  const now = past.at(-1)!;
  return (
    <svg viewBox="0 0 344 250" role="img" aria-label={now.month ? `After month ${now.month}: ${describe(now)}.` : "Six teams, before the first month."} className="strands-art">
      {Array.from({ length: MONTHS + 1 }, (_, m) => <path key={m} className="is-grid" d={`M${xAt(m)} 14V232`} />)}
      {Array.from({ length: MONTHS }, (_, m) => <text key={m} className="is-month" x={xAt(m) + STEP / 2} y="248" textAnchor="middle" data-now={m + 1 === now.month || undefined}>{m + 1}</text>)}
      {past.slice(1).map((s) => {
        const lanes = TEAMS.flatMap((t, i) => (s.teams[t.id].mode === "shared" ? [yAt(i, 0)] : []));
        return lanes.length > 1 && <rect key={s.month} className="is-ribbon" x={xAt(s.month - 1)} width={STEP} y={Math.min(...lanes) - 9} height={Math.max(...lanes) - Math.min(...lanes) + 18} />;
      })}
      {TEAMS.map((t, i) => {
        const path = past.map((s) => s.teams[t.id]);
        const quitAt = path.findIndex((x) => x.quit);
        return (
          <g key={t.id}>
            <text className="is-team" x="0" y={yAt(i, 0) + 5} data-out={path.at(-1)!.mode === "out" && now.month > 0 ? "" : undefined}>{t.name}</text>
            {now.month < MONTHS && (path.at(-1)!.mode !== "out" || !now.month) && <path className="is-ahead" d={`M${xAt(now.month)} ${yAt(i, path.at(-1)!.drift)}H${xAt(MONTHS)}`} />}
            {path.slice(1).map((x, j) => {
              const m = j + 1, from = yAt(i, path[j].drift), to = yAt(i, x.drift), x1 = xAt(m - 1), x2 = xAt(m), mid = (x1 + x2) / 2;
              // A team that gives up still used it that month.
              const mode = x.mode === "out" && m === quitAt ? "last" : x.mode;
              if (mode === "out") return null;
              return (
                <g key={m} data-mode={mode} className="strands-seg">
                  <path pathLength={mode === "shared" ? 1 : undefined} d={`M${x1} ${from}C${mid} ${from} ${mid} ${to} ${x2} ${to}`} />
                  {m === quitAt && <path className="is-end" d={`M${x2 - 5} ${to - 5}l10 10m0 -10l-10 10`} />}
                  {x.wrong > 0 && (
                    <g className="is-wrong">
                      <rect x={mid - 9} y={(from + to) / 2 - 9} width="18" height="18" />
                      <text x={mid} y={(from + to) / 2 + 5} textAnchor="middle">{x.wrong}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function StrandsToy() {
  const [choices, setChoices] = useState<Choices>(START);
  const [past, setPast] = useState<State[]>([BEGIN]);
  const [half, setHalf] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const now = past.at(-1)!;
  const over = now.month === MONTHS;
  const end = ending(now);
  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const back = () => go(() => { setPast(past.slice(0, -1)); setChoices(now.choices!); });

  return (
    <Toy
      title="Keep six teams on one setup"
      goal={
        <>
          Decide how to share Theo&apos;s setup, then live with it for six months. You can change your mind between months. A team that uses a setup that works saves up to two days a month. <b>Save at least {NEED} days more than you spend, with no more than {LIMIT} wrong briefs.</b>
        </>
      }
      note="The teams, the days and everything that happens are made up. Real setups fail in the same ways, but not on a schedule."
    >
      <div className="strands-levers">
        {LEVERS.map(({ key, name, options }) => (
          <fieldset key={key} disabled={over}>
            <legend>{name}</legend>
            {options.map((o) => {
              const cost = o.once ? (now.paid[o.id as "folder" | "auto"] ? "already set up" : `${days(o.once)}, once`) : o.monthly ? `${days(o.monthly)} a month` : "";
              return (
                <label key={o.id}>
                  <input type="radio" name={`${uid}${key}`} checked={choices[key] === o.id} onChange={() => setChoices({ ...choices, [key]: o.id })} />
                  <span>{o.name}{cost && <> <small>{cost}</small></>}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>

      <div className="strands-stage">
        <div className="strands-pic">
          <Strands past={past} />
          <ul className="strands-key" aria-label="What the lines mean">
            <li><i data-mode="shared" />Shared version</li>
            <li><i data-mode="own" />Its own copy</li>
            <li><i data-mode="old" />From the folder</li>
            <li><i data-mode="wrong" />Wrong briefs</li>
          </ul>
        </div>

        <div className="strands-side" data-tone={over ? (end.won ? "teal" : "red") : undefined}>
          <h4 ref={head} tabIndex={-1}>{over ? TITLE[end.kind] : now.month ? `Month ${now.month} of ${MONTHS}` : "Before the first month"}</h4>
          <dl>
            <div><dt>Days saved</dt><dd>{now.saved}</dd></div>
            <div><dt>Days spent</dt><dd>{now.spent}</dd></div>
            <div data-bad={wrongIn(now) > LIMIT || undefined}><dt>Wrong briefs</dt><dd>{wrongIn(now)}</dd></div>
          </dl>
          {over && <p role="status" className="strands-end"><Verdict s={now} /></p>}
          {now.month === 0 && <p>So far, nobody has decided anything, so all four choices are what happens by default. Change what you like, then start.</p>}
          {over && <p className="strands-last">What happened in month {MONTHS}</p>}
          <ul className="strands-news" key={now.month}>
            {now.news.map((n) => (
              <li key={n.title} data-tone={n.tone}><b>{n.title}.</b> {n.text}</li>
            ))}
          </ul>
          <div className="toy-row">
            {over ? (
              <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(() => { setPast([BEGIN]); setHalf(half + 1); })}>Try another half-year</button>
            ) : (
              <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(() => setPast([...past, next(now, choices, half)]))}>
                {now.month ? "Next month" : "Start month 1"}
              </button>
            )}
            {now.month > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Go back a month</button>}
          </div>
          {!over && <p className="toy-hint">This month costs {days(costNow(now, choices))}.{choices.spread === "auto" && now.month > 0 ? ` The setup has ${now.lines} lines.` : ""}</p>}
        </div>
      </div>
    </Toy>
  );
}

function Verdict({ s }: { s: State }) {
  const { kind, net, wrong, won } = ending(s);
  const sum = <>You saved {net} days more than you spent, and {wrong} {wrong === 1 ? "brief was" : "briefs were"} wrong. </>;
  const left = TEAMS.map((t) => t.id).filter((id) => s.teams[id].mode !== "shared");
  const why: Record<Kind, string> = {
    all: `All six teams use the same version. It took ${s.spent} days of people's time, and Support still waits a week for every line it asks for.`,
    small: `It took ${s.spent} days of people's time. The price is that ${listOf(left)} left the shared setup along the way, and whatever you repair now won't reach them.`,
    copies: "Copying cost you nothing, and everybody had it on the first day. But after that, nothing you learned or repaired could reach the other teams.",
    folder: "Three teams never opened the folder, and the ones that did kept using what they found on the first day.",
    bad: "It updates itself, so a mistake reaches everybody as fast as a repair does. Somebody has to try a line before all six teams get it.",
    broken: "Only one person knew how it worked. When Theo left, there was nobody who could change one address.",
    waited: "Asking everybody felt safe. But they approved a bad line without trying it, or kept a good repair waiting, or both.",
    long: `Every line made sense to the team that asked for it. Together there are ${s.lines}, and past ${TOO_LONG} the agents began to miss some of them.`,
    cost: "Most of it worked, but people spent more time on it than it saved them. Which of your choices never made a difference?",
  };
  return <>{won ? <b>You did it. </b> : null}{sum}{why[kind]}</>;
}
