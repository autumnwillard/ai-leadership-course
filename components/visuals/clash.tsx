import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import "./clash.css";

/** U2.10: every file reaches the agent, none replaces another, so either date can come out. */
export function BothRulesArrive() {
  return (
    <HoloFigure title="Both rules reach the agent, and it can follow only one" caption="The company's rule doesn't replace yours, and yours doesn't replace the company's.">
      <svg viewBox="0 0 340 372" className="hz-clash-scene" role="img" aria-label="Three files lead to one agent. The company's file says to write out the month. The team's file says nothing about dates. Your own file says to write dates short. Two emails come out of the agent: one says March 4 and the other says 3/4.">
        <g data-tone="cyan">
          <HoloGlyph name="note" x={57} y={30} size={48} />
          <text className="hz-t is-k" x="57" y="74" textAnchor="middle">The company&apos;s</text>
          <text className="hz-t" x="57" y="95" textAnchor="middle">“Write out</text>
          <text className="hz-t" x="57" y="113" textAnchor="middle">the month”</text>
          <path className="hz-run amb hz-g" d="M66 124L142 178" />
        </g>
        <g data-tone="azure">
          <HoloGlyph name="note" x={170} y={30} size={48} />
          <text className="hz-t is-k" x="170" y="74" textAnchor="middle">Your team&apos;s</text>
          <text className="hz-t is-q" x="170" y="95" textAnchor="middle">nothing</text>
          <text className="hz-t is-q" x="170" y="113" textAnchor="middle">about dates</text>
          <path className="hz-q" d="M170 124V164" />
        </g>
        <g data-tone="amber">
          <HoloGlyph name="note" x={283} y={30} size={48} />
          <text className="hz-t is-k" x="283" y="74" textAnchor="middle">Yours</text>
          <text className="hz-t" x="283" y="95" textAnchor="middle">“Write dates</text>
          <text className="hz-t" x="283" y="113" textAnchor="middle">short”</text>
          <path className="hz-run amb hz-g" d="M274 124L198 178" />
        </g>
        <g data-tone="violet">
          <HoloGlyph name="agent" x={170} y={200} size={68} />
        </g>
        <g data-tone="cyan">
          <path className="hz-l hz-g" d="M148 236L98 280M98 280l4-11M98 280l11-3" />
          <rect className="hz-b" x="18" y="288" width="140" height="60" rx="3" />
          <text className="hz-t is-q" x="88" y="312" textAnchor="middle">Monday</text>
          <text className="hz-t is-k" x="88" y="334" textAnchor="middle">by March 4</text>
        </g>
        <g data-tone="amber">
          <path className="hz-l hz-g" d="M192 236L242 280M242 280l-4-11M242 280l-11-3" />
          <rect className="hz-b" x="182" y="288" width="140" height="60" rx="3" />
          <text className="hz-t is-q" x="252" y="312" textAnchor="middle">Wednesday</text>
          <text className="hz-t is-k" x="252" y="334" textAnchor="middle">by 3/4</text>
        </g>
      </svg>
    </HoloFigure>
  );
}

const KINDS: { name: string; icon: HoloIconName; tone: Tone; rules: [string, string]; fix: string; why: string }[] = [
  {
    name: "An old rule and a new one",
    icon: "clock",
    tone: "amber",
    rules: ["Tell owners to call.", "Send owners to the booking page."],
    fix: "Delete the old one",
    why: "Somebody added the new rule and forgot the old one was there. Find out which one is true today.",
  },
  {
    name: "A rule and an exception",
    icon: "warning",
    tone: "cyan",
    rules: ["Keep messages under 40 words.", "After surgery, list every warning sign."],
    fix: "Say when each one applies",
    why: "Both rules are right, for different messages. Write the exception into the general rule.",
  },
  {
    name: "Your rule and the team's",
    icon: "people",
    tone: "violet",
    rules: ["Put the list in order of time.", "Sort lists by the pet's name."],
    fix: "Change yours",
    why: "Delete it, or limit it to work that only you see. If you think the team's rule is wrong, ask for it to be changed.",
  },
];

/** U2.10: the three kinds of clash from the toy, each with its fix. */
export function ThreeClashes() {
  return (
    <HoloFigure title="How to fix a clash depends on where it came from">
      <ul className="hz-clash-kinds">
        {KINDS.map((k) => (
          <li key={k.name} data-tone={k.tone}>
            <div className="is-pair">
              <p className="is-name">
                <HoloIcon name={k.icon} />
                <b>{k.name}</b>
              </p>
              <p className="is-rule">{k.rules[0]}</p>
              <p className="is-rule">{k.rules[1]}</p>
            </div>
            <div className="hz-card" data-tone="teal">
              <b>{k.fix}</b>
              <p>{k.why}</p>
            </div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
