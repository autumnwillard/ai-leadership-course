import { HoloFigure } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./whocansee.css";

const CHECKS: { name: string; icon: HoloIconName }[] = [
  { name: "Layout check", icon: "code" },
  { name: "The three agents", icon: "agent" },
  { name: "Fresh checker", icon: "search" },
  { name: "You, with the preview", icon: "person" },
];
/** Whether each check has both sides of the comparison in front of it. */
const ROWS: { what: string; can: [boolean, boolean, boolean, boolean] }[] = [
  { what: "A price that isn't what the owner wrote", can: [false, true, true, false] },
  { what: "Two sections that contradict each other", can: [false, false, true, true] },
  { what: "What you were told on the phone", can: [false, false, false, true] },
  { what: "The end of a line that's cut off", can: [false, false, false, true] },
  { what: "The inside cover, which no agent was given", can: [false, false, false, true] },
];

/** CAP.1: each check can only find a mistake if it has both sides of it. */
export function WhoCanSee() {
  return (
    <HoloFigure title="Each check misses what it was never shown" caption="If each agent keeps to its own section and the brief leaves out the phone call. In our runs, the agent that led the other three read all the replies, so it compared the sections too.">
      <table className="hz-wcs">
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Mistake</span></th>
            {CHECKS.map((c) => <th key={c.name} scope="col"><HoloIcon name={c.icon} /><span>{c.name}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.what}>
              <th scope="row">{r.what}</th>
              {r.can.map((yes, i) => (
                <td key={CHECKS[i].name} data-can={yes}>
                  <b aria-hidden="true">{CHECKS[i].name}</b>
                  <span>{yes ? "✓" : "–"}<span className="sr-only">{yes ? "Can see it" : "Can't see it"}</span></span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </HoloFigure>
  );
}
