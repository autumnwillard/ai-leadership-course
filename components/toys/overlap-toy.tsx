"use client";

import { useState } from "react";
import { week, type Merged } from "./overlap-model";
import { Toy } from "./toy";
import "./parcels.css";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const SAYS = {
  none: "Ana's code works until Tuesday, and Ben's parcel goes in on Friday. The locker stands empty in between.",
  longer: "Ana has until Thursday now. Ben's parcel still goes in on Friday, so nobody else's parcel is in there. The reviewer was right.",
  sooner: "The locker is in use again from Wednesday. Ana's code stopped on Tuesday, so it's safe. The reviewer was right.",
  both: "On Wednesday and Thursday, Ana's code opens the locker with Ben's parcel in it. Both reviewers were right about the change they read, and nobody read the two together.",
};

export function OverlapToy() {
  const [m, setM] = useState<Merged>({ longer: false, sooner: false });
  const { codeUntil, nextFrom, clash } = week(m);
  const say = clash ? SAYS.both : m.longer ? SAYS.longer : m.sooner ? SAYS.sooner : SAYS.none;
  return (
    <Toy
      title="Let two good changes out"
      goal={<>Ana&apos;s parcel goes into locker 12 on Monday, and the next parcel in there will be Ben&apos;s. If Ana hasn&apos;t come by then, Ana&apos;s goes to the front desk. Two agents each made a change on the same day, and each was read and approved. <b>Let out one, then the other, then both, and see who can open the locker.</b></>}
      note="A made-up case."
    >
      <div className="overlap-changes">
        <label>
          <input type="checkbox" checked={m.longer} onChange={(e) => setM({ ...m, longer: e.target.checked })} />
          <b>Codes work for four days</b>
          <small>They worked for two. Reviewer: “Safe. The locker isn&apos;t used again until Friday.”</small>
        </label>
        <label>
          <input type="checkbox" checked={m.sooner} onChange={(e) => setM({ ...m, sooner: e.target.checked })} />
          <b>Lockers are used again after two days</b>
          <small>It took four. Reviewer: “Safe. The old code stops on Tuesday.”</small>
        </label>
      </div>
      <div className="overlap-week" role="img" aria-label={`Ana's code opens locker 12 from Monday to ${FULL[codeUntil - 1]}. Ben's parcel is in it from ${FULL[nextFrom - 1]}.`}>
        {DAYS.map((d) => <span key={d}>{d}</span>)}
        <div key={`a${codeUntil}`} className="overlap-bar" style={{ gridColumn: `1 / ${codeUntil + 1}`, gridRow: 2, transformOrigin: "left" }}>Ana&apos;s code opens it</div>
        <div key={`b${nextFrom}`} className="overlap-bar is-next" style={{ gridColumn: `${nextFrom} / 6`, gridRow: 3, transformOrigin: "right" }}>Ben&apos;s parcel</div>
        {clash > 0 && <div className="overlap-bar is-clash" style={{ gridColumn: `${nextFrom} / ${codeUntil + 1}`, gridRow: 4 }}>Ana can open it</div>}
      </div>
      <p role="status" className="toy-say">{say}</p>
    </Toy>
  );
}
