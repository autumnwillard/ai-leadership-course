import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph } from "./icons";
import "./reviewer.css";

const PARTS: { code: string[]; name: string; text: string; tone: Tone }[] = [
  { code: ["name: menu-checker"], name: "Its name", text: "You use this to ask for it.", tone: "azure" },
  { code: ["description: Checks a menu against the recipes. Use before a menu is printed."], name: "When to use it", text: "Your agent reads this to decide whether a job is one for the checker.", tone: "cyan" },
  { code: ["tools: Read, Grep, Glob"], name: "What it can do", text: "Open files, search inside them, and find them by name. Editing isn't on the list, so it can't.", tone: "amber" },
  {
    code: ["Compare each dish's allergens with its recipe.", "For each mistake, copy the recipe line that proves it.", "Skip fonts, prices and wording.", "If nothing is wrong, say so and list the dishes you checked."],
    name: "Its instructions",
    text: "What counts as a mistake, how to prove it, what to skip, and what to say when there's nothing to report.",
    tone: "teal",
  },
];

/** U3.8: the winning menu checker as a real file, each part beside what it does. */
export function ReviewerFile() {
  return (
    <HoloFigure title="The whole reviewer is one short file" caption="The finished menu checker from the exercise. The two lines of dashes separate the settings from the instructions.">
      <dl className="hz-rev-file">
        {PARTS.map((p, i) => (
          <div key={p.name} data-tone={p.tone} className={i === 0 ? "is-first" : i === PARTS.length - 1 ? "is-body" : ""}>
            <dt>
              {p.code.map((c) => (
                <code key={c}>{c}</code>
              ))}
            </dt>
            <dd>
              <b>{p.name}</b>
              <span>{p.text}</span>
            </dd>
          </div>
        ))}
      </dl>
    </HoloFigure>
  );
}

/** U3.8: the tools line limits the reviewer, and nobody else. */
export function WhoCanEdit() {
  return (
    <HoloFigure title="The limit is on the reviewer, not on your agent" caption="The reviewer sends its report to your agent, and your agent can act on it.">
      <svg viewBox="0 0 340 300" className="hz-rev-scene" role="img" aria-label="Your agent, on the left, can read and edit your files. The reviewer, on the right, can read them, but its way to edit them is blocked. It sends a report back to your agent.">
        <g data-tone="cyan">
          <HoloGlyph name="agent" x={62} y={48} size={60} />
          <text className="hz-t is-k" x="62" y="98" textAnchor="middle">Your agent</text>
          <g className="hz-g">
            <path className="hz-run amb" d="M74 108L134 210" />
            <path className="hz-l" d="M134 210l-10-5M134 210v-11" />
          </g>
          <text className="hz-t" x="4" y="156">reads and</text>
          <text className="hz-t" x="4" y="176">edits</text>
        </g>
        <g data-tone="violet">
          <HoloGlyph name="agent" x={278} y={48} size={60} />
          <text className="hz-t is-k" x="278" y="98" textAnchor="middle">Reviewer</text>
          <g className="hz-g">
            <path className="hz-run amb" d="M238 50L106 48" />
            <path className="hz-l" d="M104 48l9-6M104 48l9 6" />
          </g>
          <text className="hz-t" x="171" y="36" textAnchor="middle">report</text>
          <g className="hz-g">
            <path className="hz-run amb" d="M254 108L192 210" />
            <path className="hz-l" d="M192 210v-11M192 210l10-5" />
          </g>
          <text className="hz-t" x="196" y="140" textAnchor="middle">reads</text>
        </g>
        <g data-tone="red">
          <path className="hz-q" strokeDasharray="4 5" d="M292 108V244H216" />
          <path className="hz-l hz-g" strokeWidth="3" d="M282 166l20 20M302 166l-20 20" />
          <text className="hz-t is-k" x="276" y="206" textAnchor="end">can&apos;t edit</text>
        </g>
        <g data-tone="azure">
          <HoloGlyph name="note" x={164} y={240} size={64} />
          <text className="hz-t is-k" x="164" y="292" textAnchor="middle">Your files</text>
        </g>
      </svg>
    </HoloFigure>
  );
}
