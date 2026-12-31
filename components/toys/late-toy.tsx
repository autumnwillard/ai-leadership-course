"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { LAST, RULES, SECOND, timeOf } from "./late-model";
import { Toy } from "./toy";
import "./late.css";

const pct = (half: number) => `${(half / LAST) * 100}%`;
const GUESS = 2;

export function LateToy() {
  const [step, setStep] = useState<"read" | "guess" | "ran">("read");
  const [guess, setGuess] = useState(GUESS);
  const head = useRef<HTMLHeadingElement>(null);
  const go = (to: typeof step) => {
    flushSync(() => setStep(to));
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const right = guess === SECOND;

  return (
    <Toy title="Would you have known?" goal="Read what the agent built, and accept it if it looks right. Then see if you can say what it does on an unusual evening." note="Larkspur and its patients are made up.">
      {step === "read" ? (
        <>
          <h4 ref={head} tabIndex={-1} className="late-h">How the waitlist works</h4>
          <ol className="late-rules">{RULES.map((r) => <li key={r}>{r}</li>)}</ol>
          <p className="late-ok">All 14 tests pass.</p>
          <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => go("guess")}>Looks right, accept it</button></div>
        </>
      ) : (
        <>
          <h4 ref={head} tabIndex={-1} className="late-h">{step === "guess" ? "It's 8 pm. Somebody cancels tomorrow's 8:30 am" : `Carl's text went out at ${timeOf(SECOND)}`}</h4>
          {step === "guess" && <p>Two people want it. Bea has waited six weeks. Carl joined today. Bea gets a text right away, but they&apos;re at the movies with their phone off. <b>Without going back to the rules, when does Carl get a text?</b></p>}
          <div className="late-night" data-ran={step === "ran" || undefined}>
            <div className="late-sky" aria-hidden="true">
              {step === "ran" && <span className="late-quiet" style={{ left: pct(2), right: `calc(100% - ${pct(SECOND)})` }}>No texts</span>}
              <i className="late-pin is-bea" style={{ left: 0 }}><b>Bea&apos;s text</b></i>
              {step === "ran" && <i className="late-pin is-yes" style={{ left: pct(4.5) }}><b>Bea says yes</b></i>}
              {step === "ran" && <i className="late-pin is-carl" style={{ left: pct(SECOND) }}><b>Carl&apos;s text</b></i>}
              <i className="late-pin is-you" style={{ left: pct(guess) }} data-side={guess > LAST / 2 ? "left" : undefined}><b>You: {timeOf(guess)}</b></i>
            </div>
            {step === "guess" && <input type="range" min={0} max={LAST} value={guess} aria-label="When Carl gets a text" aria-valuetext={timeOf(guess)} onChange={(e) => setGuess(+e.target.value)} />}
            <p className="late-ends" aria-hidden="true"><span>8 pm</span><span>Midnight</span><span>8:30 am</span></p>
          </div>
          {step === "guess" && <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => go("ran")}>Let the night go by</button></div>}
          <div role="status">
            {step === "ran" && (
              <>
                <p className="late-say"><b>{right ? "You had it." : `You said ${timeOf(guess)}.`}</b> Bea&apos;s two hours ran out at 10 pm. By then it was too late to text Carl, so the appointment sat there all night. Bea saw the text at 10:15 and said yes, but their turn was over. At 8 am, Carl was offered an appointment that started in half an hour.</p>
                <p className="late-say">Every rule did what it says, and all 14 tests still pass. Nobody had asked what happens when a turn ends at night, so nobody had decided it.</p>
              </>
            )}
          </div>
          {step === "ran" && (
            <>
              <details className="late-again"><summary>Look at the rules again</summary><ol className="late-rules">{RULES.map((r) => <li key={r}>{r}</li>)}</ol></details>
              <div className="toy-row"><button type="button" className={buttonClass("ghost", "sm")} onClick={() => { setGuess(GUESS); go("read"); }}>Start over</button></div>
            </>
          )}
        </>
      )}
    </Toy>
  );
}
