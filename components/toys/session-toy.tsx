"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { easeAfter, end, hear, keeps, KEEPS, OPENING_ORDER, OPENINGS, SCENES, STOPS, OTHERS, type KeepId, type OpeningId, type Stop } from "./session-model";
import { Toy } from "./toy";
import "./session.css";

const EASE = ["Theo wants this to be over", "Theo is being careful", "Theo is relaxed", "Theo is enjoying this"];
const left = (n: number) => (n === 0 ? "No stops left" : `${n} ${n === 1 ? "stop" : "stops"} left`);

/** The other four, with Theo at the front. `hands` is how many would go next, once it's over. */
function Room({ ease, hands }: { ease: number; hands?: number }) {
  return (
    <svg viewBox="0 0 320 84" className="session-room" aria-hidden="true">
      <g className="session-theo" data-ease={ease}>
        <circle cx="24" cy="24" r="13" />
        <path d="M4 66c0-18 8-26 20-26s20 8 20 26" />
        <path className="session-face" d={ease === 0 ? "M18 30q6-5 12 0" : ease === 1 ? "M18 29h12" : "M18 27q6 6 12 0"} />
        <circle className="f" cx="19" cy="21" r="1.6" />
        <circle className="f" cx="29" cy="21" r="1.6" />
      </g>
      {Array.from({ length: OTHERS }, (_, i) => {
        const x = 112 + i * 58;
        const up = hands !== undefined && i < hands;
        return (
          <g key={i} className={up ? "session-up" : ""}>
            <circle cx={x} cy="44" r="10" />
            <path d={`M${x - 18} 82c1-16 7-24 18-24s17 8 18 24`} />
            {up && <path d={`M${x + 14} 66l5-36M${x + 19} 30l-4-7M${x + 19} 30l1-9M${x + 19} 30l6-6`} />}
          </g>
        );
      })}
    </svg>
  );
}

export function SessionToy() {
  const [opening, setOpening] = useState<OpeningId | null>(null);
  const [scene, setScene] = useState(-1);
  const [stops, setStops] = useState<Stop[]>([]);
  const [asking, setAsking] = useState(false);
  const [keep, setKeep] = useState<KeepId | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // The buttons change at every step, so focus goes to the heading above them.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    head.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "nearest" });
  }, [opening, scene, stops, asking, keep]);

  const spare = STOPS - stops.length;
  const heard = opening ? hear(opening, stops) : [];
  const ease = opening ? easeAfter(opening, stops) : 1;
  const over = scene >= SCENES.length;
  const now = SCENES[scene];
  const here = stops.findIndex((s) => s.scene === scene);
  const result = opening && keep ? end(opening, stops, keep) : null;

  function restart() {
    setOpening(null);
    setScene(-1);
    setStops([]);
    setAsking(false);
    setKeep(null);
  }

  return (
    <Toy
      title="Host Theo's session"
      goal={
        <>
          You&apos;re hosting, and Theo is about to put a session on the screen. There&apos;s time to stop it twice and ask something. <b>Finish with one habit the others can use, and with Theo glad they did it.</b>
        </>
      }
      note="Theo's session, the clinics and the numbers are made up."
    >
      <div ref={top} className="session-stage">
        <ol className="session-reel" aria-label="The session">
          {SCENES.map((s, i) => (
            <li key={s.title} className={i === scene ? "is-now" : i < scene ? "is-seen" : ""} aria-current={i === scene ? "step" : undefined}>
              <span>{i <= scene ? s.title : `Part ${i + 1}`}</span>
              {stops.some((x) => x.scene === i) && <b>Stopped</b>}
            </li>
          ))}
        </ol>

        <div role="status" className="session-screen" data-tone={result ? (result.won ? "teal" : "amber") : undefined}>
          {!opening && <p className="session-wait">Theo has plugged in a laptop. Everybody is looking at you.</p>}
          {opening && scene < 0 && (
            <>
              <p className="session-says"><b>You:</b> {OPENINGS[opening].say}</p>
              <p className="session-then">{OPENINGS[opening].back}</p>
            </>
          )}
          {now && (
            <>
              {now.lines.map((l) => (
                <p key={l.text} className="session-line" data-who={l.who}>
                  <b>{l.who}</b> {l.text}
                </p>
              ))}
              {now.then && <p className="session-then">{now.then}</p>}
              {here >= 0 && (
                <div className="session-talk">
                  <p><b>You:</b> {now.asks[stops[here].ask].ask}</p>
                  <p><b>Theo:</b> “{heard[here].says}”</p>
                </div>
              )}
            </>
          )}
          {over && !result && <p className="session-wait">That&apos;s the end of the session. There are ten minutes left.</p>}
          {result && (
            <>
              <p className="session-later">After the meeting</p>
              <h4 className="session-title">{result.title}</h4>
              <p>{result.text}</p>
              <p className="session-cost"><b>{result.won ? "What it costs:" : "Next time:"}</b> {result.cost}</p>
            </>
          )}
        </div>
        <Room ease={ease} hands={result?.hands} />
        <p className="session-mood">
          <b>{EASE[ease]}</b>
          <span>{result ? `${result.hands} of the other ${OTHERS} would show a session next` : left(spare)}</span>
        </p>
      </div>

      <h4 ref={head} tabIndex={-1} className="session-h">
        {!opening
          ? "How do you open the meeting?"
          : result
            ? "You can host it again and try something else."
            : over
              ? "What does the team write down?"
              : asking
                ? "What do you ask?"
                : scene < 0
                  ? "Theo is ready."
                  : here >= 0
                    ? "Theo is waiting to go on."
                    : "Stop here, or keep watching?"}
      </h4>

      {!opening && (
        <ul className="session-picks">
          {OPENING_ORDER.map((o) => (
            <li key={o}><button type="button" onClick={() => setOpening(o)}>“{OPENINGS[o].say}”</button></li>
          ))}
        </ul>
      )}
      {asking && now && (
        <ul className="session-picks">
          {now.asks.map((a, ask) => (
            <li key={a.ask}>
              <button type="button" onClick={() => { setStops([...stops, { scene, ask }]); setAsking(false); }}>“{a.ask}”</button>
            </li>
          ))}
        </ul>
      )}
      {opening && !asking && !over && (
        <div className="session-row">
          {now && here < 0 && spare > 0 && <Button size="sm" variant="secondary" onClick={() => setAsking(true)}>Stop here and ask</Button>}
          <Button size="sm" onClick={() => setScene(scene + 1)}>{scene < 0 ? "Start the session" : scene === SCENES.length - 1 ? "Finish the session" : "Keep watching"}</Button>
        </div>
      )}
      {over && opening && !result && (
        <ul className="session-picks">
          {keeps(opening, stops).map((k) => (
            <li key={k}><button type="button" onClick={() => setKeep(k)}><b>{KEEPS[k].title}</b> {KEEPS[k].text}</button></li>
          ))}
        </ul>
      )}
      {result && (
        <div className="session-row">
          <Button size="sm" variant={result.won ? "ghost" : "primary"} onClick={restart}>Host it again</Button>
        </div>
      )}
    </Toy>
  );
}
