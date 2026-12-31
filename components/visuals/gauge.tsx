import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./gauge.css";

const STEPS: { icon: HoloIconName; what: string; count: string; tone: Tone }[] = [
  { icon: "agent", what: "People use AI", count: "People using it every week", tone: "amber" },
  { icon: "code", what: "They make more", count: "Pull requests, documents", tone: "amber" },
  { icon: "send", what: "A clinic gets a fix", count: "Days until it's fixed, fixes that hold", tone: "teal" },
  { icon: "people", what: "Patients show up", count: "Missed appointments", tone: "teal" },
];

/** J4.2: where each number is counted, and what you give up by moving along. */
export function WhereYouCount() {
  return (
    <HoloFigure title="The closer you count to the customer, the harder it is to fake" caption="The first two are output. The last two are outcomes.">
      <ol className="hz-gauge">
        {STEPS.map((s) => (
          <li key={s.what} data-tone={s.tone} className="hz-card">
            <HoloIcon name={s.icon} />
            <p>
              <b>{s.what}</b>
              <small>{s.count}</small>
            </p>
          </li>
        ))}
      </ol>
      <div className="hz-gauge-ends">
        <p>
          <b>At the start</b> Quick to count, and easy to raise without helping anyone
        </p>
        <p>
          <b>At the end</b> What you care about, but many things besides AI change it
        </p>
      </div>
    </HoloFigure>
  );
}
