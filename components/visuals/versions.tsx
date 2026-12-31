import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./versions.css";

const PARTS: { icon: HoloIconName; name: string; text: string; tone: Tone }[] = [
  { icon: "person", name: "Who", text: "Esme, at the front desk,", tone: "azure" },
  { icon: "clock", name: "When", text: "on a day with 22 people booked,", tone: "azure" },
  { icon: "eye", name: "What happens", text: "doesn't notice the red dot on a booking that failed,", tone: "cyan" },
  { icon: "warning", name: "What it leads to", text: "so Carl goes home, and the patient has nobody to see.", tone: "amber" },
];

/** P3.4: one sentence of feedback, in its four parts. */
export function FeedbackParts() {
  return (
    <HoloFigure title="Useful feedback has four parts, and together they make a sentence">
      <p className="hz-versions-vague">Instead of &ldquo;I don&apos;t like the Timeline&rdquo;, write:</p>
      <ol className="hz-versions-parts">
        {PARTS.map((p) => (
          <li key={p.name} data-tone={p.tone}>
            <HoloIcon name={p.icon} />
            <b>{p.name}</b>
            <p>{p.text}</p>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
