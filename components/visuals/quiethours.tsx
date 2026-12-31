import { HoloFigure, type Tone } from "./holo";
import "./quiethours.css";

/** From noon on Tuesday to 10 am on Wednesday. */
const HOURS = 22;
const at = (hour: number) => `${((hour - 12) / HOURS) * 100}%`;
const ROWS: { name: string; when: string; hour: number; text: string; tone: Tone }[] = [
  { name: "Before", when: "3 am", hour: 27, text: "The text wakes Drew up.", tone: "red" },
  { name: "Just fix it", when: "8 pm", hour: 20, text: "Drew phones, and nobody answers. The clinic finds out an hour before.", tone: "amber" },
  { name: "With the steps", when: "5 pm", hour: 17, text: "Drew phones, and the desk has an hour to offer the slot to somebody else.", tone: "teal" },
];

/** E2.1: when Drew's reminder goes out in each version, against the hours when somebody can answer the phone. */
export function QuietHours() {
  return (
    <HoloFigure title="Both fixes stopped the night texts, but only one left time to phone the clinic" caption="Drew's appointment is at 9 on Wednesday morning. The clinic and the times are made up, and 8 pm is what the agent chose both times when we ran the lab.">
      <ul className="hz-quiet">
        {ROWS.map((r) => (
          <li key={r.name} data-tone={r.tone}>
            <p><b>{r.name}: {r.when}.</b> {r.text}</p>
            <div className="hz-quiet-bar" aria-hidden="true">
              <i style={{ left: 0, width: at(18) }} />
              <i style={{ left: at(32), right: 0 }} />
              <b style={{ left: at(r.hour) }} />
              <em style={{ left: at(33) }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="hz-quiet-axis" aria-hidden="true">
        <span style={{ left: 0 }}>Tue noon</span>
        <span style={{ left: at(18) }}>6 pm</span>
        <span style={{ left: at(24) }}>midnight</span>
        <span className="is-end">Wed 9 am</span>
      </div>
      <p className="hz-quiet-key"><i aria-hidden="true" /> Somebody is at the front desk, 8 am to 6 pm</p>
    </HoloFigure>
  );
}
