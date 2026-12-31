"use client";

import { useState } from "react";
import { HoloFigure } from "@/components/visuals/holo";
import { CAN_READ_FOR_TEN, readsForTen } from "./flood-model";
import "@/components/visuals/visuals.css";
import "./flood.css";

/** CAP.2: how much reading it takes to finish ten changes, when more or fewer of them come back. */
export function ReadsForTen() {
  const [back, setBack] = useState(6);
  const reads = readsForTen(back);
  const over = reads - CAN_READ_FOR_TEN;
  return (
    <HoloFigure title="The more changes come back, the more often each one is read" caption="Filled squares are readings that end with a finished change. Striped ones end with the change being sent back. The dashed line is as much as the readers on Seats and Money can do.">
      <div className="flood-ten">
        <label>
          <span>Out of ten changes that are read, <b>{back}</b> {back === 1 ? "is" : "are"} sent back</span>
          <input type="range" min={0} max={8} value={back} onChange={(e) => setBack(+e.target.value)} />
        </label>
        <div className="flood-ten-row" aria-hidden="true">
          {Array.from({ length: Math.min(reads, CAN_READ_FOR_TEN) }, (_, i) => <i key={i} data-done={i < 10 || undefined} />)}
          <hr />
          {Array.from({ length: Math.max(0, over) }, (_, i) => <i key={i} />)}
        </div>
        <p role="status">
          To finish ten changes, somebody has to read <b>{reads} times</b>.{" "}
          {over > 0 ? `The readers have time for ${CAN_READ_FOR_TEN}, so the line gets longer every month.` : `The readers have time for ${CAN_READ_FOR_TEN}, so nothing piles up.`}
        </p>
      </div>
    </HoloFigure>
  );
}
