"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import {
  advice, agreed, allChosen, BAR, BY_HAND, CHANGES, disputed, EXAMPLES, goodEnough, left, MARKED, MOST_CHANGES, NEW, recheck, right, SET, settled, STEPS, ticket, tomas, TOPIC_IDS, TOPICS, UNSEEN, wrongSteps,
  type Change, type Mark, type Marks, type Miss, type Plan, type Rules, type Topic, type Worker,
} from "./aistep-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./aistep.css";

const MADE_UP = "The shop, the messages and the numbers are made up.";
const SIGN: Record<Mark, string> = { good: "✓ Good", bad: "✕ Not good" };

/** The line that says how it's going, announced to screen readers. */
function Say({ tone = "amber", icon, children }: { tone?: "amber" | "teal"; icon?: HoloIconName; children?: ReactNode }) {
  return (
    <div role="status" className={`aistep-say${children ? " is-on" : ""}`} data-tone={tone}>
      {children && <><HoloIcon name={icon ?? (tone === "teal" ? "flag" : "warning")} /><p>{children}</p></>}
    </div>
  );
}

/** U4.5, first toy: which of four steps needs AI. */
export function JobToy() {
  const name = useId();
  const [plan, setPlan] = useState<Plan>(Object.fromEntries(STEPS.map((s) => [s.id, "ai"])));
  const [ran, setRan] = useState(false);
  const wrong = wrongSteps(plan).length;
  return (
    <Toy title="Give AI the right part of the job" goal={<>Right now AI does all four steps. Run 100 messages through, see what comes out, and change who does what <b>until every step is in good hands.</b></>} note={MADE_UP}>
      <ol className="aistep-job">
        {STEPS.map((s) => {
          const ok = plan[s.id] === s.best;
          return (
            <li key={s.id}>
              <fieldset>
                <legend>{s.name}</legend>
                <div className="seg">
                  {([["program", "Program"], ["ai", "AI"]] as [Worker, string][]).map(([w, label]) => (
                    <label key={w}>
                      <input type="radio" name={`${name}-${s.id}`} checked={plan[s.id] === w} onChange={() => { setPlan({ ...plan, [s.id]: w }); setRan(false); }} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {ran && <p className="aistep-after" data-tone={ok ? "teal" : "amber"}><b>{ok ? "Good" : "Trouble"}</b> {s[plan[s.id]]}</p>}
            </li>
          );
        })}
      </ol>
      <Say tone={wrong ? "amber" : "teal"}>
        {ran && (wrong ? <><b>{wrong === 1 ? "One step is" : `${wrong} steps are`} in the wrong hands.</b> Ask whether you could write down an exact rule for it.</> : <><b>That works, and only one step uses AI.</b> You could write down an exact rule for the other three. Nobody can write one for every way that a customer might describe a sick trumpet.</>)}
      </Say>
      <div className="toy-row"><Button size="sm" onClick={() => setRan(true)}>Run 100 messages</Button></div>
    </Toy>
  );
}

/** U4.5, main toy: mark examples, settle what you and a colleague disagree on, then watch the feature follow your rules. */
export function StandardToy() {
  const name = useId();
  const [marks, setMarks] = useState<Marks>({});
  const [off, setOff] = useState<number[]>([]);
  const [stage, setStage] = useState<"mark" | "settle" | "built">("mark");
  const [rules, setRules] = useState<Rules>({});
  const root = useRef<HTMLDivElement>(null);
  const to = (sel: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(sel)?.focus());

  const done = EXAMPLES.filter((e) => marks[e.id]).length;
  const ok = settled(rules);

  function compare() {
    const again = recheck(marks).map((e) => e.id);
    setOff(again);
    if (again.length) return to(`[data-id="${again[0]}"]`);
    setStage("settle");
    to("[data-head]");
  }
  function restart() {
    setMarks({}); setOff([]); setRules({}); setStage("mark");
    to("[data-id]");
  }
  const options = (t: Topic) => (["out", "in", "ask"] as const).map((c) => (
    <label key={c}>
      <input type="radio" name={`${name}-${t}`} checked={rules[t] === c} onChange={() => setRules({ ...rules, [t]: c })} />
      <span>{TOPICS[t].options[c]}</span>
    </label>
  ));

  return (
    <Toy
      title="Decide what a good ticket is"
      goal={<>Here are eight tickets that people at the front desk wrote last month. The person at the workbench only sees the ticket. <b>Mark them, agree on rules with Tomas, and see what gets built.</b></>}
      note={MADE_UP}
    >
      <div ref={root} className="aistep-root">
        {stage === "mark" && (
          <ol className="aistep-sheet">
            {EXAMPLES.map((e) => (
              <li key={e.id} className={off.includes(e.id) ? "is-off" : ""}>
                <h4 tabIndex={-1} data-id={e.id}>Ticket {e.id}{off.includes(e.id) && <em>Look again</em>}</h4>
                <p className="aistep-wrote"><span className="sr-only">The customer wrote: </span>“{e.wrote}”</p>
                <p className="aistep-ticket">{e.ticket}</p>
                <div className="aistep-marks" role="group" aria-label={`Your mark for ticket ${e.id}`}>
                  {(["good", "bad"] as const).map((m) => (
                    <button key={m} type="button" className={`is-${m}`} aria-pressed={marks[e.id] === m} onClick={() => { setMarks({ ...marks, [e.id]: m }); setOff(off.filter((x) => x !== e.id)); }}>{SIGN[m]}</button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        )}

        {stage !== "mark" && (
          <>
            <h4 data-head tabIndex={-1}>{stage === "settle" ? "You and Tomas agree on 5 of 8" : "Your rules"}</h4>
            {stage === "settle" ? (
              <>
                <p>You marked three tickets differently. None of them has a mistake in it, so neither of you is wrong. You want different things from a ticket. Choose a rule for each one.</p>
                <ol className="aistep-settle">
                  {disputed.map((e) => (
                    <li key={e.id}>
                      <p className="aistep-wrote">“{e.wrote}”</p>
                      <p className="aistep-ticket">{e.ticket}</p>
                      <p><b>You:</b> {SIGN[marks[e.id]]}</p>
                      <p><b>Tomas:</b> {SIGN[tomas(e, marks)]}. “{TOPICS[e.topic].tomas[tomas(e, marks)]}”</p>
                      <fieldset><legend>{TOPICS[e.topic].ask}</legend>{options(e.topic)}</fieldset>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <>
                <div className="aistep-rules">
                  {TOPIC_IDS.map((t) => <fieldset key={t}><legend>{TOPICS[t].ask}</legend>{options(t)}</fieldset>)}
                </div>
                <h4 data-board tabIndex={-1}>What the AI step writes for four new messages</h4>
                <ol className="aistep-board">
                  {NEW.map((m) => {
                    const t = ticket(m, rules);
                    return (
                      <li key={m.id}>
                        <p className="aistep-wrote">“{m.wrote}”</p>
                        <div className="aistep-ticket">
                          <p>{t.base}</p>
                          {t.extra.map((x) => <p key={x.topic} data-topic={x.topic}>{x.text}</p>)}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <h4>What your shop gets</h4>
                <ul className="aistep-then">
                  {TOPIC_IDS.map((t) => <li key={t} data-tone={rules[t] === "ask" ? "amber" : "cyan"}>{TOPICS[t].then[rules[t]!]}</li>)}
                </ul>
              </>
            )}
          </>
        )}

        <Say tone={stage === "built" && ok ? "teal" : "amber"}>
          {stage === "mark" ? off.length > 0 && <><b>Look again at {off.length === 1 ? "one ticket" : `${off.length} tickets`}.</b> Compare each one with what the customer wrote. {EXAMPLES.find((e) => e.id === off[0])!.why}</> : stage === "built" && (ok ? (
            <><b>Now you and Tomas would give all eight tickets the same mark.</b> You had to choose, though: these three questions alone could make eight different products, and each of them would suit somebody. Change a rule and watch the tickets.</>
          ) : (
            <><b>You still only agree on {EXAMPLES.filter((e) => agreed(e, rules)).length} of 8.</b> The AI adds something to one ticket and not to the next, and you can&apos;t say which one is right. Make the choice yourself.</>
          ))}
        </Say>
        <div className="toy-row">
          {stage === "mark" && <><Button size="sm" disabled={done < EXAMPLES.length} onClick={compare}>Compare with Tomas</Button><span className="text-dim">{done} of {EXAMPLES.length} marked</span></>}
          {stage === "settle" && <Button size="sm" disabled={!allChosen(rules)} onClick={() => { setStage("built"); to("[data-board]"); }}>Build it with these rules</Button>}
          {stage !== "mark" && <Button size="sm" variant="ghost" onClick={restart}>Start over</Button>}
        </div>
      </div>
    </Toy>
  );
}

/** U4.5, last toy: read what it got wrong, make at most two changes, and test on messages it hasn't seen. */
export function MissesToy() {
  const [changes, setChanges] = useState<Change[]>([]);
  const [shown, setShown] = useState<"first" | "marked" | "unseen">("first");
  const head = useRef<HTMLHeadingElement>(null);
  const used = shown === "first" ? [] : changes;
  const set = shown === "unseen" ? UNSEEN : MARKED;
  const won = shown === "unseen" && goodEnough(changes);
  const show = (s: "marked" | "unseen") => { setShown(s); requestAnimationFrame(() => head.current?.focus()); };
  const pick = (c: Change) => { setChanges(changes.includes(c) ? changes.filter((x) => x !== c) : [...changes, c]); setShown("first"); };
  const full = changes.length >= MOST_CHANGES;

  return (
    <Toy
      title="Get it good enough to use"
      goal={<>The step has written tickets for ten messages that you&apos;d marked, and four came out wrong. By hand, you get about {BY_HAND} in 10 right. You and Tomas agreed to use it <b>if it gets {BAR} of 10 right on messages that it hasn&apos;t seen.</b> Make up to two changes.</>}
      note={MADE_UP}
    >
      <div className="aistep-root">
        <Board ref={head} title={shown === "first" ? "First try, on the ten you marked" : shown === "marked" ? "The same ten, after your changes" : "Ten new messages"} misses={left(set, used)} all={set} />
        <fieldset className="aistep-changes">
          <legend>What do you change? <span className="text-dim">({changes.length} of {MOST_CHANGES})</span></legend>
          {CHANGES.map((c) => (
            <label key={c.id}>
              <input type="checkbox" checked={changes.includes(c.id)} disabled={full && !changes.includes(c.id)} onChange={() => pick(c.id)} />
              <span>{c.text}</span>
            </label>
          ))}
        </fieldset>
        <Say tone={won ? "teal" : "amber"} icon={shown === "marked" ? "search" : undefined}>
          {shown === "marked" ? (right(MARKED, changes) === SET ? <><b>All ten are right now.</b> But you chose the changes while you were looking at these ten. Does it work on any others?</> : <><b>{right(MARKED, changes)} of 10.</b> Read the ones that are still wrong. You can change something else, or see how it does on new messages.</>) : shown === "unseen" && (won ? (
            <><b>{right(UNSEEN, changes)} of 10 on messages it hasn&apos;t seen, so you can start using it.</b> It knew what it needed to know, and it was told what you want. It still takes sarcasm for praise. You could work on that for another week, or keep an eye out for it, because this is already better than what you do now.</>
          ) : (
            <><b>{right(UNSEEN, changes)} of 10 on new messages.</b> {advice(changes)}</>
          ))}
        </Say>
        <div className="toy-row">
          <Button size="sm" disabled={!changes.length || shown !== "first"} onClick={() => show("marked")}>Run the ten again</Button>
          {shown !== "first" && <Button size="sm" disabled={shown === "unseen"} onClick={() => show("unseen")}>Try ten new messages</Button>}
        </div>
      </div>
    </Toy>
  );
}

function Board({ ref, title, misses, all }: { ref: React.Ref<HTMLHeadingElement>; title: string; misses: Miss[]; all: Miss[] }) {
  // The ones that can go wrong come first, so a fixed one turns green where it stood.
  const tiles = Array.from({ length: SET }, (_, i) => !!all[i] && misses.includes(all[i]));
  return (
    <div className="aistep-run">
      <h4 ref={ref} tabIndex={-1}>{title}: {SET - misses.length} of {SET} right</h4>
      <div className="aistep-tiles" aria-hidden>{tiles.map((bad, i) => <i key={i} className={bad ? "is-bad" : ""}>{bad ? "✕" : "✓"}</i>)}</div>
      {misses.length > 0 && (
        <ul>
          {misses.map((m) => (
            <li key={m.wrote}>
              <p className="aistep-wrote">“{m.wrote}”</p>
              <p className="aistep-ticket">{m.ticket}</p>
              <p><b>Problem:</b> {m.problem}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
