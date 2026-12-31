import { HoloFigure } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./demo.css";

const REST: { days: number; icon: HoloIconName; what: string }[] = [
  { days: 5, icon: "speech", what: "Decide what it does when a message isn't clear" },
  { days: 11, icon: "plug", what: "Connect it to real calendars, and test it there" },
  { days: 8, icon: "eye", what: "Review the code, and fix what's wrong" },
  { days: 6, icon: "people", what: "Get Support ready, and start with a few customers" },
];

/** P1.4: one day of demo next to the thirty working days that come after it. */
export function DemoAndRest() {
  return (
    <HoloFigure title="The demo took 1 day. The rest takes 30" caption="Each square is a working day for one engineer. The numbers are made up, and they already count on an agent writing most of the code.">
      <ul className="hz-demo">
        {[{ days: 1, icon: "agent" as const, what: "An agent builds the demo" }, ...REST].map((r, i) => (
          <li key={r.what} data-tone={i ? "amber" : "violet"}>
            <HoloIcon name={r.icon} />
            <p>
              <b>{r.days === 1 ? "1 day" : `${r.days} days`}</b> {r.what}
            </p>
            <span aria-hidden="true">
              {Array.from({ length: r.days }, (_, k) => (
                <i key={k} />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
