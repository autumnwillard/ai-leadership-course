import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import "./handover.css";

/** U3.7: of everything in the conversation, only the message reaches the subagent, and only its report comes back. */
export function OnlyTheMessage() {
  return (
    <HoloFigure title="The message is all the subagent gets from your conversation" caption="Most subagents also read your CLAUDE.md file, the instructions your agent reads at the start of every session.">
      <div className="hz-handover">
        <div className="hz-card" data-tone="cyan">
          <HoloIcon name="speech" />
          <b>You and your agent know</b>
          <ul>
            <li>what the list is for</li>
            <li>who belongs on it, and who doesn&apos;t</li>
            <li>what you changed your mind about</li>
            <li>what your agent has already read</li>
          </ul>
        </div>
        <div className="hz-handover-gap">
          <p data-tone="cyan"><HoloIcon name="note" /><b>The message</b></p>
          <p data-tone="teal" className="is-back"><HoloIcon name="book" /><b>The report</b></p>
        </div>
        <div className="hz-card" data-tone="violet">
          <HoloIcon name="agent" />
          <b>The subagent knows</b>
          <ul>
            <li>what the message says</li>
            <li>what&apos;s in the files it opens</li>
          </ul>
          <p>If something&apos;s missing, it can&apos;t ask you. It has to guess, or say that it doesn&apos;t know.</p>
        </div>
      </div>
    </HoloFigure>
  );
}
