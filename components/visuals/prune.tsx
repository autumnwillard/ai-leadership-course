import { Fragment } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./prune.css";

const JOBS = ["Email", "School", "Program"];
const PLACES: { name: string; path: string; icon: HoloIconName; tone: Tone; read: [boolean, boolean, boolean] }[] = [
  { name: "The file itself", path: "CLAUDE.md", icon: "note", tone: "amber", read: [true, true, true] },
  { name: "A file it links to with @", path: "@folders.md", icon: "note", tone: "amber", read: [true, true, true] },
  { name: "A file in a subfolder", path: "plans/CLAUDE.md", icon: "folder", tone: "cyan", read: [false, true, false] },
  { name: "A skill", path: "make-a-program", icon: "book", tone: "teal", read: [false, false, true] },
];

/** U3.12: which places are read for every job, and which only when they're needed. */
export function WhenItsRead() {
  return (
    <HoloFigure title="Only the last two keep the agent's reading short" caption="The theater's three jobs again. The agent opens the seating plan, in the plans folder, only to answer the school. That's when it reads the file in that folder too.">
      <table className="hz-prune">
        <thead>
          <tr>
            <th scope="col">Where a line is</th>
            {JOBS.map((j) => (
              <th key={j} scope="col">{j}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PLACES.map((p) => (
            <tr key={p.path} data-tone={p.tone}>
              <th scope="row">
                <div>
                  <HoloIcon name={p.icon} />
                  <span>
                    {p.name}
                    <code>{p.path.split("/").map((x, i) => (i ? <Fragment key={x}>/<wbr />{x}</Fragment> : x))}</code>
                  </span>
                </div>
              </th>
              {p.read.map((r, i) => (
                <td key={JOBS[i]} data-read={r || undefined}>
                  <span>{r ? "read" : "not read"}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </HoloFigure>
  );
}
