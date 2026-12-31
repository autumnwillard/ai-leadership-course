import { HoloFigure } from "./holo";
import "./statuspage.css";

const PARTS = [
  { hours: 300, name: "Getting ready", text: "What it should do, and instructions for the agents", tone: "azure" },
  { hours: 162, name: "The first version", text: "Built by the agents", tone: "cyan" },
  { hours: 587, name: "Making it safe to rely on", text: "Sign-in, moving 26,000 subscribers, testing, fixing bugs", tone: "amber" },
];

/** J3.3: where the hours went when Fivetran built its own status page. */
export function StatusPageHours() {
  return (
    <HoloFigure title="The first version took about one hour in six" caption="Fivetran's own estimates, in hours of work. They leave out management, testing and design time that wasn't tracked.">
      <ol className="hz-sp">
        {PARTS.map((p) => (
          <li key={p.name} data-tone={p.tone}>
            <span className="hz-sp-bar" aria-hidden="true"><i style={{ width: `${(p.hours / 587) * 100}%` }} /></span>
            <p><b>{p.name}, {p.hours} hours.</b> {p.text}</p>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
