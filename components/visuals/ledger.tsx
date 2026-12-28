import { HoloFigure } from "./holo";
import { HoloGlyph, HoloIcon } from "./icons";
import "./ledger.css";

/** U3.11: 24 issues in the tracker, a page of 20 reaches the agent, and its report only covers those. */
export function OnePage() {
  return (
    <HoloFigure title="The agent can only report on the issues it was shown" caption="Everything in the report is true of the first 20. It says nothing about the other four, because the agent doesn't know about them.">
      <svg viewBox="0 0 340 318" className="hz-ledger-page" role="img" aria-label="The tracker finds 24 issues. The first page, with 20 of them, goes to the agent, which reports that it moved all 20. The last four are on page 2, and nobody opened it.">
        <g data-tone="cyan">
          <text className="hz-t is-k" x="14" y="22">Page 1</text>
          <rect className="hz-b hz-g" x="14" y="32" width="214" height="120" rx="3" />
          {Array.from({ length: 20 }, (_, i) => (
            <rect key={i} x={27 + (i % 5) * 39} y={43 + Math.floor(i / 5) * 26} width="30" height="18" rx="2" fill="var(--t)" opacity="0.8" />
          ))}
          <path className="hz-run amb hz-g" d="M120 156L122 204" />
        </g>
        <g data-tone="amber">
          <text className="hz-t is-k" x="248" y="22">Page 2</text>
          <rect className="hz-b" x="248" y="32" width="78" height="120" rx="3" strokeDasharray="4 5" />
          {Array.from({ length: 4 }, (_, i) => (
            <rect key={i} x={272} y={43 + i * 26} width="30" height="18" rx="2" fill="none" stroke="var(--t)" strokeWidth="1.5" />
          ))}
          <text className="hz-t" x="287" y="174" textAnchor="middle">Not opened</text>
        </g>
        <g data-tone="violet">
          <HoloGlyph name="agent" x={122} y={236} size={60} />
          <text className="hz-t" x="122" y="294" textAnchor="middle">“I moved all 20 issues.”</text>
        </g>
      </svg>
    </HoloFigure>
  );
}

const LINES: { says: string; lets: string }[] = [
  { says: "Search: open issues with “reminder”. The tracker says 27, on 2 pages. I read 27.", lets: "Did it see everything? The two numbers should match." },
  { says: "Moved 24. LARK-324: Scheduling to Reminders. LARK-319: Mobile to Reminders…", lets: "Did each change happen? Look up the IDs in the tracker." },
  { says: "Skipped 3. LARK-357 is about an invoice…", lets: "Did it leave out anything you wanted? Read the reasons." },
];

/** U3.11: what each line of a good report lets you check. */
export function CheckableReport() {
  return (
    <HoloFigure title="Each line of this report gives you something to check" caption="24 moved and 3 skipped makes 27, so nothing has gone missing on the way.">
      <ol className="hz-ledger-report">
        {LINES.map((l) => (
          <li key={l.says}>
            <p data-tone="violet">{l.says}</p>
            <p data-tone="teal">
              <HoloIcon name="search" />
              <span>{l.lets}</span>
            </p>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
