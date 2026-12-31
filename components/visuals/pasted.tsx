"use client";

import { useState } from "react";
import { HoloFigure } from "./holo";
import "./pasted.css";

/** The same accepted suggestions, out of a whole that does or doesn't count pasted text (J4.3). The amounts are invented. */
const EACH = 50;

export function Pasted() {
  const [pasted, setPasted] = useState(0);
  const share = Math.round((EACH / (EACH * 2 + pasted)) * 100);
  return (
    <HoloFigure title="The AI's share depends on what you count as the whole" caption="The amounts are invented. Google's post doesn't say how much was pasted.">
      <label className="pasted-l" htmlFor="pasted">For every 100 characters that were typed or suggested, how many more were pasted in?</label>
      <input id="pasted" className="pasted-r" type="range" min={0} max={150} step={10} value={pasted} onChange={(e) => setPasted(+e.target.value)} />
      <div className="pasted-bar" aria-hidden="true">
        <span data-tone="teal" style={{ flexGrow: EACH }}><b>AI</b></span>
        <span data-tone="azure" style={{ flexGrow: EACH }}><b>Typed</b></span>
        <span data-tone="amber" style={{ flexGrow: pasted }}>{pasted >= 40 && <b>Pasted</b>}</span>
      </div>
      <p role="status" className="pasted-say">With <b>{pasted}</b> pasted, AI wrote <b className="is-big">{share}%</b> of it.</p>
    </HoloFigure>
  );
}
