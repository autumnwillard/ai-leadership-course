import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./aistep.css";

const MADE: { icon: HoloIconName; name: string; text: string; tone: Tone }[] = [
  { icon: "note", name: "First rules", text: "You write them from what you and your colleague settled.", tone: "azure" },
  { icon: "tools", name: "Better rules", text: "You read the misses, and add what it couldn't have known.", tone: "azure" },
  { icon: "brain", name: "Next year's model", text: "It's cheaper or stronger, and everybody asks if you should switch.", tone: "violet" },
];

/** U4.5: the marked examples stay the same while the step around them changes. */
export function MarksStay() {
  return (
    <HoloFigure title="The step keeps changing, and your marked examples tell you if it got better">
      <div className="hz-aistep">
        <ol>
          {MADE.map((m) => (
            <li key={m.name} data-tone={m.tone}>
              <HoloIcon name={m.icon} />
              <p><b>{m.name}</b> {m.text}</p>
            </li>
          ))}
        </ol>
        <div className="hz-aistep-set" data-tone="teal">
          <div className="hz-aistep-tiles" aria-hidden>{Array.from({ length: 12 }, (_, i) => <i key={i}>{[1, 3, 8, 9, 11].includes(i) ? "✕" : "✓"}</i>)}</div>
          <p><b>The same marked examples</b> Each version answers all of them, and you count how many match your marks.</p>
        </div>
      </div>
    </HoloFigure>
  );
}
