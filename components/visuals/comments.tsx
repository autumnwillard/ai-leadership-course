import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./comments.css";

type Rung = { icon: HoloIconName; name: string; text: string; forgets: string; tone: Tone };
const RUNGS: Rung[] = [
  { icon: "lock", name: "Make it impossible", text: "The log hides every phone number it's given.", forgets: "Nothing gets out.", tone: "teal" },
  { icon: "cross", name: "Have a check stop it", text: "A check reads the change and finds client.phone in a log line.", forgets: "The change can't go in until it's fixed.", tone: "teal" },
  { icon: "tools", name: "Test for it", text: "A test sends a reminder, then looks in the log for the number.", forgets: "The test fails, if it tries that part of the program.", tone: "cyan" },
  { icon: "note", name: "Write it down", text: "A line in CLAUDE.md says to log the client's id.", forgets: "Nothing happens. The number goes in the log.", tone: "amber" },
  { icon: "eye", name: "A person reads for what's left", text: "Lena reads the change and may notice it.", forgets: "It depends how busy Lena is.", tone: "amber" },
];

/** E3.2: the order to try things in, with the log comment as the example. */
export function OrderToTry() {
  return (
    <HoloFigure title="Start at the top, and only move down if you can't do that one" caption="The same mistake each time: a client's phone number in the log.">
      <ol className="hz-comments">
        {RUNGS.map((r, i) => (
          <li key={r.name} data-tone={r.tone}>
            <HoloIcon name={r.icon} />
            <div>
              <b>
                {i + 1}. {r.name}
              </b>
              <p>{r.text}</p>
            </div>
            <p className="hz-comments-if">
              <small>If somebody forgets</small>
              {r.forgets}
            </p>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
