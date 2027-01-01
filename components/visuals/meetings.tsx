"use client";

import { useState } from "react";
import { Segments } from "@/components/toys/toy";
import "@/components/toys/toys.css";
import "@/components/lesson/blocks.css";
import { HoloFigure, type Tone } from "./holo";
import "./meetings.css";

const TOLD = [
  { value: "invite", label: "What's in the invitation" },
  { value: "more", label: "That, and what you know" },
] as const;
const BACK = {
  invite: [
    { head: "Kofi will probably ask", text: "“What happens to people who land on the old page afterwards?”" },
    { head: "Find out first", text: "Message Ines: “How many bookings came through the old page in the last 30 days, and from which centers?”" },
    { head: "Ask for this decision", text: "“I'd like us to agree today that we switch off the old booking page on [date], with Ines owning the switch-off, Hanna telling customers, and Kofi preparing support.”" },
  ],
  more: [
    { head: "Kofi will probably ask", text: "“How will Support be warned and prepared this time?”" },
    { head: "Find out first", text: "Message Hanna: “Were we committed to giving Riverside notice before changes? How long, and where is it written?”" },
    { head: "Ask for this decision", text: "“Can we agree to switch off the old booking page on [date], with Kofi signing off the support plan and Hanna confirming Riverside's notice before we tell customers?”" },
  ],
};

/** U2.2: the same request with and without what isn't written down. Quoted from two of our runs. */
export function PrepFigure() {
  const [told, setTold] = useState<"invite" | "more">("invite");
  return (
    <HoloFigure title="Tell it about December, and it gets you ready for the real meeting" caption="Lines from two of our test runs on the workhorse tier, December 2026, with a few left out. The people and the company are made up.">
      <div className="hz-prep-pick">
        <Segments label="What you tell the AI" options={TOLD} value={told} onChange={setTold} />
      </div>
      <div className="hz-prep" aria-live="polite">
        <div className="hz-card" data-tone="azure">
          <b>You tell it</b>
          <p>Ines, Kofi and Hanna will be there. I want to leave with a date for switching off our old booking page.</p>
          {told === "more" && <p className="hz-prep-new"><strong>And:</strong> In December, Ines&apos;s team changed how customers sign in and didn&apos;t tell Support. Kofi&apos;s team got 400 calls in two days, and the two of them argued. Hanna once said that Riverside might have been promised some notice.</p>}
        </div>
        <ul className="hz-card" data-tone="cyan">
          {BACK[told].map((b) => <li key={b.head}><b>{b.head}</b><p>{b.text}</p></li>)}
        </ul>
      </div>
    </HoloFigure>
  );
}

const HEARD: { said: string; who: string; goes: string; why: string; tone: Tone }[] = [
  { said: "“Tuesday works.” “Yes, Tuesday.” “Good for me, too.”", who: "Everybody, about the day to pack", goes: "Decided", why: "Everybody said yes, and nobody took it back.", tone: "teal" },
  { said: "“The third floor is fine, if there's room for the lab.”", who: "Ravi, about which floor to take", goes: "Still open", why: "There's an “if” in it, and nobody has checked the room.", tone: "amber" },
  { said: "“I'll order the boxes by Friday.”", who: "Elif, about their own job", goes: "Elif, by Friday", why: "Elif offered, and gave a day.", tone: "teal" },
  { said: "“Nadia could call the movers.”", who: "Ravi, about Nadia", goes: "Nobody yet", why: "Nadia hasn't said yes. Ask Nadia first.", tone: "amber" },
];

/** U2.2: four things people said, and which list each belongs on. */
export function WhoSaidYes() {
  return (
    <HoloFigure title="Find the yes, and check who said it">
      <ul className="hz-yeses">
        {HEARD.map((h) => (
          <li key={h.said}>
            <p>{h.said}<small>{h.who}</small></p>
            <span aria-hidden="true">→</span>
            <div className="hz-card" data-tone={h.tone}><b>{h.goes}</b><p>{h.why}</p></div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
