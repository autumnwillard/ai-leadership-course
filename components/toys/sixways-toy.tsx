"use client";

import { useState, type ReactNode } from "react";
import { HoloIcon } from "@/components/visuals/icons";
import { ASKS, builds, MOST, result, RIGHT, type AskId } from "./sixways-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./sixways.css";

export function SixWaysToy() {
  const [asked, setAsked] = useState<AskId[]>([]);
  const { kind, different } = result(asked);
  const made = builds(asked);
  const kinds = [...new Set(made)];
  const toggle = (id: AskId) => setAsked(asked.includes(id) ? asked.filter((a) => a !== id) : [...asked, id]);
  const full = asked.length === MOST;

  const say: Record<typeof kind, ReactNode> = {
    six: asked.length ? <>That sounded useful, but it doesn&apos;t tell anybody what to build. The six agents still make six different things.</> : <>Six agents, six different things. Any of them could be what the cities meant.</>,
    some: <>The agents still make {different} different things.{full ? " Take back a question and try another one." : " You have one question left."}</>,
    polite: <>All six build the same thing now, but it&apos;s your own idea. You suggested it, and the city was polite. Nobody has told you yet what goes wrong.</>,
    ready: <><b>All six build the same thing, and it would have helped the last person who complained.</b> Riders lock the bike, their phone can&apos;t send the return, and the ride goes on until the next morning. An agent could do this job alone now.</>,
  };

  return (
    <Toy
      title="Give one sentence to six agents"
      goal={<>Each of them got “Make it easier to return a bike.” Joss has time for two questions. <b>Choose two, so that all six agents would build the same thing, and the right one.</b></>}
      note="The answers and the agents' ideas are made up."
    >
      <ul className="six-asks">
        {ASKS.map((a) => {
          const on = asked.includes(a.id);
          return (
            <li key={a.id} data-on={on || undefined}>
              <button type="button" aria-pressed={on} disabled={!on && full} onClick={() => toggle(a.id)}><HoloIcon name={a.id === "watch" ? "eye" : "speech"} />{a.ask}</button>
              {on && <p>{a.answer}</p>}
            </li>
          );
        })}
      </ul>
      <h4 className="six-h">What the six agents would build</h4>
      <ol className="six-made" data-ready={kind === "ready" || undefined}>
        {made.map((m, i) => (
          <li key={i} data-k={kinds.indexOf(m)} data-right={(kind === "ready" && m === RIGHT) || undefined}>
            <HoloIcon name="agent" />
            <span key={m}>{m}</span>
          </li>
        ))}
      </ol>
      <p role="status" className="toy-say">{say[kind]}</p>
    </Toy>
  );
}
