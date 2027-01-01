import { Fragment, type ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./reviewlanes.css";

type Lane = { icon: HoloIconName; tone: Tone; name: string; undo: string; art: ReactNode; rows: [label: string, text: string][] };

/** The way back from a mistake: a road that turns round, a switch, and a road that stops. */
const BACK = <><path d="M10 34H84a12 12 0 0 0 0-24H14" /><path d="M23 2L13 10l10 8" /></>;
const SWITCH = <><rect x="10" y="6" width="52" height="30" rx="15" /><circle cx="25" cy="21" r="9" className="f" /></>;
const BLOCKED = <><path d="M10 34H84a12 12 0 0 0 0-24H64" /><path d="M10 10h22" strokeDasharray="2 7" /><path d="M42 2l16 16M58 2L42 18" /></>;

const LANES: Lane[] = [
  {
    icon: "eye", tone: "teal", name: "Words and simple settings", undo: "Change it back", art: BACK,
    rows: [
      ["Such as", "A help link, or the wording of a button"],
      ["If it's wrong", "People are confused for a while"],
      ["Who checks it", "An engineer reads what changed, or automatic checks and an AI reviewer do, once you've agreed on that"],
      ["Who ships it", "The PM can"],
    ],
  },
  {
    icon: "flag", tone: "cyan", name: "Small changes to a screen", undo: "Switch off its flag", art: SWITCH,
    rows: [
      ["Such as", "A new filter, or a different layout"],
      ["If it's wrong", "People get stuck until it's switched off"],
      ["Who checks it", "An engineer reviews the code. A designer looks at it in the running app, or it follows a pattern they've already agreed"],
      ["Who ships it", "The PM can"],
    ],
  },
  {
    icon: "lock", tone: "amber", name: "Anything you can't easily undo", undo: "You can't", art: BLOCKED,
    rows: [
      ["Such as", "Money, customer data, who can see what, connections to other systems, messages to customers"],
      ["If it's wrong", "Somebody has been charged, or has seen something private"],
      ["Who checks it", "Whoever owns the rule or price approves it. Then it's tested on real cases, and a few customers get it first"],
      ["Who ships it", "An engineer is responsible for it, and can use the PM's change or rebuild it"],
    ],
  },
];

/** P1.2: the three review lanes, row by row. The undo row is the one that decides. */
export function ReviewLanes() {
  return (
    <HoloFigure title="How you'd undo a mistake decides the lane">
      <div className="hz-reviewlanes">
        {LANES.map((l, i) => (
          <section key={l.name} data-tone={l.tone}>
            <h4>
              <HoloIcon name={l.icon} />
              <span>
                <b>Lane {i + 1}</b> {l.name}
              </span>
            </h4>
            <dl>
              {l.rows.map(([label, text], r) => (
                <Fragment key={label}>
                  {r === 2 && (
                    <div className="is-undo">
                      <dt>To undo it</dt>
                      <dd>
                        <svg viewBox="0 0 104 42" aria-hidden="true" className="hz-i">{l.art}</svg>
                        {l.undo}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>{label}</dt>
                    <dd>{text}</dd>
                  </div>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </HoloFigure>
  );
}
