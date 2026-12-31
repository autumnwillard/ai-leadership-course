"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import {
  BUILD, canHold, ending, hold, ITEMS, LIMIT, MAX_REVIEWS, MINUTES, minutes, MOODS, PEOPLE, PLANS, seen, START, SURPRISES,
  type ItemId, type Kind, type Pic, type Reply, type State, type SurpriseId,
} from "./plots-model";
import { Segments, Toy } from "./toy";
import "./plots.css";

/* What each person has in mind, on a 48 by 48 grid. */
const page = <><rect x="15" y="5" width="18" height="38" rx="3" /><path d="M19 13h10M19 19h7" /><rect className="is-fill" x="19" y="30" width="10" height="6" /></>;
const ART: Record<Pic, ReactNode> = {
  page,
  pages: <><rect x="5" y="7" width="16" height="34" rx="3" /><path d="M9 14h8M9 20h5" /><rect className="is-fill" x="9" y="29" width="8" height="5" /><rect x="27" y="7" width="16" height="34" rx="3" /><path d="M31 14h8M31 19h8M31 24h8" /><rect className="is-fill" x="31" y="29" width="8" height="5" /></>,
  phone: <path d="M12 7l7 0 3 10-5 4c2 5 5 8 10 10l4-5 10 3 0 7c0 3-3 5-6 5C20 40 8 27 7 13c0-3 2-6 5-6z" />,
  chat: <><path d="M5 9h26v17H16l-7 6v-6H5z" /><path d="M36 17h7v17h-4v6l-7-6H21" /></>,
  gate: <><path d="M6 42V10M42 42V10M6 16h36M6 36h36M13 12v28M20 12v28M28 12v28M35 12v28" /><circle className="is-fill" cx="24" cy="26" r="3" /></>,
  calendar: <><rect x="7" y="10" width="34" height="31" /><path d="M7 19h34M16 5v9M32 5v9M14 26h4M22 26h4M30 26h4M14 34h4M22 34h4" /></>,
  coins: <><circle cx="24" cy="24" r="17" /><path d="M30 17c-2-2-4-3-6-3-4 0-6 2-6 5 0 6 12 4 12 10 0 3-2 5-6 5-3 0-5-1-6-3M24 10v28" /></>,
  sprinkler: <><path d="M24 42V24M17 42h14M19 24h10" /><path strokeDasharray="1 5" d="M21 20C17 10 10 9 5 15M27 20c4-10 11-11 16-5M24 19V6" /></>,
  none: <path d="M17 17c1-9 15-9 14 0 0 5-7 6-7 12M24 36v1" />,
};
const PICTURES: Record<Pic, string> = {
  page: "the page they tried", pages: "both of the pages they tried", phone: "a phone call", chat: "a group chat", gate: "somebody opening the gate",
  calendar: "a calendar", coins: "helpers who get paid", sprinkler: "sprinklers", none: "nothing yet",
};

const TITLE: Record<Kind, string> = {
  once: "One review, and it's ready for the summer",
  twice: "Two short reviews, and it's ready for the summer",
  finished: "It looked finished, so nobody told you what was wrong",
  words: "They agreed to words, and each saw something else",
  single: "They only had one idea to react to",
  rules: "The pages were clear, and they left things out",
  slow: "Too much came out after it was built",
};
const WHY: Record<Kind, string> = {
  once: "You used all 30 minutes, and had to leave one note out. That's the price of holding a single review.",
  twice: "Everybody's questions were settled before Kofi started. The price is that six people gave you their time twice.",
  finished: "People who see something finished talk about its colors, or think that it's out. Show it rough, and they'll tell you where they got stuck.",
  words: "Nobody could try anything. The people who would use it, or look after it, only found out what was wrong once it was real.",
  single: "When people see one version, they mostly make small changes to it. Show them two that work in different ways, and they can say what's wrong with each.",
  rules: "Nobody can point at something that isn't there. A short note about what the pages leave out would have given the others a chance to correct you.",
  slow: "Look at what each person could have told you, and what they would have had to see first.",
};

const COUNT = ["None", "One", "Two", "Three", "Four", "Five"];

