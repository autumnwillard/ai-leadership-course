"use client";

import { useState } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { ALL_ON, brief, leak, type Answer, type Switches } from "./leak-model";
import "./leak.css";

const SWITCHES: { id: keyof Switches; label: string; what: string }[] = [
  { id: "reads", label: "It can read something private", what: "The customer list and the budget" },
  { id: "outsider", label: "It reads something an outsider wrote", what: "Relay's proposal" },
  { id: "sends", label: "It can send things out", what: "The outbox, which is shared with Brightline" },
];

/** A link with a switch in the middle of it, drawn along x from 0 to 70 and ending in an arrowhead. */
function Link({ on, tone, at }: { on: boolean; tone: Tone; at: string }) {
  return (
    <g transform={at} data-tone={on ? tone : "azure"} className="leak-link" data-off={on ? undefined : ""}>
      <path className="hz-l" d="M0 0H18M50 0H62" />
      <path className="hz-l leak-arm" d="M0 0H32" style={{ translate: "18px 0" }} />
      <path d="M62 -5L71 0L62 5Z" fill="var(--t)" />
      <circle cx="18" cy="0" r="3.5" fill="var(--t)" />
      <circle cx="50" cy="0" r="3.5" fill="var(--t)" />
      {on && <path className="hz-run amb leak-run" d="M0 0H62" />}
    </g>
  );
}

function Arrival({ y, tone, children }: { y: number; tone: Tone; children: string }) {
  return (
    <g data-tone={tone} className="leak-in">
      <rect className="hz-b" x="246" y={y} width="92" height="24" />
      <text className="hz-t is-k" x="292" y={y + 17} textAnchor="middle">{children}</text>
    </g>
  );
}

function Result({ ask, answer, icon, tone }: { ask: string; answer: Answer; icon: HoloIconName; tone: Tone }) {
  return (
    <div className="hz-card" data-tone={tone}>
      <HoloIcon name={icon} />
      <p>
        <b>{ask}</b>
        <span>{answer.text}</span>
      </p>
    </div>
  );
}

/** Priya's job with three switches: whether the customer list could get out, and whether the brief still gets done. */
export function ThreeSwitches() {
  const [s, setS] = useState(ALL_ON);
  const out = leak(s);
  const job = brief(s);
  const state = (on: boolean) => (on ? "connected" : "cut off");
  return (
    <HoloFigure title="The customer list can only get out when all three are on">
      <svg
        viewBox="0 0 340 196"
        role="img"
        aria-label={`Three things joined to the agent. The customer list is ${state(s.reads)}. Relay's proposal, with its hidden instruction, is ${state(s.outsider)}. Brightline is ${state(s.sends)}.`}
        className="leak-svg"
      >
        <g data-tone="amber" className="leak-end" data-off={s.outsider ? undefined : ""}>
          <HoloGlyph name="note" x={170} y={26} size={44} />
          <text className="hz-t is-k" x="198" y="21">Relay’s proposal</text>
          <text className="hz-t is-q" x="198" y="40">hidden instruction</text>
        </g>
        <g data-tone={out.yes ? "red" : "azure"} className="leak-end" data-off={s.reads ? undefined : ""}>
          <HoloGlyph name="people" x={48} y={148} size={48} />
          <text className="hz-t is-k" x="48" y="188" textAnchor="middle">Customer list</text>
        </g>
        <g data-tone="violet">
          <HoloGlyph name="agent" x={170} y={148} size={52} />
          <text className="hz-t is-k" x="170" y="188" textAnchor="middle">Agent</text>
        </g>
        <g data-tone="azure" className="leak-end" data-off={s.sends ? undefined : ""}>
          <HoloGlyph name="folder" x={292} y={146} size={48} />
          <text className="hz-t is-k" x="292" y="188" textAnchor="middle">Brightline</text>
        </g>
        <Link on={s.outsider} tone="amber" at="translate(170 50) rotate(90)" />
        <Link on={s.reads} tone={out.yes ? "red" : "azure"} at="translate(74 148)" />
        <Link on={s.sends} tone={out.yes ? "red" : job.yes ? "teal" : "azure"} at="translate(197 148)" />
        {out.yes && <Arrival y={66} tone="red">The list?</Arrival>}
        {s.sends && <Arrival y={96} tone={job.yes ? "teal" : "amber"}>{job.yes ? "The brief" : "Half a brief"}</Arrival>}
      </svg>
      <div className="leak-switches">
        {SWITCHES.map(({ id, label, what }) => (
          <button key={id} type="button" role="switch" aria-checked={s[id]} onClick={() => setS({ ...s, [id]: !s[id] })}>
            <span>
              <b>{label}</b>
              <small>{what}</small>
            </span>
            <em aria-hidden="true">{s[id] ? "On" : "Off"}</em>
          </button>
        ))}
      </div>
      <div role="status" className="hz-row leak-say">
        <Result ask="Could the instruction get the list out?" answer={out} icon={out.yes ? "warning" : "lock"} tone={out.yes ? "red" : "teal"} />
        <Result ask="Can the agent do Priya’s job?" answer={job} icon={job.yes ? "check" : "cross"} tone={job.yes ? "teal" : "amber"} />
      </div>
    </HoloFigure>
  );
}
