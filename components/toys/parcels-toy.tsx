"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { motionOK } from "@/lib/prefs";
import {
  getsOut, HOURS, laneFor, LANES, LAST, MAX_RULES, NEXT, outcome, partOf, PARTS, setLane, sort, START, toggle,
  type Change, type Kindness, type Lane, type Rules,
} from "./parcels-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./parcels.css";

const PLACE: Record<Change["place"], { icon: HoloIconName; name: string }> = {
  pay: { icon: "money", name: "Payments" }, codes: { icon: "lock", name: "Door codes" }, signin: { icon: "person", name: "Sign-in" },
  settings: { icon: "tools", name: "Settings file" }, records: { icon: "database", name: "Saved records" }, new: { icon: "flag", name: "A brand-new part" }, app: { icon: "code", name: "The rest of the app" },
};
const KIND: Record<Change["kind"], { icon?: HoloIconName; name: string }> = {
  words: { icon: "note", name: "only words" }, looks: { icon: "eye", name: "only looks" }, tests: { icon: "check", name: "only tests" },
  rename: { icon: "copies", name: "only a rename, done by a tool" }, update: { icon: "plug", name: "only a newer version of outside code" }, code: { name: "code" },
};
const iconOf = (c: Change): HoloIconName => (c.place === "app" ? (KIND[c.kind].icon ?? "code") : PLACE[c.place].icon);
const sizeOf = (lines: number) => (lines < 20 ? 1 : lines <= 100 ? 2 : lines <= 300 ? 3 : 4);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const GOES: Record<Lane, string> = { checks: "goes out after the checks", ai: "goes to the AI reviewer", person: "goes to a person" };

const TITLE: Record<Kindness, string> = {
  hurt: "Something got out that you can't take back",
  slow: "Your engineers ran out of hours",
  sloppy: "Nothing terrible got out, but too much did",
  careful: "The rules held, and your engineers read a lot",
  light: "The rules held, and no person read most of the code",
};
const TONE: Record<Kindness, string> = { hurt: "red", slow: "amber", sloppy: "amber", careful: "teal", light: "teal" };

