import { HoloFigure } from "./holo";
import "./dials.css";

const EFFORT = ["Low", "Medium", "High", "Max"];
const TIMES = [
  { model: "Small", cost: [1, 2, 4, 8] },
  { model: "Middle", cost: [10, 20, 40, 80] },
  { model: "Strongest", cost: [25, 50, 100, 200] },
];

/** J1.1: what one job costs at every setting, compared with the cheapest. */
export function DialsMultiply() {
  return (
    <HoloFigure
      title="Turn both dials up, and the cost multiplies"
      caption="What the same job costs at each setting, compared with the small model at low effort. The numbers are invented, and they're the ones the puzzle below uses."
    >
      <table className="hz-dials-grid">
        <thead>
          <tr>
            <td />
            <th scope="colgroup" colSpan={4}>Effort</th>
          </tr>
          <tr>
            <th scope="col">Model</th>
            {EFFORT.map((e) => (
              <th key={e} scope="col">
                {e}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TIMES.map((r) => (
            <tr key={r.model}>
              <th scope="row">{r.model}</th>
              {r.cost.map((c) => (
                <td key={c} data-tone={c === 200 ? "amber" : c === 1 ? "teal" : "cyan"} style={{ "--lit": `${c / 2}%` } as React.CSSProperties}>
                  {c}×
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </HoloFigure>
  );
}

const STEPS = [
  { effort: "Low", right: 79, cost: 100 },
  { effort: "Medium", right: 86, cost: 200 },
  { effort: "High", right: 92, cost: 400 },
  { effort: "Max", right: 93, cost: 800 },
];
const x = (i: number) => 50 + i * 80;
const y = (right: number) => 150 - (right - 75) * 6;

/** J1.1: account summaries on the middle model, from low effort to max. */
export function LastStep() {
  return (
    <HoloFigure title="The last step cost the most and helped the least" caption="Account summaries on the middle model, from low effort to max. These are the puzzle's invented numbers.">
      <svg
        viewBox="0 0 340 336"
        className="hz-dials-steps"
        role="img"
        aria-label="Summaries that were good enough, out of 100: 79 at low effort, 86 at medium, 92 at high and 93 at max. 90 were needed. The monthly cost doubles each time: $100, $200, $400 and $800."
      >
        <text className="hz-t is-k" x="10" y="18">Good enough, out of 100</text>
        <g data-tone="teal">
          <path className="hz-l" d={`M10 ${y(90)}H330`} strokeDasharray="4 5" />
          <text className="hz-t is-k" x="10" y={y(90) - 7}>90 needed</text>
        </g>
        <g data-tone="cyan">
          <path className="hz-l hz-g" d={`M${STEPS.map((s, i) => `${x(i)} ${y(s.right)}`).join("L")}`} />
          {STEPS.map((s, i) => (
            <g key={s.effort}>
              <circle cx={x(i)} cy={y(s.right)} r="6" fill="var(--t)" />
              <text className="hz-t" x={x(i)} y={y(s.right) + (s.right < 90 ? 24 : -14)} textAnchor="middle">{s.right}</text>
            </g>
          ))}
        </g>
        <g data-tone="amber">
          <text className="hz-t is-k" x="10" y="196">Cost a month</text>
          {STEPS.map((s, i) => (
            <g key={s.effort}>
              <rect className="hz-b" x={x(i) - 24} y={304 - s.cost / 10} width="48" height={s.cost / 10} />
              <text className="hz-t" x={x(i)} y={304 - s.cost / 10 - 7} textAnchor="middle">${s.cost}</text>
            </g>
          ))}
        </g>
        {STEPS.map((s, i) => (
          <text key={s.effort} className="hz-t is-q" x={x(i)} y="326" textAnchor="middle">{s.effort}</text>
        ))}
      </svg>
    </HoloFigure>
  );
}
