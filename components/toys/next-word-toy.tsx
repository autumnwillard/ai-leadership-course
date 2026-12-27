"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleHelp, CircleX } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { PROMPT, draw, optionsAfter, sentence, type Verdict } from "./next-word-model";
import { Toy } from "./toy";
import "./next-word.css";

const VERDICT: Record<Verdict, { label: string; Icon: typeof CircleX; say: string }> = {
  true: { label: "True", Icon: CircleCheck, say: "That one's true. Write another, and see if you can end up somewhere false." },
  false: { label: "False", Icon: CircleX, say: "It reads perfectly well, and it's false. The capital is Canberra. Nothing on the way told you it had gone wrong." },
  opinion: { label: "Opinion", Icon: CircleHelp, say: "That's more of an opinion. Write another, and see if you can end up somewhere false." },
};

/** U0.1: build a sentence the way a language model does, one likely piece at a time. */
export function NextWordToy() {
  const [picks, setPicks] = useState<number[]>([]);
  const [log, setLog] = useState<{ text: string; verdict: Verdict }[]>([]);
  const first = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const options = optionsAfter(picks);
  const { words, verdict } = sentence(picks);

  // The words on offer change after each pick, so keep the keyboard somewhere useful.
  useEffect(() => {
    if (refocus.current) (first.current ?? main.current)?.focus({ preventScroll: true });
    refocus.current = false;
  }, [picks]);

  function pick(i: number) {
    const next = [...picks, i];
    const s = sentence(next);
    setPicks(next);
    if (s.verdict) {
      const made = { text: s.words.join(" "), verdict: s.verdict };
      setLog((l) => (l.some((x) => x.text === made.text) ? l : [...l, made]));
    }
  }

  return (
    <Toy
      title="What comes next?"
      goal={
        <>
          You&apos;re the AI, and you write one small piece at a time. The bars show how likely each piece is to come next. <b>Finish the sentence a few times. Can you get one that sounds right and isn&apos;t?</b>
        </>
      }
      note="The numbers are invented, and this is a tiny model with a few choices. A real one weighs up a huge number of pieces at every step, and would find this question easy."
    >
      <p className="nw-line">
        {PROMPT}{" "}
        {words.map((w, i) => (
          <span key={`${i}${w}`} className="nw-new">
            {w}{" "}
          </span>
        ))}
        {!verdict && <i aria-hidden className="nw-caret amb" />}
      </p>
      <div className="nw-stage">
        {verdict ? (
          <p className={`nw-end is-${verdict}`}>
            <Verdicts v={verdict} /> {VERDICT[verdict].say}
          </p>
        ) : (
          <ul className="nw-opts" aria-label="What could come next">
            {options.map((o, i) => (
              <li key={`${picks.join()}-${i}`}>
                <button
                  ref={i === 0 ? first : undefined}
                  type="button"
                  onClick={() => {
                    refocus.current = true;
                    pick(i);
                  }}
                >
                  <span className="nw-word">{o.word}</span>
                  <span aria-hidden className="nw-bar">
                    <i style={{ width: `${o.pct}%` }} />
                  </span>
                  <span className="nw-pct num">{o.pct}%</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="toy-row">
        <button ref={main} type="button" className={buttonClass("secondary")} onClick={() => (verdict ? setPicks([]) : pick(draw(options, Math.random())))}>
          {verdict ? "Write another" : "Let the model pick"}
        </button>
      </div>
      <p className="sr-only" role="status">
        {words.length > 0 && `${PROMPT} ${words.join(" ")} ${verdict ? `${VERDICT[verdict].label}. ${VERDICT[verdict].say}` : ""}`}
      </p>
      {log.length > 0 && (
        <div className="nw-log">
          <h4>Same start, so far</h4>
          <ul>
            {log.map((l) => (
              <li key={l.text} className={`is-${l.verdict}`}>
                <span>
                  <span className="nw-dim">{PROMPT}</span> {l.text}
                </span>
                <Verdicts v={l.verdict} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Toy>
  );
}

function Verdicts({ v }: { v: Verdict }) {
  const { Icon, label } = VERDICT[v];
  return (
    <b className="nw-v">
      <Icon aria-hidden /> {label}
    </b>
  );
}
