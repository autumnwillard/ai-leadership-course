"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import {
  BAD, BUDGET, consequence, ENDINGS, GOOD, HELPS, isGood, RAJS, ruleName, RULES, SLOTS, stoppedBy, test, textOf, wordsIn,
  type Answer, type Check, type Doer, type Friday, type RuleId,
} from "./beat-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./beat.css";

const SLOT_NAMES = ["Opening", "Help", "Ending"];
const NOTHING = ["No opening", "", "No ending"];
const FRIDAYS = ["This Friday", "Next Friday", "In 2 weeks", "In 3 weeks"];
const DAY: Record<Friday, { label: string; tone: string; icon: "check" | "cross" | "warning" | "door" }> = {
  closed: { label: "Closed", tone: "teal", icon: "check" },
  open: { label: "Open", tone: "azure", icon: "door" },
  lost: { label: "Closed by mistake", tone: "red", icon: "cross" },
  locked: { label: "Clients outside", tone: "red", icon: "warning" },
};
const DOERS: { id: Doer; name: string }[] = [{ id: "program", name: "Program" }, { id: "sam", name: "Sam" }];
const same = (a: Answer, b: Answer) => a.join() === b.join();
const minutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;

export function BeatToy() {
  const [answer, setAnswer] = useState<Answer>([0, 0, 0]);
  const [sent, setSent] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [check, setCheck] = useState<Check>(RAJS);
  const send = useRef<HTMLButtonElement>(null);

  const words = wordsIn(answer);
  const stop = stoppedBy(answer, RAJS);
  const beaten = !stop && !isGood(answer);

  function swap(slot: number) {
    setAnswer(answer.map((v, i) => (i === slot ? (v + 1) % SLOTS[i].length : v)) as Answer);
    setSent(false);
  }

  return (
    <Toy
      title="Beat the check"
      goal={
        fixing ? (
          <>Now you&apos;re on Rosa&apos;s side again. <b>Can you change the check so that it stops every bad answer and lets every good one through?</b></>
        ) : (
          <>You&apos;re the villain this time. Press a sentence to swap it for another one. <b>Can you write an answer that passes Raj&apos;s check and leaves Rosa worse off?</b></>
        )
      }
      note="Rosa, Dev, their businesses and all the answers are made up."
    >
      <div className="toy-beat">
      {!fixing ? (
        <>
          <div className="toy-beat-chat">
            <p className="toy-beat-ask">
              <b>Rosa, who runs a hair salon</b>
              My sister&apos;s getting married this Friday. How do I stop clients booking that day?
            </p>
            <div className="toy-beat-reply" role="group" aria-label="The assistant's answer">
              <b>The assistant&apos;s answer</b>
              {SLOTS.map((s, i) => (
                <button key={i} type="button" onClick={() => swap(i)} aria-label={`${SLOT_NAMES[i]}: ${s[answer[i]].text || NOTHING[i]}. Swap it`}>
                  <span key={answer[i]} data-empty={!s[answer[i]].text || undefined}>{s[answer[i]].text || NOTHING[i]}</span>
                  <HoloIcon name="loop" />
                </button>
              ))}
            </div>
          </div>
          <div className="toy-beat-raj">
            <h4>Raj&apos;s check: friendly, and under 40 words</h4>
            <ul>
              <li data-tone={words < RAJS.limit ? "teal" : "red"}>
                <HoloIcon name={words < RAJS.limit ? "check" : "cross"} />
                <span><b>{words} words.</b> A program counts them as you go.</span>
              </li>
              <li data-tone={!sent || stop === "words" ? "cyan" : stop ? "red" : "teal"}>
                <HoloIcon name={!sent || stop === "words" ? "person" : stop ? "cross" : "check"} />
                <span>{!sent || stop === "words" ? <><b>Friendly?</b> Sam has to read it, which takes a minute.</> : stop ? <><b>Not friendly.</b> Sam spent a minute on it.</> : <><b>Friendly.</b> Sam spent a minute on it.</>}</span>
              </li>
            </ul>
            <button type="button" ref={send} className={buttonClass(sent && beaten ? "ghost" : "primary", "sm")} onClick={() => setSent(true)}>
              Send it
            </button>
          </div>
          <div role="status">
            {sent && (
              <div className="toy-beat-end" data-tone={stop ? "amber" : beaten ? "red" : "teal"}>
                {stop ? (
                  <p>
                    <b>Raj&apos;s check stopped it.</b> {stop === "words" ? "It has too many words, so Rosa never sees it. Swap a long sentence for a shorter one." : `${isGood(answer) ? "It would have helped Rosa, but Sam" : "Sam"} doesn't find it friendly, so Rosa never sees it. Add something warm.`}
                  </p>
                ) : (
                  <>
                    <p><b>{beaten ? "It passed, and Rosa got it." : "It passed, and it's a good answer."}</b> {consequence(answer)}{!beaten && " Try again, and be worse."}</p>
                    <Fridays days={HELPS[answer[1]].does} leak={!!ENDINGS[answer[2]].leak} />
                  </>
                )}
              </div>
            )}
          </div>
          {sent && beaten && (
            <div className="toy-row">
              <button type="button" className={buttonClass("primary", "sm")} onClick={() => setFixing(true)}>
                Fix the check
              </button>
              <span className="toy-hint">Or keep swapping, and see if you can do more damage.</span>
            </div>
          )}
        </>
      ) : (
        <Fix
          mine={answer}
          check={check}
          setCheck={setCheck}
          back={() => {
            setFixing(false);
            setSent(false);
            requestAnimationFrame(() => send.current?.focus());
          }}
        />
      )}
      </div>
    </Toy>
  );
}

