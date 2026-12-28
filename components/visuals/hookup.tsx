import type { ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./hookup.css";

const ROWS: { ask: string; icon: HoloIconName; tone: Tone; page: ReactNode }[] = [
  { ask: "Who made it?", icon: "tools", tone: "cyan", page: <>Made by <b>the company that runs the tracker</b></> },
  { ask: "Whose account does it use?", icon: "person", tone: "cyan", page: <>Signing in as <b>you</b></> },
  {
    ask: "What can it see and change?", icon: "lock", tone: "cyan",
    page: (
      <>
        <span data-on="">Only read</span>
        <span>Read and change</span>
        <br />
        <span data-on="">Your team</span>
        <span>Every team</span>
      </>
    ),
  },
  { ask: "How do you take it away?", icon: "door", tone: "amber", page: <>The page may not say, so find out first</> },
];

/** U3.9: a made-up sign-in page, with the four questions next to the parts that answer them. */
export function SignInPage() {
  return (
    <HoloFigure title="The sign-in page answers most of the four questions" caption="A made-up sign-in page for an issue tracker. The boxes with a tick are the ones you'd choose for the Monday update.">
      <ol className="hz-hookup">
        {ROWS.map((r, i) => (
          <li key={r.ask} data-tone={r.tone}>
            <p className="hz-hookup-ask">
              <span aria-hidden="true">{i + 1}</span> {r.ask}
            </p>
            <div className="hz-hookup-page">
              <HoloIcon name={r.icon} />
              <p>{r.page}</p>
            </div>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}
