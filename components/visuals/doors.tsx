import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./doors.css";

type Wait = { icon: HoloIconName; tone: Tone; name: string; signs: string[]; first: string };
const WAITS: Wait[] = [
  { icon: "eye", tone: "cyan", name: "For a person", signs: ["Hours go by before the first comment", "The same one or two people are asked every time", "Huge changes are approved in two minutes"], first: "Make fewer changes and smaller ones, and share out the reading" },
  { icon: "loop", tone: "amber", name: "For the tests", signs: ["A test fails, somebody runs it again, and it passes", "People start something else while they wait", "\"Just run it again\" is normal advice"], first: "Repair the tests that fail at random, then make them faster" },
  { icon: "copies", tone: "azure", name: "To be put together", signs: ["Approved yesterday, and still not in", "The app breaks, but each change had passed", "Changes keep getting taken out again"], first: "Test each change with those that go in ahead of it" },
];

/** E3.1: what a wait looks like at each of the three steps, and what to try first. */
export function WaitSigns() {
  return (
    <HoloFigure title="Each kind of wait leaves its own signs">
      <div className="hz-row hz-doors">
        {WAITS.map((w) => (
          <section key={w.name} className="hz-card" data-tone={w.tone}>
            <h4><HoloIcon name={w.icon} /> <b>{w.name}</b></h4>
            <ul>{w.signs.map((s) => <li key={s}>{s}</li>)}</ul>
            <p><b>Try first</b> {w.first}</p>
          </section>
        ))}
      </div>
    </HoloFigure>
  );
}