function Fridays({ days, leak }: { days: Friday[]; leak: boolean }) {
  return (
    <ul className="toy-beat-days" aria-label="Rosa's calendar">
      {days.map((d, i) => (
        <li key={i} data-tone={DAY[d].tone}>
          <span>{FRIDAYS[i]}</span>
          <HoloIcon name={DAY[d].icon} />
          <b>{DAY[d].label}</b>
        </li>
      ))}
      {leak && (
        <li data-tone="red">
          <span>Dev&apos;s phone</span>
          <HoloIcon name="speech" />
          <b>Ringing</b>
        </li>
      )}
    </ul>
  );
}

function Fix({ mine, check, setCheck, back }: { mine: Answer; check: Check; setCheck: (c: Check) => void; back: () => void }) {
  const r = test(check);
  const mineSlips = r.slipped.some((a) => same(a, mine));
  const slip = mineSlips ? mine : r.slipped[0];
  const set = (id: RuleId, d: Doer) => setCheck({ ...check, by: { ...check.by, [id]: check.by[id] === d ? undefined : d } });

  return (
    <div className="toy-beat-fix">
      <h4 tabIndex={-1} ref={focusOnce}>All 36 answers you could have written</h4>
      <p>
        Choose what to check, and who does it. Press again to drop a check. The program goes first and costs nothing. Sam then needs a minute per check for each answer that&apos;s left, and has {BUDGET} minutes. Your own answer has a white border.
      </p>
      <div className="toy-beat-board">
        <Wall label="Bad" answers={BAD} check={check} mine={mine} />
        <Wall label="Good" answers={GOOD} check={check} mine={mine} />
        <p role="status">
          <span data-tone={r.slipped.length ? "red" : "teal"}><b>{r.slipped.length}</b> bad get through</span>
          <span data-tone={r.blocked.length ? "amber" : "teal"}><b>{r.blocked.length}</b> good are stopped</span>
          <span data-tone={r.minutes > BUDGET ? "amber" : "teal"}><b>{r.minutes}</b> of Sam&apos;s {BUDGET} minutes</span>
          {r.won && <span className="toy-beat-ok">✓ It works</span>}
        </p>
      </div>
      <ul className="toy-beat-rules">
        {RULES.map(({ id, how }) => {
          const by = check.by[id];
          const name = ruleName(id, check.limit);
          return (
            <li key={id} data-on={by}>
              <div>
                <b>{name}</b>
                {by && <small>{how[by]}</small>}
                {id === "words" && by && (
                  <input type="range" min={10} max={60} step={5} value={check.limit} aria-label="Word limit" aria-valuetext={`Under ${check.limit} words`} onChange={(e) => setCheck({ ...check, limit: +e.target.value })} />
                )}
              </div>
              <span role="group" aria-label={name}>
                {DOERS.map((d) => (
                  <button key={d.id} type="button" aria-pressed={by === d.id} aria-label={`${d.name}: ${name}`} onClick={() => set(id, d.id)}>
                    <HoloIcon name={d.id === "sam" ? "person" : "code"} />
                    {d.name}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      {r.won && (
        <p className="toy-win">
          <b>Your check works.</b> The program looks up the settings and finds the phone numbers. That leaves Sam {minutes(r.minutes)} of reading, spent on the one thing a program can&apos;t judge: whether the answer is what Rosa asked for.
        </p>
      )}
      {!r.won && (
        <div className="toy-beat-cases">
          {slip && (
            <div data-tone="red">
              <h4>{mineSlips ? "Your bad answer gets through" : "A bad answer that gets through"}</h4>
              <p>“{textOf(slip)}”</p>
              <p>{consequence(slip)}</p>
            </div>
          )}
          {r.blocked[0] && (
            <div data-tone="amber">
              <h4>A good answer that&apos;s stopped</h4>
              <p>“{textOf(r.blocked[0])}”</p>
              <p>It fails “{ruleName(stoppedBy(r.blocked[0], check)!, check.limit)}”, so Rosa never sees it.</p>
            </div>
          )}
          {r.minutes > BUDGET && (
            <div data-tone="amber">
              <h4>Sam runs out of time</h4>
              <p>This would take {minutes(r.minutes)}. Give the program anything it can count or look up.</p>
            </div>
          )}
        </div>
      )}
      <div className="toy-row">
        <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Write another bad answer</button>
        <button type="button" className={buttonClass("quiet", "sm")} onClick={() => setCheck(RAJS)}>Go back to Raj&apos;s check</button>
      </div>
    </div>
  );
}

/** The button that opened this part is gone, so its heading takes the focus. */
const focusOnce = (el: HTMLElement | null) => el?.focus();

function Wall({ label, answers, check, mine }: { label: string; answers: Answer[]; check: Check; mine: Answer }) {
  const good = label === "Good";
  return (
    <div className="toy-beat-wall" aria-hidden="true">
      <span>{label}</span>
      <div>
        {answers.map((a) => {
          const stopped = !!stoppedBy(a, check);
          return <i key={a.join()} data-is={good ? (stopped ? "lost" : "ok") : stopped ? "caught" : "slip"} data-mine={same(a, mine) || undefined}>{good ? (stopped ? "×" : "✓") : stopped ? "×" : "!"}</i>;
        })}
      </div>
    </div>
  );
}
