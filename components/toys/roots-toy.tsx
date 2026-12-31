"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import {
  BAD_LIMIT, begin, BUDGET, canTeach, change, ending, HALVES, live, NEEDS, priceOf, TEACH, WAYS,
  type Choice, type Choices, type Future, type Kind, type NeedId, type State, type Track, type Tracks, type Way, type Ways,
} from "./roots-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./roots.css";

const NAME: Record<Way, string> = { buy: "Buy it", join: "Put it together", build: "Build it" };
const HAS: Record<Way, string> = { buy: "Bought", join: "Put together", build: "Built" };
const money = (n: number) => (n ? `$${n},000` : "$0");
const weeks = (n: number) => `${n} bad ${n === 1 ? "week" : "weeks"}`;
const TITLE: Record<Kind, string> = {
  both: "It cost too much, and walkers noticed",
  broke: "It worked, and it cost too much",
  bad: "You kept to the budget, and walkers noticed",
  good: "Two good years",
};
const WHEN = ["First six months", "End of the first year", "A year and a half in", "After two years"];

/** What stands above the ground: a kiosk with a price tag, three joined parts, or a cabin with somebody who knows it. */
function Stand({ way, known }: { way?: Way; known: boolean }) {
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true" className="roots-stand" data-way={way}>
      {!way && <path className="is-empty" d="M36 72V34H84V72" />}
      {way === "buy" && <path d="M34 72V28H86V72M28 28L34 14H86L92 28ZM48 14V28M60 14V28M72 14V28M46 40H74V54H46ZM92 34L104 40V56H92V40ZM98 44V44.5" />}
      {way === "join" && (
        <>
          <path d="M44 52L57 36M76 52L63 36M46 60H74" />
          <circle className="is-model" cx="60" cy="24" r="14" />
          <path className="is-model" d="M54 24H66M60 18V30" />
          <path d="M22 52H46V70H22ZM22 58H46M74 52H98V70H74ZM80 61H92" />
        </>
      )}
      {way === "build" && (
        <>
          <path d="M26 72V38H78V72M18 40L52 14L86 40M26 48H44M60 48H78M26 58H44M60 58H78M46 72V50H58V72" />
          <g className="is-keeper" data-known={known || undefined}><circle cx="100" cy="46" r="6" /><path d="M89 72C89 58 111 58 111 72" /></g>
        </>
      )}
    </svg>
  );
}

const Squares = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} />)}</>;

