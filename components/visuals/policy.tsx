import { HoloFigure } from "./holo";
import "./policy.css";

const PARTS = [
  { ask: "What's allowed?", line: "An agent can read our project board. It can't change anything there without a yes." },
  { ask: "Who decides?", line: "Marcus says yes or no, and for how long." },
  { ask: "What if I'm not sure?", line: "If you can't reach Marcus, leave it read-only until the next day." },
  { ask: "When do we look again?", line: "Marcus reviews this in March, or sooner if something goes wrong." },
];

/** J5.5: one rule, taken apart into the four things somebody needs from it. */
export function RuleParts() {
  return (
    <HoloFigure title="A rule people can use answers four questions" caption="One line from an invented policy. The first two parts belong to this rule. The last two can be shared by the whole page.">
      <dl className="hz-policy">
        {PARTS.map((p, i) => (
          <div key={p.ask} data-tone={i < 2 ? "cyan" : "teal"}>
            <dt>{p.ask}</dt>
            <dd>{p.line}</dd>
          </div>
        ))}
      </dl>
    </HoloFigure>
  );
}
