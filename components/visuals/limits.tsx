import type { ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph } from "./icons";
import "./limits.css";

const LIMITS: { tone: Tone; name: string; what: string; past: string; art: ReactNode }[] = [
  {
    tone: "cyan",
    name: "A permission rule",
    what: "The app checks a list before each action. If the list says no, the action doesn't happen, however the agent asks.",
    past: "Anything that nobody thought to put on the list.",
    art: (
      <>
        <path className="hz-l" d="M56 50H74M126 50H150" />
        <rect className="hz-b" x="78" y="16" width="46" height="68" />
        <path className="hz-l" d="M86 30l4 4 7-8M86 50l4 4 7-8M87 65l8 8M95 65l-8 8M104 32h12M104 52h12M104 70h12" />
        <path className="hz-l" d="M154 34v32M162 34v32" />
      </>
    ),
  },
  {
    tone: "amber",
    name: "An approval prompt",
    what: "The app stops and asks a person. That suits a few steps that you can't take back, such as emailing customers.",
    past: "Whatever the person says yes to, when it's the fiftieth question of the day and the first 49 were fine.",
    art: (
      <>
        <path className="hz-l" d="M56 50H74" />
        <path className="hz-q" d="M94 14h38v24M89 19h38v24M84 24h38v24" />
        <rect className="hz-b" x="79" y="30" width="38" height="42" />
        <text className="hz-t is-k" x="98" y="58" textAnchor="middle">OK?</text>
        <HoloGlyph name="person" x={158} y={50} size={42} />
      </>
    ),
  },
  {
    tone: "violet",
    name: "A second AI model",
    what: "It looks at what the agent is about to do, and blocks what seems risky or goes beyond what you asked. It's as careful with the fiftieth as with the first.",
    past: "An action that it misjudges, or one that it never sees, such as what a connector does by itself.",
    art: (
      <>
        <path className="hz-l" d="M56 50H74M126 50H150" />
        <circle className="hz-b" cx="100" cy="50" r="25" />
        <HoloGlyph name="agent" x={100} y={50} size={34} />
        <path className="hz-l" d="M154 34v32M162 34v32" />
      </>
    ),
  },
  {
    tone: "teal",
    name: "A sandbox",
    what: "The agent works in a closed-off space. Whatever it tries, it can only reach what's in there with it.",
    past: "Anything that you put inside or leave open, such as a password or the internet.",
    art: (
      <>
        <rect className="hz-b" x="8" y="6" width="98" height="88" />
        <path className="hz-l" d="M58 50H98M90 42l8 8-8 8" />
        <HoloGlyph name="folder" x={146} y={28} size={30} />
        <HoloGlyph name="database" x={166} y={68} size={30} />
      </>
    ),
  },
];

/** J5.2: a rule, a prompt, a second model and a sandbox, and what gets past each one. */
export function FourLimits() {
  return (
    <HoloFigure title="Each kind of limit lets something different through">
      <ul className="hz-limits">
        {LIMITS.map((l) => (
          <li key={l.name} className="hz-card" data-tone={l.tone}>
            <svg viewBox="0 0 190 100" aria-hidden="true">
              {l.art}
              <g data-tone="violet"><HoloGlyph name="agent" x={34} y={50} size={42} /></g>
            </svg>
            <div>
              <b>{l.name}</b>
              <p>{l.what}</p>
              <p><strong>What gets past it:</strong> {l.past}</p>
            </div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
