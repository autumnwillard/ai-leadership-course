import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./session.css";

type Part = { mins: number; icon: HoloIconName; name: string; text: string; tone: Tone };
const PARTS: Part[] = [
  { mins: 3, icon: "speech", name: "You go first", text: "Say what the meeting is for. Then show a mistake of your own.", tone: "cyan" },
  { mins: 12, icon: "eye", name: "One real session", text: "What they asked for, what the agent did, and where it went wrong.", tone: "azure" },
  { mins: 7, icon: "search", name: "Questions about the work", text: "“What did you check?” “What made you notice?” “What would you do differently?”", tone: "azure" },
  { mins: 5, icon: "note", name: "One thing to keep", text: "Write the line down together, and name who looks after it.", tone: "teal" },
  { mins: 3, icon: "people", name: "Who's next", text: "Ask for a volunteer, and set the date.", tone: "cyan" },
];

/** L1.3: the whole plan for a first meeting, on one page. The bars are as tall as the time they take. */
export function MeetingPlan() {
  return (
    <HoloFigure title="Most of the half hour goes to one session and the questions about it">
      <p className="hz-session-side"><b>The day before</b> Go through the session with whoever is sharing it. Take out customers&apos; details, and agree on what to show.</p>
      <ol className="hz-session">
        {PARTS.map((p, i) => {
          const from = PARTS.slice(0, i).reduce((n, x) => n + x.mins, 0);
          return (
            <li key={p.name} data-tone={p.tone} style={{ minHeight: `${2.5 + p.mins * 0.35}rem` }}>
              <p className="hz-session-t">{from}–{from + p.mins} <span>min</span></p>
              <HoloIcon name={p.icon} />
              <p><b>{p.name}</b> {p.text}</p>
            </li>
          );
        })}
      </ol>
      <p className="hz-session-side"><b>The same day</b> Put the line where people will use it, and thank whoever shared.</p>
    </HoloFigure>
  );
}
