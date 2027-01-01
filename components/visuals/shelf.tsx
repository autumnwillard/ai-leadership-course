import { HoloFigure } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./shelf.css";

const FILES: { name: string; path: string; icon: HoloIconName; reach: [boolean, boolean, boolean, boolean] }[] = [
  { name: "The company's file", path: "IT puts it on everyone's computer", icon: "lock", reach: [true, true, true, true] },
  { name: "The project's file", path: "CLAUDE.md in the project folder", icon: "people", reach: [true, false, true, false] },
  { name: "Your own file", path: "~/.claude/CLAUDE.md", icon: "person", reach: [true, true, false, false] },
  { name: "Your notes on one project", path: "CLAUDE.local.md in the project folder", icon: "folder", reach: [true, false, false, false] },
];
const WHO = ["You, on this project", "You, on other projects", "Teammates on this project", "Everyone else at the company"];

/** U3.13: which people's agents read each file, and that one session can read all four. */
export function WhoReads() {
  return (
    <HoloFigure title="Each file reaches different people, and your agent may read all four" caption="Look down the “You, on this project” boxes. When you work on a shared project, your agent reads every one of these files that exists.">
      <ul className="hz-shelf">
        {FILES.map((f) => (
          <li key={f.name}>
            <div className="hz-shelf-name">
              <HoloIcon name={f.icon} />
              <p><b>{f.name}</b> <span>{f.path}</span></p>
            </div>
            <ul>
              {WHO.map((w, i) => (
                <li key={w} data-tone={f.reach[i] ? "teal" : undefined} data-reach={f.reach[i] || undefined}>
                  <b role="img" aria-label={f.reach[i] ? "Read for:" : "Not read for:"}>{f.reach[i] ? "✓" : "–"}</b>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
