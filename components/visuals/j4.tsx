import { HoloFigure } from "./holo";
import "./j4.css";

// The toy's numbers (components/toys/bill-model.ts), for one finished piece of work.
const PIECES = [
  { when: "Without AI", ai: 0, people: 480 },
  { when: "October", ai: 91, people: 142 },
  { when: "November", ai: 108, people: 142 },
];

/** J4.1: what one finished piece of work cost, in AI and in people's time. */
export function CostOfOnePiece() {
  return (
    <HoloFigure title="The bill doubled, but each finished piece cost only $17 more" caption="Somebody's time counts as $80 an hour. Without AI, a piece took about six hours. Invented numbers.">
      <ul className="hz-j4">
        {PIECES.map((p) => (
          <li key={p.when}>
            <p><b>{p.when}</b> <span>${p.ai + p.people}</span></p>
            <div aria-hidden="true">
              <i data-tone="azure" style={{ width: `${p.people / 4.8}%` }} />
              {p.ai > 0 && <i data-tone="amber" style={{ width: `${p.ai / 4.8}%` }} />}
            </div>
            <p className="hz-j4-parts"><span data-tone="azure">${p.people} of people&apos;s time</span>{p.ai > 0 && <span data-tone="amber">${p.ai} of AI</span>}</p>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
