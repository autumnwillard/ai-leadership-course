import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./clash.css";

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

/** U3.13: the three kinds of clash from the toy, each with its fix. */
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
