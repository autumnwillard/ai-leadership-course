"use client";

import { useState } from "react";
import { Segments } from "@/components/toys/toy";
import { HoloFigure } from "./holo";
import "./agegap.css";

/** Invented: 100 patients on waiting lists, and how many were offered a slot. */
const GROUPS = [
  { name: "Under 65", all: 60, offered: 34 },
  { name: "65 and over", all: 40, offered: 6 },
];
const EVERYBODY = [{ name: "Everybody", all: 100, offered: 40 }];

/** One number for everybody, then the same patients split by age (J5.4). */
export function AgeGap() {
  const [by, setBy] = useState<"all" | "age">("all");
  return (
    <HoloFigure title="One number for everybody can hide a gap between groups" caption="Each square is a patient on a waiting list, and a filled one was offered an earlier appointment. The numbers are invented.">
      <Segments label="Show" options={[{ value: "all", label: "Everybody together" }, { value: "age", label: "By age" }]} value={by} onChange={setBy} />
      <div className="agegap" role="status">
        {(by === "all" ? EVERYBODY : GROUPS).map((g) => (
          <div key={g.name} data-tone={g.name === "65 and over" ? "amber" : "cyan"}>
            <p><b>{g.name}</b><span>{g.offered} of {g.all} were offered a slot, or {Math.round((g.offered / g.all) * 100)}%</span></p>
            <div aria-hidden="true">{Array.from({ length: g.all }, (_, i) => <i key={i} data-on={i < g.offered || undefined} />)}</div>
          </div>
        ))}
      </div>
    </HoloFigure>
  );
}
