import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./tidy.css";

type Row = { icon: HoloIconName; name: string; text: string; count: string; tone: Tone };
const QUIET: Row[] = [
  { icon: "eye", name: "Look", text: "The agent reads the issues.", count: "0 emails", tone: "cyan" },
  { icon: "note", name: "List", text: "It writes down 14 pairs, with a reason and a link for each.", count: "0 emails", tone: "cyan" },
  { icon: "cross", name: "Strike out", text: "You find the two that aren't duplicates.", count: "0 emails", tone: "cyan" },
];
const LOUD: Row[] = [
  { icon: "flag", name: "Try two", text: "It closes two issues, and you look at them in the tracker.", count: "5 emails", tone: "amber" },
  { icon: "check", name: "Do the rest", text: "It closes the other ten, and nothing else.", count: "20 emails", tone: "amber" },
];

function Rows({ rows, from, label }: { rows: Row[]; from: number; label?: string }) {
  return (
    <div className="hz-tidy-zone">
      {label && <p>{label}</p>}
      <ol start={from}>
        {rows.map((r, i) => (
          <li key={r.name} data-tone={r.tone}>
            <HoloIcon name={r.icon} />
            <p>
              <b>
                {from + i}. {r.name}
              </b>
              <span>{r.text}</span>
            </p>
            <small>{r.count}</small>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** U3.10: the five steps, split by whether anybody else can see them. */
export function WhoSeesIt() {
  return (
    <HoloFigure title="Three of the five steps happen before anyone else notices" caption="The duplicates from the start of this lesson, done in this order. The numbers are made up.">
      <div className="hz-tidy-steps">
        <Rows rows={QUIET} from={1} label="Only you see this" />
        <div className="hz-tidy-edge" data-tone="amber">
          Your colleagues see this
        </div>
        <Rows rows={LOUD} from={4} />
      </div>
    </HoloFigure>
  );
}

const PARTS: { code: string; text: string; tone: Tone }[] = [
  { code: "mcp", text: "This is about a connected tool", tone: "azure" },
  { code: "tracker", text: "The name of the connection", tone: "cyan" },
  { code: "delete_issue", text: "The tool you're turning off", tone: "amber" },
];

/** U3.10: a deny rule, taken apart. */
export function DenyRule() {
  return (
    <HoloFigure title="One line in a settings file turns off one tool" caption="The two underscores (__) separate the parts.">
      <pre className="hz-tidy-code">{`{
  "permissions": {
    "deny": ["mcp__tracker__delete_issue"]
  }
}`}</pre>
      <dl className="hz-tidy-parts">
        {PARTS.map((p) => (
          <div key={p.code} data-tone={p.tone}>
            <dt>
              <code>{p.code}</code>
            </dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
    </HoloFigure>
  );
}
