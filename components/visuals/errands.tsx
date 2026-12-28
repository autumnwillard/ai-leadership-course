import { HoloFigure } from "./holo";
import { HoloGlyph } from "./icons";
import "./errands.css";

/** U3.6: agents you start report to you. Subagents report to the agent that started them. */
export function WhoReports() {
  return (
    <HoloFigure title="A subagent reports to your agent, not to you" caption="With two agents, you put their work together. With subagents, your agent does that, and you see the result.">
      <div className="hz-errands">
        <div>
          <h4>Two agents you started</h4>
          <svg viewBox="0 0 300 250" role="img" aria-label="You are at the top. Agent 1 and agent 2 each have a line straight to you.">
            <g className="hz-g" data-tone="teal"><path className="hz-l" d="M134 72L82 142M166 72L218 142" /></g>
            <path className="hz-run amb" data-tone="teal" d="M82 142L134 72M218 142L166 72" />
            <g data-tone="cyan"><HoloGlyph name="person" x={150} y={34} size={52} /></g>
            <text className="hz-t is-k" x="182" y="39">You</text>
            <g data-tone="violet"><HoloGlyph name="agent" x={74} y={172} size={52} /><HoloGlyph name="agent" x={226} y={172} size={52} /></g>
            <text className="hz-t" x="74" y="218" textAnchor="middle">Agent 1</text>
            <text className="hz-t" x="226" y="218" textAnchor="middle">Agent 2</text>
          </svg>
        </div>
        <div>
          <h4>Subagents your agent started</h4>
          <svg viewBox="0 0 300 250" role="img" aria-label="You are at the top, with one line to your agent. Three subagents below each have a line to your agent, and none to you.">
            <g className="hz-g" data-tone="teal"><path className="hz-l" d="M150 62V92M151 62V92" /><path className="hz-l" d="M130 144L70 186M150 146V186M170 144L230 186" /></g>
            <path className="hz-run amb" data-tone="teal" d="M70 186L130 144M150 186V146M230 186L170 144" />
            <g data-tone="cyan"><HoloGlyph name="person" x={150} y={34} size={52} /></g>
            <text className="hz-t is-k" x="182" y="39">You</text>
            <g data-tone="violet"><HoloGlyph name="agent" x={150} y={119} size={52} /></g>
            <text className="hz-t" x="182" y="124">Your agent</text>
            <g data-tone="violet"><HoloGlyph name="agent" x={58} y={205} size={36} /><HoloGlyph name="agent" x={150} y={205} size={36} /><HoloGlyph name="agent" x={242} y={205} size={36} /></g>
            <text className="hz-t" x="150" y="242" textAnchor="middle">Subagents</text>
          </svg>
        </div>
      </div>
    </HoloFigure>
  );
}
