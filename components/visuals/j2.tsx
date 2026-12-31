import { HoloFigure } from "./holo";
import "./j2.css";

// Which of the ten tasks went wrong in each round.
const ROUNDS = [[3, 8], [8], [1, 3, 5, 8], [5, 8]];

/** J2.2: the same tool scores differently each time, so a small difference between two tools may be luck. */
export function SameToolFourTimes() {
  return (
    <HoloFigure
      title="The same tool can get 9 of your ten tasks right one day and 6 another"
      caption="Invented results. The ninth task went wrong every time, which tells you more than the totals do."
    >
      <ol className="hz-j2">
        {ROUNDS.map((bad, r) => (
          <li key={r}>
            <b>Day {r + 1}</b>
            <span>{10 - bad.length} of 10</span>
            <div aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} data-bad={bad.includes(i) || undefined}>{bad.includes(i) ? "✕" : "✓"}</i>)}
            </div>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
