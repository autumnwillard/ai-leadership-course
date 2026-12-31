"use client";

import { useState } from "react";
import { Segments } from "@/components/toys/toy";
import { Button } from "@/components/ui/button";
import { AGENTS, lost, merged, next, onPage, press, saved, start, words, type AgentId, type Mode, type State, type Word } from "./copies-model";
import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import "./copies.css";

const NAME: Record<AgentId, string> = { raffle: "Raffle agent", parking: "Parking agent" };
const PART: Record<AgentId, string> = { raffle: "raffle prizes", parking: "parking directions" };
const LINE: Record<AgentId, string> = { raffle: "Prizes: a bike and a kite", parking: "Park behind the gym" };
const other = (who: AgentId) => AGENTS.find((a) => a !== who)!;

const MEANS: Record<Word, string> = {
  worktree: "a second copy of the folder",
  commit: "a saved version that you can go back to",
  branch: "a series of commits, kept apart from the main ones. Each worktree has its own",
  merge: "bringing the changes from one branch into another",
};

function say({ mode, log }: State): string {
  const last = log.at(-1);
  if (mode === "shared") {
    if (!last) return "Both agents opened the web page at the same time, and each has added its own part. Neither has saved it yet. Have them both save, in any order.";
    if (log.length === 1) return `The ${PART[last.who]} are on the page in the folder now. The ${NAME[other(last.who)].toLowerCase()} opened the page before that, so it still has the old one. Have it save too.`;
    return `The ${PART[log[0].who]} are gone. The ${NAME[last.who].toLowerCase()} saved its whole page over the one in the folder, and its page never had them.`;
  }
  if (!last) return "Each agent has the whole folder to itself now, and the original is the main copy. Have each agent save its work.";
  const all = { mode, log };
  if (last.act === "save")
    return saved(all).length === 1
      ? `The ${NAME[last.who].toLowerCase()} has saved a version in its own copy. Look at the main copy: it hasn't changed.`
      : `The ${NAME[last.who].toLowerCase()} has saved a version too. Its ${PART[last.who]} will only reach the main copy when you bring them in.`;
  if (merged(all).length === 1) return `You brought the ${PART[last.who]} into the main copy. Now do the same with the ${PART[other(last.who)]}.`;
  return "Both parts are on the page, and nothing was lost. Git added the new lines from each branch to the main copy, so the second one didn't replace the first.";
}

function Page({ has, draft, gone }: { has: AgentId[]; draft?: boolean; gone?: AgentId | null }) {
  const part = (who: AgentId) =>
    has.includes(who) ? (
      <li className={draft ? "is-new is-draft" : "is-new"}><span aria-hidden="true">+ </span>{LINE[who]}</li>
    ) : gone === who ? (
      <li className="is-gone" data-tone="red"><span aria-hidden="true">✗ </span>The {PART[who]} are gone</li>
    ) : null;
  return (
    <ul className="hz-copies-page">
      <li><b>School fair</b></li>
      <li>Raffle at 3 pm</li>
      {part("raffle")}
      <li>Food trucks</li>
      <li>Getting here</li>
      {part("parking")}
    </ul>
  );
}

/** U3.2: the reader has two agents save the same page, first in one folder, then in a worktree each. */
export function TwoCopies() {
  const [s, setS] = useState<State>(start("shared"));
  const copies = s.mode === "copies";
  const known = words(s);
  const gone = lost(s);

  function label(who: AgentId) {
    const act = next(s, who);
    if (!act) return copies ? "Merged" : "Saved";
    if (!copies) return "Save the page";
    // The first time says what happens. After that, the reader knows the word.
    if (act === "save") return known.includes("commit") ? "Commit" : "Save a version";
    return known.includes("merge") ? "Merge" : "Bring it into the main copy";
  }

  return (
    <HoloFigure title="With a copy each, neither agent can save over the other's work">
      <Segments<Mode>
        label="Where do the two agents work?"
        options={[{ value: "shared", label: "In one folder" }, { value: "copies", label: "In a copy each" }]}
        value={s.mode}
        onChange={(m) => setS(start(m))}
      />

      <div className="hz-copies">
        <section className="hz-card hz-copies-main" data-tone={gone ? "red" : "azure"} aria-label={copies ? "Main copy" : "The fair's folder"}>
          <h4><HoloIcon name="folder" /> {copies ? "Main copy" : "The fair's folder"}</h4>
          <Page has={onPage(s)} gone={gone} />
          <small>Also in this folder: the map, the poster and the letter</small>
        </section>

        {AGENTS.map((who) => {
          const isSaved = saved(s).includes(who);
          const up = copies ? merged(s).includes(who) : isSaved;
          return (
            <div key={who} className="hz-copies-side">
              <div className="hz-copies-link" data-tone={up ? "teal" : "azure"}>
                <svg viewBox="0 0 16 44" aria-hidden="true">
                  <path className={up ? "hz-run amb" : "hz-q"} strokeDasharray={up ? undefined : "2 5"} d="M8 44V4" />
                  {up && <path className="hz-l" d="M3 10L8 3L13 10" />}
                </svg>
                {up && <b>{copies ? "merge" : "saved"}</b>}
              </div>
              <section className="hz-card" data-tone="violet" aria-label={NAME[who]}>
                <h4><HoloIcon name="agent" /> {NAME[who]}</h4>
                <p className="hz-copies-where">
                  {copies ? <>In its own <b>worktree</b>, <code>{who}</code></> : "Has the page open"}
                </p>
                <Page has={[who]} draft={!isSaved} />
                {copies && (
                  <div className="hz-copies-branch" data-on-branch={isSaved || undefined}>
                    {isSaved ? (
                      <>
                        <svg viewBox="0 0 104 20" aria-hidden="true" data-tone="teal">
                          <path className="hz-q" d="M8 10H92" />
                          <circle className="hz-q" cx="8" cy="10" r="5" />
                          <circle cx="92" cy="10" r="6" fill="var(--teal)" />
                        </svg>
                        <b data-tone="teal">commit</b>
                        <span>on the branch <code>worktree-{who}</code></span>
                      </>
                    ) : (
                      <span>Not saved yet</span>
                    )}
                  </div>
                )}
                {/* aria-disabled, not disabled, so that the button keeps the focus after its last press. */}
                <button type="button" className="hz-copies-do" aria-label={`${label(who)}, ${NAME[who].toLowerCase()}`} aria-disabled={!next(s, who)} onClick={() => setS(press(s, who))}>
                  {!next(s, who) && <span aria-hidden="true">✓ </span>}
                  {label(who)}
                </button>
              </section>
            </div>
          );
        })}
      </div>

      <p role="status" className="hz-copies-say">{say(s)}</p>
      {copies && (
        <dl className="hz-copies-words" aria-label="Git words so far" aria-live="polite">
          {known.map((w) => (
            <div key={w}><dt>{w}</dt><dd>{MEANS[w]}</dd></div>
          ))}
        </dl>
      )}
      <Button variant={gone ? "primary" : "ghost"} size="sm" onClick={() => setS(start(gone ? "copies" : s.mode))}>
        {gone ? "Give each agent a copy" : "Start again"}
      </Button>
    </HoloFigure>
  );
}
