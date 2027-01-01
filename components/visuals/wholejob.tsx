import { HoloFigure } from "./holo";
import "./wholejob.css";

const JOBS = [
  { name: "A one-hour job", by: 60, check: 30, each: "30 minutes to check", tone: "amber", say: "Two tries, and checking has taken as long as doing it yourself." },
  { name: "A ten-hour job", by: 600, check: 60, each: "1 hour to check", tone: "teal", say: "Three tries, and you've still saved about seven hours." },
] as const;

/** U4.3: Wharton's two examples, each drawn against its own job, with the checking for every try. */
export function CheckingPays() {
  return (
    <HoloFigure
      title="What matters is how long the checking takes next to the job"
      caption="Each top bar is the time the job would take you. The blocks under it are the time you'd spend checking, once for each try."
    >
      <ul className="hz-wj">
        {JOBS.map((j) => {
          const tries = j.by === 60 ? 2 : 3;
          return (
            <li key={j.name} data-tone={j.tone}>
              <p>
                <b>{j.name}</b>, {j.each}
              </p>
              <div className="hz-wj-bar" aria-hidden="true">
                by hand
              </div>
              <div className="hz-wj-tries" aria-hidden="true">
                {Array.from({ length: tries }, (_, i) => (
                  <i key={i} style={{ width: `${(j.check / j.by) * 100}%` }}>
                    {i + 1}
                  </i>
                ))}
              </div>
              <p>{j.say}</p>
            </li>
          );
        })}
      </ul>
    </HoloFigure>
  );
}
