import { HoloFigure } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u4a.css";

const YOURS: { icon: HoloIconName; what: string; like: string }[] = [
  { icon: "people", what: "Who uses it", like: "Four people read it on a fridge" },
  { icon: "copies", what: "A real example", like: "May's bills, and what each person paid" },
  { icon: "warning", what: "The awkward cases", like: "Somebody is away for a whole month" },
  { icon: "lock", what: "What it must never do", like: "Show your bank details" },
];
const ITS = ["What the page looks like", "How to do the math", "Which buttons it needs", "What to do with a file it can't read"];

/** U4.1: you bring the facts, the agent brings the how. */
export function WhoBringsWhat() {
  return (
    <HoloFigure title="You bring the facts, and the agent works out how" caption="If you care about something on the agent's side, say so. Otherwise, see what it makes first.">
      <div className="hz-brings">
        <div data-tone="cyan">
          <h4>Only you know this</h4>
          <ul>
            {YOURS.map((y) => (
              <li key={y.what}>
                <HoloIcon name={y.icon} />
                <p>
                  <b>{y.what}</b>
                  {y.like}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div data-tone="violet">
          <h4>Leave this to the agent</h4>
          <svg viewBox="0 0 200 92" aria-hidden="true">
            <path className="hz-l hz-g" d="M104 14H188V78H104ZM104 28H188M112 21h3M120 21h3M114 40h40M114 52h62M114 64h30" />
            <path className="hz-run amb" d="M66 46H100" />
            <HoloGlyph name="agent" x={36} y={46} size={62} />
          </svg>
          <ul>
            {ITS.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      </div>
    </HoloFigure>
  );
}

const ROWS = [
  { y: 50, name: "Loses a second entry", on: "2 3 4 5", tone: "teal" },
  { y: 92, name: "Counts the weekend", on: "3 4 5", tone: "teal" },
  { y: 134, name: "Takes dates backwards", on: "4 5", tone: "teal" },
] as const;

/** U4.2: what each kind of check brings to light in the days-available page. */
export function WhatEachCheckFinds() {
  return (
    <HoloSteps
      title="Each check finds something the others could miss"
      steps={[
        { label: "“I tested it, and everything checks out”", text: "You can't see what it tried, or what happened. The page has faults in it, and this sentence doesn't show you any of them." },
        { label: "A try-out", text: "The agent adds time off for Raj twice, the way Marcus would. Both entries are in the list, but the number only changes for one." },
        { label: "Answers you already know", text: "You worked out that Wes has 6 days left. The page says 5, because it counted Saturday and Sunday as days off. Without your answer, 5 looks fine." },
        { label: "A fresh agent that tries to break it", text: "It puts the last day before the first one. The page accepts that, and doesn't say that anything is wrong. It wasn't in your answers, because you'd never do it on purpose." },
        { label: "What's left for you", text: "The page is right now. But is this the number Marcus needs for planning? None of these checks can tell you that." },
      ]}
    >
      <svg viewBox="0 0 340 204" className="hz-finds" role="img" aria-label="A page with three hidden faults. The try-out finds that it loses a second entry. The known answers show that it counts the weekend. A fresh agent finds that it takes dates backwards. At the end, one question is left for a person: is it the right number to plan with?">
        <g data-tone="azure">
          <rect className="hz-b" x="12" y="10" width="222" height="160" />
          <path className="hz-l" d="M12 28H234M20 19h3M28 19h3M36 19h3" />
        </g>
        {ROWS.map((r) => (
          <g key={r.name}>
            <rect className="hz-q" x="24" y={r.y - 12} width="198" height="34" strokeDasharray="4 5" />
            <g data-tone={r.tone} data-on={r.on} data-hide="">
              <rect className="hz-b hz-g" x="24" y={r.y - 12} width="198" height="34" />
              <HoloGlyph name="search" x={42} y={r.y + 5} size={22} />
              <text className="hz-t" x="60" y={r.y + 10}>{r.name}</text>
            </g>
          </g>
        ))}
        <g data-tone="violet" data-on="1" data-hide=""><HoloGlyph name="speech" x={288} y={78} size={62} /></g>
        <g data-tone="violet" data-on="2" data-hide=""><HoloGlyph name="agent" x={288} y={67} size={62} /><path className="hz-run amb" d="M254 67H238" /></g>
        <g data-tone="cyan" data-on="3" data-hide=""><HoloGlyph name="note" x={288} y={95} size={60} /><path className="hz-run amb" d="M258 97H238" /></g>
        <g data-tone="violet" data-on="4" data-hide=""><HoloGlyph name="agent" x={288} y={139} size={62} /><path className="hz-run amb" d="M254 139H238" /></g>
        <g data-tone="cyan" data-on="5" data-hide=""><HoloGlyph name="person" x={288} y={90} size={66} /></g>
        <text className="hz-t is-k" data-tone="cyan" data-on="5" data-hide="" x="170" y="194" textAnchor="middle">Is this the number Marcus needs?</text>
      </svg>
    </HoloSteps>
  );
}