export function ParcelsToy() {
  const [rules, setRules] = useState<Rules>(START);
  const [ran, setRan] = useState(false);
  const [picked, setPicked] = useState(LAST.find((c) => c.flaw)!.id);
  const head = useRef<HTMLHeadingElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const was = useRef(new Map<string, { x: number; y: number }>());
  const uid = useId();

  const changes = ran ? NEXT : LAST;
  const { lanes, hours } = sort(changes, rules);
  const chosen = changes.find((c) => c.id === picked) ?? changes[0];
  const over = hours > HOURS;
  const full = rules.list.length >= MAX_RULES;

  // Each change slides from where it was. A new month's changes drop in from above.
  useLayoutEffect(() => {
    const box = board.current!.getBoundingClientRect();
    const now = new Map<string, { x: number; y: number }>();
    const first = was.current.size === 0;
    board.current!.querySelectorAll<HTMLElement>("[data-id]").forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const to = { x: r.left - box.left, y: r.top - box.top };
      now.set(el.dataset.id!, to);
      if (first || !motionOK()) return;
      const from = was.current.get(el.dataset.id!);
      if (from && Math.abs(from.x - to.x) + Math.abs(from.y - to.y) < 2) return;
      el.animate(
        from ? [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }] : [{ transform: "translateY(-60px)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: from ? 420 : 360, delay: from ? 0 : i * 18, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
      );
    });
    was.current = now;
  }, [rules, ran]);

  const go = (next: boolean, reset?: () => void) => {
    flushSync(() => {
      reset?.();
      setRan(next);
      setPicked((next ? [...outcome(rules).bad, ...outcome(rules).small, ...NEXT] : LAST).find((c) => c.flaw)!.id);
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  /** The arrow keys move between changes, so the board is one stop for the Tab key. */
  function walk(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...board.current!.querySelectorAll<HTMLElement>("[data-id]")];
    all[(all.findIndex((el) => el.dataset.id === chosen.id) + step + all.length) % all.length].focus();
  }

  const mark = (c: Change) => {
    if (!c.flaw) return undefined;
    if (!ran) return "bad";
    return getsOut(c.flaw, laneFor(c, rules)) ? "bad" : "caught";
  };
  const known = LAST.filter((c) => c.flaw);

  return (
    <Toy
      title="Sort the changes before anybody reads them"
      goal={
        <>
          These are last month&apos;s 40 changes, and all of them go to a person. Write up to {MAX_RULES} rules that send some of them elsewhere. <b>Get the reading down to {HOURS} hours, then turn your rules on for next month. Nothing should get out that you can&apos;t take back.</b>
        </>
      }
      note="The company, the changes and the hours are made up. There are far more bad changes here than in a normal month."
    >
      <div className="parcels-top">
        <h4 ref={head} tabIndex={-1}>{ran ? "Next month, with your rules on" : "Last month's changes"}</h4>
        <div className="parcels-hours" data-over={over || undefined} aria-hidden="true">
          <i style={{ width: `${(Math.min(hours, 48) / 48) * 100}%` }} />
          <u style={{ left: `${(HOURS / 48) * 100}%` }} />
        </div>
        <p role="status" data-long={!ran || undefined}>
          <b className={over ? "is-over" : ""}>{hours} of {HOURS} hours</b> of reading.{" "}
          {!ran && known.map((c) => `“${c.name}” ${GOES[laneFor(c, rules)]}.`).join(" ")}
        </p>
      </div>

      <div ref={board} className="parcels-board" role="group" aria-label={`${ran ? "Next" : "Last"} month's 40 changes. Use the arrow keys to look at each one.`} onKeyDown={walk}>
        {LANES.map((l) => (
          <div key={l.id} className="parcels-lane" data-lane={l.id}>
            <div className="parcels-sign">
              <b>{l.name}</b> <span>{lanes[l.id].length}</span>
              <small>{l.does}</small>
            </div>
            <div className="parcels-pile">
              {lanes[l.id].map((c) => {
                const m = mark(c);
                return (
                  <button
                    key={c.id} type="button" data-id={c.id} data-size={sizeOf(c.lines)} data-mark={m}
                    tabIndex={c.id === chosen.id ? 0 : -1} aria-pressed={c.id === chosen.id}
                    aria-label={`${c.name}, ${plural(c.lines, "line")}, ${l.name}${m === "bad" ? (ran ? ", a mistake that got out" : ", went wrong last month") : m === "caught" ? ", a mistake that was caught" : ""}`}
                    onClick={() => setPicked(c.id)} onFocus={() => setPicked(c.id)}
                  >
                    <HoloIcon name={iconOf(c)} />
                    {m && <span className="parcels-mark" aria-hidden="true">{m === "bad" ? "!" : "✓"}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="parcels-key">A wider block has more lines. <b data-m="bad">!</b> {ran ? <>got out. <b data-m="caught">✓</b> was caught.</> : "went wrong."} Choose a block to see what it is.</p>

      <div className="parcels-label" data-mark={mark(chosen)}>
        <HoloIcon name={iconOf(chosen)} />
        <div>
          <p><b>{chosen.name}</b></p>
          <p className="parcels-facts">
            {PLACE[chosen.place].name}, {KIND[chosen.kind].name}. {plural(chosen.lines, "line")}, {chosen.hours < 1 ? `${chosen.hours * 60} minutes` : plural(chosen.hours, "hour")} to read.{chosen.low && " Its author says it's low risk."}
          </p>
          {chosen.flaw && <p>{ran && mark(chosen) === "caught" ? `Sent back by ${laneFor(chosen, rules) === "ai" ? "the AI reviewer" : "a person"}. ${chosen.flaw.why}` : `${chosen.flaw.out} ${chosen.flaw.why}`}</p>}
        </div>
      </div>

      {!ran ? (
        <>
          <h4 className="parcels-h">Your rules</h4>
          <p className="toy-hint">If two rules fit the same change, the stricter one wins.</p>
          <ul className="parcels-rules">
            {rules.list.map((r) => (
              <li key={r.part}>
                <span id={`${uid}${r.part}`}>If {partOf(r.part).text} <small>({LAST.filter(partOf(r.part).sees).length} last month)</small></span>
                <LanePicker id={`${uid}${r.part}`} value={r.lane} onChange={(lane) => setRules(setLane(rules, r.part, lane))} />
                <button type="button" className="parcels-x" aria-label={`Remove the rule for ${partOf(r.part).chip}`} onClick={() => { setRules(toggle(rules, r.part)); document.getElementById(`${uid}chip-${r.part}`)?.focus(); }}>
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
                </button>
              </li>
            ))}
            <li className="is-rest">
              <span id={`${uid}rest`}>Everything else</span>
              <LanePicker id={`${uid}rest`} value={rules.rest} onChange={(rest) => setRules({ ...rules, rest })} />
            </li>
          </ul>
          <p className="parcels-now" aria-hidden="true">
            {LANES.map((l) => <span key={l.id} data-lane={l.id}>{l.short} <b>{lanes[l.id].length}</b></span>)}
            <span className={over ? "is-over" : ""}><b>{hours}</b> of {HOURS} hours</span>
          </p>
          <h4 className="parcels-h">Add a rule about… <small>{rules.list.length} of {MAX_RULES} used</small></h4>
          <div className="parcels-parts">
            {PARTS.map((g) => (
              <div key={g.name} role="group" aria-label={g.name}>
                <span aria-hidden="true">{g.name}</span>
                <div>
                  {g.parts.map((p) => {
                    const on = rules.list.some((r) => r.part === p.id);
                    return (
                      <button key={p.id} id={`${uid}chip-${p.id}`} type="button" aria-pressed={on} disabled={full && !on} onClick={() => setRules(toggle(rules, p.id))}>
                        {p.chip}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(true)}>Turn them on for next month</button>
            {rules.list.length > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setRules(START)}>Clear the rules</button>}
          </div>
        </>
      ) : (
        <Result rules={rules} onBack={() => go(false)} onReset={() => go(false, () => setRules(START))} />
      )}
    </Toy>
  );
}

function LanePicker({ id, value, onChange }: { id: string; value: Lane; onChange: (l: Lane) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-labelledby={id}>
      {LANES.map((l) => (
        <label key={l.id}>
          <input type="radio" name={id} aria-label={l.name} checked={value === l.id} onChange={() => onChange(l.id)} />
          <span>{l.short}</span>
        </label>
      ))}
    </div>
  );
}

function Result({ rules, onBack, onReset }: { rules: Rules; onBack: () => void; onReset: () => void }) {
  const o = outcome(rules);
  const out = [...o.bad, ...o.small];
  const thought = rules.list.some((r) => r.part === "new");
  const camera = o.bad.find((c) => c.place === "new");
  return (
    <div className="parcels-end" data-tone={TONE[o.kind]}>
      <h4>{TITLE[o.kind]}</h4>
      <dl>
        <div data-ok={o.hours <= HOURS}><dt>Reading</dt><dd>{o.hours} hours</dd></div>
        <div data-ok={!o.bad.length}><dt>Can&apos;t be taken back</dt><dd>{o.bad.length}</dd></div>
        <div data-ok={o.small.length < 2}><dt>Put right within a day</dt><dd>{o.small.length}</dd></div>
      </dl>
      {out.length > 0 && (
        <ul>
          {out.slice(0, 4).map((c) => (
            <li key={c.id} data-small={c.flaw!.small}><b>{c.name}.</b> {c.flaw!.out}</li>
          ))}
          {out.length > 4 && <li data-small>And {out.length - 4} more. They&apos;re marked with “!” above.</li>}
        </ul>
      )}
      <p>
        {o.kind === "hurt" && (
          <>
            {camera ? <>You had no cameras last month, so none of your rules mention them. That change went where everything else goes. </> : null}
            {o.bad.length > (camera ? 1 : 0) && <>Look at what a rule could have seen about {o.bad.length > 2 ? "each of them" : listed(o.bad.filter((c) => c !== camera).map((c) => `“${c.name}”`))}, such as the place it touches. </>}
            {o.hours > HOURS && <>Your engineers ran out of hours as well.</>}
          </>
        )}
        {o.kind === "slow" && <>Nothing bad got out, because a person was going to read the changes that matter. But they had {HOURS} hours and needed {o.hours}, so changes are waiting, and people read faster and worse when there&apos;s a pile. They spent some of that time on changes that a script could have cleared.</>}
        {o.kind === "sloppy" && <>Each one was put right within a day. But {o.small.length} in a month means that residents are finding the mistakes for you. A second look, even from an AI reviewer, would have stopped some of them.</>}
        {o.kind === "careful" && <>You listed what&apos;s safe and sent everything else to a person, {thought ? "and you had a rule for new parts of the app as well" : "so the cameras got read even though no rule mentions them"}. It cost {o.hours} hours, and {o.fine} of the {o.lanes.person.length} changes they read were fine. If agents make twice as many changes next month, you&apos;re out of hours again.</>}
        {o.kind === "light" && <>You listed what&apos;s dangerous{thought && ", and you thought of a place you didn't have yet"}. That took only {o.hours} hours. The price is that {o.lanes.ai.length + o.lanes.checks.length} changes went out and no person read them, {o.small.length ? "one of them was wrong, " : ""}and if you forgot a dangerous place, you won&apos;t hear about it from your engineers.</>}
      </p>
      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={onBack}>Change your rules</button>
        <button type="button" className={buttonClass("ghost", "sm")} onClick={onReset}>Start over</button>
      </div>
    </div>
  );
}
