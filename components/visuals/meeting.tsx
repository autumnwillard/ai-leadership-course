import { HoloFigure, type Tone } from "./holo";
import { HoloIcon } from "./icons";
import "./meeting.css";

type Slot = { ask: string; got?: string };
const CLAIMS: { says: string; tone: Tone; slots: Slot[] }[] = [
  { says: "“It's 99% reliable.”", tone: "amber", slots: [{ ask: "What was counted?" }, { ask: "On what?" }, { ask: "When?" }] },
  {
    says: "“In October it matched our own count on 288 of 300 photos.”",
    tone: "teal",
    slots: [{ ask: "What was counted?", got: "Photos where it matched a person's count" }, { ask: "On what?", got: "300 photos of the lake" }, { ask: "When?", got: "In October" }],
  },
];

/** J1.3: a vague claim and a checked one, with the same three gaps to fill. */
export function ThreeGaps() {
  return (
    <HoloFigure title="A checked claim answers three questions before you ask them" caption="288 out of 300 is only 96%, so “99%” sounds better. But that volunteer didn't say what the 99% counts.">
      <div className="hz-meet-claims">
        {CLAIMS.map((c) => (
          <div key={c.says} data-tone={c.tone}>
            <p>{c.says}</p>
            <dl>
              {c.slots.map((s) => (
                <div key={s.ask} className={s.got ? "is-full" : ""}>
                  <dt>{s.ask}</dt>
                  <dd>{s.got ?? "Doesn't say"}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </HoloFigure>
  );
}

const SORTED: { claim: string; good: string; bad: string; same: string; ask: boolean }[] = [
  { claim: "“The clinic will catch it.”", good: "They approve each change first.", bad: "They find out from the patient.", same: "Different decision, so ask", ask: true },
  { claim: "“It's a lot faster now.”", good: "It takes four seconds.", bad: "It takes a minute.", same: "Same decision, so skip it", ask: false },
];

/** J1.3: imagine the best and the worst answer. If you'd decide the same either way, keep your question. */
export function BestAndWorst() {
  return (
    <HoloFigure title="Imagine the best answer and the worst one before you ask">
      <div className="hz-meet-forks">
        {SORTED.map((s) => (
          <div key={s.claim}>
            <p className="is-claim">{s.claim}</p>
            <div className="is-pair">
              <p data-tone="teal"><b>Best answer</b> {s.good}</p>
              <p data-tone="amber"><b>Worst answer</b> {s.bad}</p>
            </div>
            <p className={`is-so ${s.ask ? "is-ask" : ""}`} data-tone={s.ask ? "cyan" : "azure"}>
              <HoloIcon name={s.ask ? "speech" : "cross"} /> <b>{s.same}</b>
            </p>
          </div>
        ))}
      </div>
    </HoloFigure>
  );
}
