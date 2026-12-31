import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./workers.css";

const WORKERS: { name: string; icon: HoloIconName; tone: Tone; good: string; wrong: string }[] = [
  { name: "A program", icon: "code", tone: "azure", good: "You can write the rule down, and it has to be the same every time.", wrong: "The same way for everybody, until somebody fixes the rule. It can’t handle what nobody wrote a rule for." },
  { name: "AI", icon: "brain", tone: "violet", good: "There are too many ways to say it for rules, and something can catch a wrong answer.", wrong: "Now and then, somewhere different each time. The wrong answer looks as good as the right ones." },
  { name: "A person", icon: "person", tone: "teal", good: "It’s rare, it depends on your values, or somebody has to stand behind it.", wrong: "By running out of time, and by missing things when there’s a lot of the same." },
];

/** J3.1: what a program, AI and a person are each good for, and how each one goes wrong. */
export function ThreeWorkers() {
  return (
    <HoloFigure title="Each of the three goes wrong in its own way">
      <ul className="hz-workers">
        {WORKERS.map((w) => (
          <li key={w.name} className="hz-card" data-tone={w.tone}>
            <p className="hz-workers-n"><HoloIcon name={w.icon} /><b>{w.name}</b></p>
            <p><span>Choose it when</span>{w.good}</p>
            <p><span>How it goes wrong</span>{w.wrong}</p>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