function Ground({ tracks }: { tracks: Partial<Tracks> }) {
  return (
    <div className="roots-scene">
      <ul aria-label="What each one has cost">
        {NEEDS.map((n) => {
          const t = tracks[n.id];
          return (
            <li key={n.id}>
              <b>{n.name}</b>
              <small>{!t ? "Not chosen yet" : t.way !== "build" ? HAS[t.way] : t.known ? "Built, and the team knows it" : "Built, one person knows it"}</small>
              <Stand way={t?.way} known={!!t?.known} />
              <div className="roots-up"><div aria-hidden="true"><Squares n={t?.first ?? 0} /></div><span>First month <b>{money(t?.first ?? 0)}</b></span></div>
              <div className="roots-down">
                <span>Since then <b>{money(t?.later ?? 0)}</b></span>
                <div aria-hidden="true"><Squares n={t?.later ?? 0} /></div>
                {!!t?.bad && <p><span aria-hidden="true">{Array.from({ length: t.bad }, (_, i) => <i key={i} />)}</span> {weeks(t.bad)}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RootsToy() {
  const [start, setStart] = useState<Partial<Ways>>({});
  const [taught, setTaught] = useState<NeedId[]>([]);
  const [state, setState] = useState<State | null>(null);
  const [choices, setChoices] = useState<Choices>({});
  const [future, setFuture] = useState<Future>(0);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const ready = NEEDS.every((n) => start[n.id]);
  const first = ready ? begin(start as Ways, taught) : null;
  // Before everything is chosen, show the ones that are.
  const partial = Object.fromEntries(NEEDS.filter((n) => start[n.id]).map((n) => [n.id, begin({ rota: "buy", routes: "buy", notes: "buy", ...start }, taught).tracks[n.id]])) as Partial<Tracks>;
  const tracks = state ? change(state.tracks, choices) : partial;
  const over = state?.half === HALVES;
  const list = Object.values(tracks);
  const spent = list.reduce((n, t) => n + t.first + t.later, 0);
  const bad = list.reduce((n, t) => n + t.bad, 0);

  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const next = () => go(() => {
    setState(live(state ?? first!, choices, future));
    setChoices({});
  });
  const again = (keep: boolean) => go(() => {
    setState(null);
    setChoices({});
    setFuture(future ? 0 : 1);
    if (!keep) {
      setStart({});
      setTaught([]);
    }
  });

  return (
    <Toy
      title="Two years with what you chose"
      goal={<>You run the office of a small company that sells walking vacations, and you need three tools. Tove, your only developer, says that agents could build any of them in a weekend. Each square is $1,000, spent on bills or on people&apos;s time. <b>Spend no more than {money(BUDGET)} in two years, with no more than {BAD_LIMIT} bad weeks for your walkers.</b></>}
      note="The company, the products and the prices are made up."
    >
      <Ground tracks={tracks} />
      <p role="status" className="roots-total">
        <span data-over={spent > BUDGET || undefined}><b>{money(spent)}</b> of {money(BUDGET)}</span> <span data-over={bad > BAD_LIMIT || undefined}><b>{weeks(bad)}</b>, {BAD_LIMIT} at most</span>
      </p>

      {!over && (
        <div className="roots-panel">
          <h4 ref={head} tabIndex={-1}>{state ? WHEN[state.half - 1] : "Choose one for each"}</h4>
          <ul className="roots-cards">
            {NEEDS.map((n) =>
              state ? (
                <Later key={n.id} id={n.id} uid={uid} state={state} choice={choices[n.id]} teach={canTeach(state.half, future)} onChoose={(c) => setChoices({ ...choices, [n.id]: c })} />
              ) : (
                <li key={n.id}>
                  <b id={`${uid}${n.id}`}>{n.name}</b>
                  <p>{n.text}</p>
                  <div role="radiogroup" aria-labelledby={`${uid}${n.id}`} className="roots-ways">
                    {WAYS.map((w) => (
                      <label key={w}>
                        <input type="radio" name={`${uid}${n.id}`} checked={start[n.id] === w} onChange={() => setStart({ ...start, [n.id]: w })} />
                        <span><b>{NAME[w]}</b> <em>{money(n.ways[w].first)}</em></span>
                        <small>{n.ways[w].text}</small>
                      </label>
                    ))}
                  </div>
                  {start[n.id] === "build" && <Teach checked={taught.includes(n.id)} onChange={(on) => setTaught(on ? [...taught, n.id] : taught.filter((x) => x !== n.id))} />}
                </li>
              ),
            )}
          </ul>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} disabled={!ready} onClick={next}>{state ? "Live six more months" : "Live the first six months"}</button>
            <span className="toy-hint">{state ? "You can change any of them first. That costs what the new one costs to start, and $1,000 to move." : "The prices are for the first month. You can switch later."}</span>
          </div>
        </div>
      )}

      {state && over && <End state={state} again={again} head={head} />}
    </Toy>
  );
}

function Teach({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="toy-tick">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>Have a second person learn how it works, {money(TEACH)}</span>
    </label>
  );
}

function Happened({ state, id }: { state: State; id: NeedId }) {
  const ev = state.events.find((e) => e.need === id)!;
  return (
    <>
      <p>{ev.text}</p>
      <p className="roots-cost" data-bad={ev.bad || undefined}>
        {ev.bad > 0 && <HoloIcon name="warning" />} {money(ev.cost)}{ev.bad > 0 && `, ${weeks(ev.bad)}`}
      </p>
    </>
  );
}

function Later({ id, uid, state, choice, teach, onChoose }: { id: NeedId; uid: string; state: State; choice?: Choice; teach: boolean; onChoose: (c: Choice) => void }) {
  const need = NEEDS.find((n) => n.id === id)!;
  const t: Track = state.tracks[id];
  const way = choice?.way ?? t.way;
  return (
    <li>
      <b id={`${uid}${id}`}>{need.name}</b>
      <Happened state={state} id={id} />
      <div className="seg" role="radiogroup" aria-labelledby={`${uid}${id}`}>
        {WAYS.map((w) => (
          <label key={w}>
            <input type="radio" name={`${uid}${id}l`} checked={way === w} onChange={() => onChoose({ way: w })} />
            <span>{w === t.way ? "Keep it" : NAME[w]} <small>{w === t.way ? HAS[w] : money(priceOf(id, t, { way: w }))}</small></span>
          </label>
        ))}
      </div>
      {way === "build" && teach && !(t.way === "build" && t.known) && <Teach checked={!!choice?.teach} onChange={(on) => onChoose({ way, teach: on })} />}
    </li>
  );
}

function End({ state, again, head }: { state: State; again: (keep: boolean) => void; head: React.RefObject<HTMLHeadingElement | null> }) {
  const end = ending(state.tracks);
  return (
    <div className="roots-panel roots-end" data-won={end.won || undefined}>
      <h4 ref={head} tabIndex={-1}>{TITLE[end.kind]}</h4>
      <p>The first month cost {money(end.first)}. After two years it was {money(end.total)}, with {weeks(end.bad)} for your walkers.</p>
      <ul className="roots-last">
        {NEEDS.map((n) => (
          <li key={n.id}><b>{n.name}.</b> {VERDICT[n.id][state.tracks[n.id].way]}{state.tracks[n.id].lost && " When Tove left, nobody else knew the app, and walkers paid for that."}</li>
        ))}
      </ul>
      <p>{end.won ? "There are other good ways to spend these two years. The next two won't go the same way, so see if your choices still hold." : end.kind === "broke" ? "Look for the longest roots. Is that what people book your walks for?" : "Look at where the bad weeks came from. Did that tool fit what you needed, and did anybody know how it worked?"}</p>
      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={() => again(false)}>Choose again</button>
        <button type="button" className={buttonClass("ghost", "sm")} onClick={() => again(true)}>Try two other years</button>
      </div>
    </div>
  );
}

/** What you ended up living with, good and bad. */
const VERDICT: Record<NeedId, Record<Way, string>> = {
  rota: {
    buy: "The product had met every odd case already. You pay the price they ask, and work the way it works.",
    join: "The AI model kept making a different mistake, and nothing caught it before a guide did.",
    build: "Every odd case came to you, one at a time, and somebody had to add it to the app.",
  },
  routes: {
    buy: "It plans the same days that everybody else sells, so your walkers lost the reason to choose you.",
    join: "Your guides' checking made it good, and it takes up their evenings for as long as you keep it.",
    build: "It does what people book you for, and you can change it in days. Somebody has to know how it works, for good.",
  },
  notes: {
    buy: "Nobody on your team had to look after it. The company that sells it decides what it costs, and whether it's still there.",
    join: "When a better AI model came out, you swapped it in. Somebody still has to read a few messages each month.",
    build: "People kept finding new words, and a better AI model did more with one page than your rules did.",
  },
};
