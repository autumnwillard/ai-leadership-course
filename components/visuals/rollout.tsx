import { HoloFigure } from "./holo";
import "./rollout.css";

/** L1.1: work gets slower before it gets faster, and why. The shape is DORA's, with no numbers on it. */
export function TheDip() {
  return (
    <HoloFigure title="Expect to get slower before you get faster" caption="The shape comes from DORA's report. It has no numbers on it because nobody can say how deep the dip will be for you, or how long it lasts.">
      <div className="hz-dip">
        <svg viewBox="0 0 340 190" role="img" aria-label="A line for how much a team gets done. It starts level, drops soon after the team starts using AI, then climbs back and ends higher than where it began.">
          <line className="hz-q" x1="10" y1="80" x2="330" y2="80" strokeDasharray="4 6" />
          <g className="hz-g" data-tone="cyan"><path className="hz-l" d="M10 80H70C105 80 105 145 150 145C205 145 215 40 330 22" /></g>
          <g data-tone="amber"><path className="hz-l" d="M70 72v16" /></g>
          <text className="hz-t" x="70" y="60" textAnchor="middle">You start</text>
          <text className="hz-t" x="150" y="172" textAnchor="middle">Slower than before</text>
          <text className="hz-t" x="262" y="100" textAnchor="middle">How it was</text>
        </svg>
        <ul>
          <li><b>People are learning.</b> A job they could do without thinking now takes thought.</li>
          <li><b>Somebody has to check.</b> AI&apos;s work has to be read before it&apos;s used.</li>
          <li><b>The next steps haven&apos;t changed.</b> More arrives for the same person to approve.</li>
        </ul>
      </div>
    </HoloFigure>
  );
}
