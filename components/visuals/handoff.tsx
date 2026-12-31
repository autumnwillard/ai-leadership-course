import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import "./handoff.css";

/** J5.1: two agents with a form between them, so that text from outside never reaches the one with the private data. */
export function FormBetween() {
  return (
    <HoloFigure
      title="Only a number and a date reach the agent that has the codes"
      caption="Ordinary software has to check the form: is this a real booking number, and a real date? If Agent 1 can add a sentence of its own, a hidden instruction can travel in it."
    >
      <ol className="hz-handoff">
        <li className="hz-card" data-tone="amber">
          <HoloIcon name="speech" />
          <p><b>A guest&apos;s email</b><span>Anybody could have written it</span></p>
        </li>
        <li className="hz-card" data-tone="violet">
          <HoloIcon name="agent" />
          <p><b>Agent 1</b><span>Reads the email. Can&apos;t open the guest book</span></p>
        </li>
        <li className="hz-card" data-tone="cyan">
          <dl>
            <div><dt>Booking</dt><dd>4471</dd></div>
            <div><dt>New date</dt><dd>May 12</dd></div>
          </dl>
        </li>
        <li className="hz-card" data-tone="violet">
          <HoloIcon name="agent" />
          <p><b>Agent 2</b><span>Changes the book and writes to the guest. Never sees the email</span></p>
        </li>
      </ol>
    </HoloFigure>
  );
}
