"use client";

import { useState } from "react";
import { HoloIcon } from "@/components/visuals/icons";
import { briefOf, callOf, MOVES, NONE, THEOS, type Call, type Line, type Shared } from "./habit-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./habit.css";

const CALLS: Record<Call, { title: string; text: string }> = {
  extra: { title: "With this brief, Jordan offers them more seats", text: "The clinic uses 14 of the 20 it has, and its bookings keep going missing. The call is over in four minutes." },
  angry: { title: "With this brief, Jordan isn't expecting an angry clinic", text: "They'd written “we'll look elsewhere” yesterday, and Jordan opened with small talk." },
  half: { title: "Jordan knows they're unhappy, but not all of the facts", text: "At least one line in the brief is still wrong, or too short for Jordan to make sense of." },
  ready: { title: "Jordan is ready for the call", text: "Jordan starts with Outlook, and says when it'll be fixed. You shared three things, and Theo keeps the other two." },
  heavy: { title: "Jordan is ready, and one line does nothing", text: "The brief is right. But one of the things you shared has never changed it. Which one could you leave out?" },
};

function Brief({ title, who, lines, compare }: { title: string; who: string; lines: Line[]; compare?: boolean }) {
  return (
    <div className="habit-brief" data-own={compare || undefined}>
      <h4>{title}</h4>
      <p>{who}</p>
      <dl>
        {lines.map((l) => (
          <div key={l.id} data-same={compare ? l.same : undefined}>
            <dt>{l.label}{compare && <small>{l.same ? "As good as Theo's" : "Not the same"}</small>}</dt>
            <dd key={l.text}>{l.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function HabitToy() {
  const [shared, setShared] = useState<Shared>(NONE);
  const call = callOf(shared);
  const good = call === "ready" || call === "heavy";
  return (
    <Toy
      title="Get Jordan the same brief"
      goal={<>Theo and Jordan each asked for a brief on Alder Dental, with the same files. Below is everything you saw Theo do. <b>Make Jordan&apos;s brief as good as Theo&apos;s, and share only what it takes.</b></>}
      note="Alder Dental and its numbers are made up."
    >
      <div className="habit-pair">
        <Brief title="Theo's brief" who="What Theo knows before the call" lines={THEOS} />
        <Brief title="Jordan's brief" who="Same files, asked for in the same minute" lines={briefOf(shared)} compare />
      </div>
      <fieldset className="habit-moves">
        <legend>What you saw Theo do</legend>
        {MOVES.map((m) => (
          <label key={m.id}>
            <span>{m.saw}</span>
            <span className="habit-share"><input type="checkbox" checked={shared[m.id]} onChange={(e) => setShared({ ...shared, [m.id]: e.target.checked })} /> {m.share}</span>
          </label>
        ))}
      </fieldset>
      <div role="status" className="habit-call" data-good={good}>
        <HoloIcon name={good ? "check" : "warning"} />
        <p><b>{CALLS[call].title}.</b> {CALLS[call].text}</p>
      </div>
    </Toy>
  );
}
