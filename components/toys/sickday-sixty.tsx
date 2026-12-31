"use client";

import { useState } from "react";
import { Segments, Toy } from "./toy";
import "./sickday.css";

type Ask = "short" | "count" | "rest";
/** Which of the 60 messages each theme covers. Message 47 is the interpreter. */
const group = (i: number) => (i === 47 ? "1" : i <= 31 ? "A" : i <= 53 ? "B" : "C");
const SHOWS: Record<Ask, string> = { short: "", count: "ABC", rest: "ABC1" };
const REPLY: Record<Ask, string> = {
  short: "“Customers want faster rebooking and clearer texts.”",
  count: "“A: moving patients takes too long, 31 messages. B: the texts are unclear, 21. C: it happens at a bad time, 7.”",
  rest: "“A: 31 messages. B: 21. C: 7. One fits none of these. Message 47: ‘We moved the patient, but nobody told the interpreter.’”",
};
const SAYS: Record<Ask, string> = {
  short: "You can't tell how many messages are behind this, or what isn't in it.",
  count: "Now you can count: 31, 21 and 7 make 59, and you gave it 60. It didn't mention that one was missing.",
  rest: "The one that didn't fit is the one that needed its own rule.",
};

export function SixtyMessages() {
  const [ask, setAsk] = useState<Ask>("short");
  return (
    <Toy title="Ask about the same 60 messages in three ways" goal={<>Each square is a message. Change what you ask the AI for, and <b>find the one that the summary left out.</b></>} note="The messages and the AI's answers are invented.">
      <div className="sixty">
        <Segments label="You ask for" value={ask} onChange={setAsk} options={[{ value: "short", label: "A summary" }, { value: "count", label: "Themes, with counts" }, { value: "rest", label: "Themes, counts, and anything that doesn't fit" }]} />
        <div className="sixty-dots" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => { const g = group(i + 1), on = SHOWS[ask].includes(g); return <i key={i} data-on={on ? g : undefined}>{on ? (g === "1" ? "!" : g) : ""}</i>; })}
        </div>
        <div role="status"><p>{REPLY[ask]}</p><p className="sickday-dim">{SAYS[ask]}</p></div>
      </div>
    </Toy>
  );
}