function Card({ r }: { r?: Reply & { name: string; role: string } }) {
  if (!r) return null;
  return (
    <li data-mood={r.mood}>
      <svg viewBox="-6 -6 60 72" aria-hidden="true"><path className="is-cloud" d="M-4 -4H52V52H16L8 64V52H-4Z" /><g className="is-pic">{ART[r.pic]}</g></svg>
      <div>
        <h5>{r.name} <small>{r.role}</small></h5>
        <p className="plots-mood">{MOODS[r.mood]}{r.mood === "apart" ? `: ${PICTURES[r.pic]}` : r.mood === "found" && !["page", "pages", "none"].includes(r.pic) && `, but pictures ${PICTURES[r.pic]}`}</p>
        <p>“{r.says}”</p>
      </div>
    </li>
  );
}

function Weeks({ s }: { s: State }) {
  const e = ending(s);
  const parts: { name: string; kind: string; n: number }[] = [
    { name: e.reviews === 1 ? "Review" : "Reviews", kind: "review", n: e.reviews },
    { name: "Build", kind: "build", n: BUILD },
    { name: "Put right", kind: "redo", n: e.redo },
  ];
  return (
    <div className="plots-weeks" role="img" aria-label={`${parts.filter((p) => p.n).map((p) => `${p.name}: ${p.n} ${p.n === 1 ? "week" : "weeks"}`).join(". ")}. Vacation starts after week ${LIMIT}.`}>
      <div className="plots-strip">
        {parts.flatMap((p) => Array.from({ length: p.n }, (_, i) => <i key={`${p.kind}${i}`} data-k={p.kind} />)).map((cell, i) => (i === LIMIT ? [<b key="line" />, cell] : cell))}
        {e.weeks === LIMIT && <b />}
      </div>
      <p>{parts.filter((p) => p.n).map((p) => <span key={p.kind} data-k={p.kind}>{p.name}, {p.n}</span>)}<span data-k="line">Vacation starts</span></p>
    </div>
  );
}

