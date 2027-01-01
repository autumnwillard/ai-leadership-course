"use client";

import { useId, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { ASKED, draftFor, EMAIL, isGood, JOBS, LINES, marked, MOST_LINES, PARTS, pieces, requestText, type Draft, type JobId, type LineId } from "./ownjob-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./ownjob.css";

const ICONS: Record<JobId, HoloIconName> = { email: "send", meeting: "people", notes: "note", week: "clock", update: "speech", compare: "copies" };

/** U0.1: choose a job, copy its request, and see what to check in the answer. */
export function JobPicker() {
  const name = useId();
  const [id, setId] = useState<JobId>("email");
  const [copied, setCopied] = useState<JobId | null>(null);
  const job = JOBS.find((j) => j.id === id)!;

  async function copy() {
    await navigator.clipboard.writeText(requestText(job));
    setCopied(id);
  }

  return (
    <Toy title="What do you have to do this week?" goal="Choose the closest one. You'll get a request to copy, and what to check when the answer comes back.">
      <fieldset className="oj-jobs">
        <legend className="sr-only">Your job</legend>
        {JOBS.map((j) => (
          <label key={j.id}>
            <input type="radio" name={name} checked={id === j.id} onChange={() => { setId(j.id); setCopied(null); }} />
            <HoloIcon name={ICONS[j.id]} />
            <span>{j.name}</span>
          </label>
        ))}
      </fieldset>

      <div className="oj-req">
        <div className="oj-head">
          <h4>Your request</h4>
          <Button size="sm" onClick={copy}>
            {copied === id ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied === id ? "Copied" : "Copy the request"}
          </Button>
        </div>
        <dl>
          {job.request.map((r) => (
            <div key={r.part}>
              <dt>{PARTS[r.part]}</dt>
              <dd>{pieces(r.text).map((p, i) => (p.blank ? <mark key={i}>{p.text}</mark> : p.text))}</dd>
            </div>
          ))}
        </dl>
        <p role="status" className="oj-copied">{copied === id && "Copied. Paste it into your chatbot, then replace everything in [brackets] before you send it."}</p>
      </div>

      <div className="oj-check">
        <h4><HoloIcon name="eye" /> When the answer comes back, check this</h4>
        <ul>{job.checks.map((c) => <li key={c.look}><b>{c.look}</b> {c.why}</li>)}</ul>
      </div>
    </Toy>
  );
}

/** U0.1: answer a draft. Only what you know, and the AI can't, makes it a reply you could send. */
export function SecondMessageToy() {
  const [picked, setPicked] = useState<LineId[]>([]);
  const [sent, setSent] = useState<LineId[]>([]);
  const draft = draftFor(sent);
  const good = isGood(sent);
  const has = (id: LineId) => sent.includes(id);
  const toggle = (id: LineId) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  return (
    <Toy
      title="Get a reply you could send to Ines"
      goal={<>Read the AI&apos;s first draft and answer it with up to two of the lines below, and keep trying <b>until Ines knows when the budget is coming and has something to tell Paul tomorrow.</b></>}
      note="Ines and the party are made up, but the drafts are real. We sent every one of these messages to an AI in December 2026 and copied what it wrote."
    >
      <div className="oj-chat">
        <div className="oj-msg is-you">
          <h4>You asked</h4>
          <p>{ASKED}</p>
          <p className="oj-quote"><span className="sr-only">The email from Ines: </span>“{EMAIL}”</p>
        </div>

        <DraftCard title="The AI's first draft" draft={draftFor([])} />

        <fieldset className="oj-lines">
          <legend>Your second message <span>({picked.length} of {MOST_LINES} lines)</span></legend>
          {LINES.map((l) => (
            <label key={l.id}>
              <input type="checkbox" checked={picked.includes(l.id)} disabled={picked.length >= MOST_LINES && !picked.includes(l.id)} onChange={() => toggle(l.id)} />
              <span>{l.text}</span>
            </label>
          ))}
          <div className="toy-row"><Button size="sm" disabled={!picked.length} onClick={() => setSent(picked)}>Send it</Button></div>
        </fieldset>

        {sent.length > 0 && <DraftCard title="The AI's new draft" draft={draft} />}
      </div>

      <div role="status" className="oj-say" data-tone={good ? "teal" : "amber"}>
        {sent.length > 0 && (
          <>
            <HoloIcon name={good ? "flag" : "warning"} />
            <p>
              {good ? (
                <><b>You could send that.</b> Ines has a date, and something to tell Paul. You didn&apos;t ask for better writing. You told it two things that it had no way of knowing.</>
              ) : has("date") ? (
                <><b>Now she knows when it&apos;s coming.</b> But that&apos;s on Thursday, and she sees Paul tomorrow. What can she tell him?</>
              ) : has("paul") ? (
                <><b>Now she has something for Paul.</b> But when will she get the whole budget? It doesn&apos;t say, because you haven&apos;t told the AI.</>
              ) : (
                <><b>The words are different, but it still doesn&apos;t know any more than before.</b> And it promises Ines something for tomorrow that you never agreed to. What do you know that it doesn&apos;t?</>
              )}
            </p>
          </>
        )}
      </div>
    </Toy>
  );
}

/** One reply from the AI, with what came from you and what it promised by itself underlined. */
function DraftCard({ title, draft }: { title: string; draft: Draft }) {
  return (
    <div className="oj-msg is-ai">
      <h4>{title}</h4>
      <p className="oj-reply">
        {marked(draft).map((p, i) => (p.mark ? <mark key={i} data-mark={p.mark}>{p.text}</mark> : p.text))}
      </p>
      {draft.note && <p className="oj-note"><b>Under it, a note to you:</b> {draft.note}</p>}
      <p className="oj-key">
        {draft.yours && <span><mark data-mark="yours">Solid line:</mark> you told it this</span>}
        {draft.guess && <span><mark data-mark="guess">Dashed line:</mark> a promise you never made</span>}
      </p>
    </div>
  );
}
