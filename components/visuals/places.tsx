import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, type HoloIconName } from "./icons";
import "./places.css";

/** The AI on the left and your folder on the right. In a chat there's a gap, and you're in it. */
function Scene({ icon, you }: { icon: HoloIconName; you?: boolean }) {
  return (
    <svg viewBox="0 0 200 104" aria-hidden="true">
      <g data-tone="violet"><HoloGlyph name={icon} x={34} y={56} size={56} /></g>
      <g data-tone="azure"><HoloGlyph name="folder" x={168} y={56} size={54} /></g>
      {you ? (
        <g data-tone="amber">
          <path className="hz-l" strokeDasharray="4 5" d="M140 38Q101 4 66 36M64 76Q101 110 138 78" />
          <path className="hz-l" d="M76 34L65 37L67 26M128 79L139 77L137 88" />
          <HoloGlyph name="person" x={101} y={56} size={36} />
        </g>
      ) : (
        <g data-tone="cyan" className="hz-g">
          <path className="hz-run amb" d="M136 46H70M70 66H136" />
          <path className="hz-l" d="M77 40L69 46L77 52M129 60L137 66L129 72" />
        </g>
      )}
    </svg>
  );
}

const PLACES: { name: string; icon: HoloIconName; you?: boolean; tone: Tone; use: string; sees: string; carries: string }[] = [
  { name: "A chat on the web or a phone", icon: "speech", you: true, tone: "amber", use: "Type messages", sees: "What you give it", carries: "You do, both ways" },
  { name: "A desktop app with an agent in it", icon: "window", tone: "cyan", use: "Type messages and click", sees: "The folder you choose", carries: "The agent" },
  { name: "A terminal with an agent in it", icon: "terminal", tone: "cyan", use: "Type a command, then messages", sees: "The folder you start it in", carries: "The agent" },
];

/** U1.1: the same AI in three places, and who takes the work to and from your files. */
export function ThreePlaces() {
  return (
    <HoloFigure title="In a chat, you carry the work. An agent can reach the folder itself." caption="Some desktop apps have no agent in them. That's the first picture, in a window of its own.">
      <ul className="hz-places">
        {PLACES.map((p) => (
          <li key={p.name} className="hz-card" data-tone={p.tone}>
            <Scene icon={p.icon} you={p.you} />
            <div>
              <b>{p.name}</b>
              <dl>
                <div><dt>What you do</dt><dd>{p.use}</dd></div>
                <div><dt>What it starts with</dt><dd>{p.sees}</dd></div>
                <div><dt>Who carries the work</dt><dd>{p.carries}</dd></div>
              </dl>
            </div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