/** P3.1: thirty minutes from each of six people. Choose what they look at, hold a review or two, and build. */
export function PlotsToy() {
  const [s, setS] = useState<State>(START);
  const [pack, setPack] = useState<ItemId[]>([]);
  const [choosing, setChoosing] = useState(true);
  const head = useRef<HTMLHeadingElement>(null);
  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  const used = minutes(pack), past = seen(s), last = s.reviews.at(-1);
  const e = s.built ? ending(s) : null;
  const pages = pack.includes("one") || pack.includes("all");
  const toggle = (id: ItemId) => {
    const next = pack.includes(id) ? pack.filter((p) => p !== id) : [...pack, id];
    setPack(next.includes("one") || next.includes("all") ? next : next.filter((p) => p !== "look"));
  };
  const review = () => go(() => { setS(hold(s, pack)); setPack([]); setChoosing(false); });
  const back = () => go(() => {
    if (s.built) return setS({ ...s, built: false });
    if (choosing && s.reviews.length) return setChoosing(false);
    setPack(last?.pack ?? []);
    setS({ ...s, reviews: s.reviews.slice(0, -1) });
    setChoosing(true);
  });
  const n = s.reviews.length;
  const useful = last?.replies.filter((r) => r.mood === "found").length ?? 0;

  return (
    <Toy
      title="Thirty minutes from six people"
      goal={
        <>
          An agent can make any of these for you today, so what you&apos;re short of is other people&apos;s time. Each of the six gives you {MINUTES} minutes. Choose what they look at, and hear what they say. Then start building, or hold one more review first. <b>Vacation starts in five weeks. Have it working by then, with everything put right.</b> A review takes a week, and building takes three.
        </>
      }
      note="The charity, the people and the weeks are made up."
    >
      <h4 ref={head} tabIndex={-1} className="plots-h" data-tone={e ? (e.won ? "teal" : "red") : undefined}>
        {e ? TITLE[e.kind] : choosing ? (n ? "The second review" : "The first review") : `What they said in the ${n === 1 ? "first" : "second"} review`}
      </h4>

      {e ? (
        <>
          <Weeks s={s} />
          <p role="status" className="plots-end"><b>{e.won ? `Everything works after ${e.weeks} weeks.` : `Everything works after ${e.weeks} weeks, and vacation started after ${LIMIT}.`}</b> {WHY[e.kind]}</p>
          {e.late.length > 0 && (
            <>
              <h5 className="plots-sub">What came out after people used it</h5>
              <ul className="plots-late">{e.late.map((l) => <li key={l.title}><b>{l.title}.</b> {l.text} <span>{l.weeks === 1 ? "1 week" : `${l.weeks} weeks`} to put right.</span></li>)}</ul>
            </>
          )}
        </>
      ) : choosing ? (
        <>
          <div className="plots-meter" data-over={used > MINUTES || undefined}>
            <p role="status">{used} of {MINUTES} minutes used{used > MINUTES ? ". That's more than they have." : ""}</p>
            <div aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} data-on={used >= (i + 1) * 5 || undefined} />)}</div>
          </div>
          <fieldset className="plots-items">
            <legend className="sr-only">What they look at</legend>
            {ITEMS.map((i) => {
              const old = past.has(i.id), off = old || (i.id === "look" && !pages);
              return (
                <label key={i.id} data-off={off || undefined}>
                  <input type="checkbox" checked={pack.includes(i.id)} disabled={off} onChange={() => toggle(i.id)} />
                  <span><b>{i.name}</b><small>{old ? "They've seen this." : i.about}</small></span>
                  <em>{i.mins} min</em>
                </label>
              );
            })}
          </fieldset>
        </>
      ) : (
        <>
          <p role="status" className="toy-hint">{useful ? `${COUNT[useful] ?? "All"} of the six gave you something you can use, or got an answer they needed.` : "None of the six gave you anything you can use."} The drawings show what each of them has in mind.</p>
          <ul className="plots-cards">{last!.replies.map((r) => <Card key={r.who} r={{ ...r, ...PEOPLE.find((p) => p.id === r.who)! }} />)}</ul>
        </>
      )}

      <div className="toy-row">
        {!e && choosing && <button type="button" className={buttonClass("primary", "sm")} disabled={!canHold(pack)} onClick={review}>Hold the review</button>}
        {!e && !choosing && <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(() => setS({ ...s, built: true }))}>Start building</button>}
        {!e && !choosing && n < MAX_REVIEWS && <button type="button" className={buttonClass("secondary", "sm")} onClick={() => go(() => setChoosing(true))}>Hold a second review</button>}
        {(n > 0) && <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Go back a step</button>}
        {e && <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go(() => { setS(START); setPack([]); setChoosing(true); })}>Start again</button>}
      </div>
    </Toy>
  );
}

/** P3.1: one surprise, two plans, and the week each of them finds out. */
export function SurpriseToy() {
  const [id, setId] = useState<SurpriseId>("ask");
  const s = SURPRISES.find((x) => x.id === id)!;
  return (
    <Toy
      title="When would you find out?"
      goal={<>Here are two ways to plan the same eight weeks. <b>Choose a problem that you don&apos;t know about yet, and see in which week each plan finds it.</b></>}
      note="The weeks are made up."
    >
      <Segments label="The problem" options={SURPRISES.map((x) => ({ value: x.id, label: x.name }))} value={id} onChange={setId} />
      <div className="plans">
        {PLANS.map((p, k) => {
          const at = s.at[k];
          return (
            <section key={p.id} aria-label={p.name}>
              <h4>{p.name}</h4>
              <ol>
                {p.blocks.map(([name, weeks], i) => {
                  const from = p.blocks.slice(0, i).reduce((n, b) => n + b[1], 0) + 1;
                  return <li key={name} style={{ "--from": from, "--n": weeks } as CSSProperties} data-past={from <= at || undefined} data-now={(from <= at && at < from + weeks) || undefined}><span>{name}</span><small>{weeks === 1 ? `Week ${from}` : `Weeks ${from} to ${from + weeks - 1}`}</small></li>;
                })}
              </ol>
              <p><b>{at === 1 ? "Week 1" : `Week ${at}`}</b> is when you find out.</p>
            </section>
          );
        })}
      </div>
      <p role="status" className="toy-say">{s.says}</p>
    </Toy>
  );
}
