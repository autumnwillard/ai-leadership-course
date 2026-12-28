"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { allRight, CLASHES, clashOf, edited, FILES, JOBS, NO_FIXES, runAll, verdict, type Fixes, type JobId, type Outcome, type Rule, type RuleId } from "./clash-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./clash.css";

const ICON: Record<JobId, HoloIconName> = { reminder: "clock", aftercare: "speech", list: "note" };
const FILE_ICON: HoloIconName[] = ["people", "people", "person"];
const TONE = { mixed: "amber", wrong: "red", right: "teal" } as const;
const NUMBER = ["None", "One", "Two", "All three"];

export function ClashToy() {
  const radio = useId();
  const [picked, setPicked] = useState<RuleId[]>([]);
  const [fixes, setFixes] = useState<Fixes>(NO_FIXES);
  const [out, setOut] = useState<Outcome[] | null>(null);
  const runs = useRef(0);

  const clash = picked.length === 2 ? clashOf(picked[0], picked[1]) : undefined;
  const won = !!out && allRight(out);

  function pick(id: RuleId) {
    setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : picked.length === 2 ? [id] : [...picked, id]);
  }
  function fix(next: Fixes) {
    setFixes(next);
    setOut(null); // the old results came from the old rules
  }
  function run() {
    setOut(runAll(fixes, runs.current++));
    setPicked([]);
  }

  const right = out?.filter((o) => o.state === "right").length ?? 0;
  const say = out && picked.length === 0
    ? won
      ? { tone: "teal", head: "All three jobs are right, five times out of five.", text: "You deleted a rule that was out of date, said when a rule doesn't apply, and stopped your own rule from changing a list other people use." }
      : { tone: "amber", head: `${NUMBER[right]} of the three jobs ${right === 2 ? "are" : "is"} right every time.`, text: "Look at what came out below. Then pick the two rules behind it." }
    : picked.length === 2
      ? clash
        ? { tone: "amber", head: "These two clash.", text: verdict(picked[0], picked[1]) }
        : { tone: "cyan", head: "These two don't clash.", text: verdict(picked[0], picked[1]) }
      : picked.length === 1
        ? { tone: "cyan", head: "That's one.", text: "Now pick a rule that disagrees with it." }
        : { tone: "cyan", head: "", text: "Run the jobs to see what comes out, or pick two rules that you think clash." };

  return (
    <Toy
      title="Get the same result every time"
      goal={
        <>
          You manage the front desk at Fernhill, a small clinic for animals. An agent does three jobs for you every day, and its rules are in three files. You&apos;re allowed to change all of them. <b>Can you change the rules so that every job comes out right, five times out of five?</b>
        </>
      }
      note="The clinic is invented and the results are simplified. A real agent may follow the same one of two clashing rules many times in a row, and it can also miss a rule that nothing clashes with."
    >
      <div className="clash" data-won={won || undefined}>
        <div className="clash-files">
          {FILES.map((f, i) => (
            <section key={f.path} aria-label={f.path}>
              <h4>
                <HoloIcon name={FILE_ICON[i]} />
                <span>
                  {f.path.split(/(?<=\/)/).map((part) => (
                    <span key={part}>{part}</span>
                  ))}
                  <small>{f.who}</small>
                </span>
              </h4>
              <ul>
                {f.rules.map((r) => (
                  <li key={r.id}>
                    <RuleCard rule={r} now={edited(r.id, fixes)} on={picked.includes(r.id)} clash={!!clash && picked.includes(r.id)} onPick={() => pick(r.id)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="clash-mid" data-tone={say.tone}>
          <p role="status">
            {say.head && <b>{say.head}</b>} {say.text}
          </p>
          {clash && (
            <fieldset>
              <legend>What will you do about it?</legend>
              {[{ id: null, label: "Leave both as they are" }, ...CLASHES[clash].fixes].map((o) => (
                <label key={o.id ?? "none"}>
                  <input type="radio" name={radio + clash} checked={fixes[clash] === o.id} onChange={() => fix({ ...fixes, [clash]: o.id })} />
                  <span>{o.label}</span>
                </label>
              ))}
            </fieldset>
          )}
          <Button onClick={run}>Run each job 5 times</Button>
        </div>

        <ol className="clash-jobs">
          {JOBS.map((j, i) => (
            <Job key={j.id} title={j.title} icon={ICON[j.id]} out={out?.[i]} />
          ))}
        </ol>
      </div>
    </Toy>
  );
}

function RuleCard({ rule, now, on, clash, onPick }: { rule: Rule; now: string | null | undefined; on: boolean; clash: boolean; onPick: () => void }) {
  return (
    <button type="button" className="clash-rule" aria-pressed={on} data-clash={clash || undefined} data-cut={now === null || undefined} onClick={onPick}>
      <span>{now === undefined ? rule.text : now === null ? <del>{rule.text}</del> : now}</span>
      <small>{now === undefined ? `Added ${rule.added}` : now === null ? "✕ You deleted this" : "✎ You changed this"}</small>
    </button>
  );
}

function Job({ title, icon, out }: { title: string; icon: HoloIconName; out?: Outcome }) {
  return (
    <li data-tone={out && TONE[out.state]}>
      <h4>
        <HoloIcon name={icon} />
        {title}
      </h4>
      <p className="clash-tiles" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} data-v={out?.order[i]}>
            {out ? out.order[i] : "?"}
          </i>
        ))}
      </p>
      {out && (
        <div className="clash-out">
          {out.versions.map((v) => (
            <p key={v.letter}>
              <b>
                {v.letter}, {v.times} of 5
              </b>
              <span>{v.text}</span>
            </p>
          ))}
          <p className="clash-so">
            <HoloIcon name={out.state === "right" ? "check" : out.state === "wrong" ? "cross" : "warning"} />
            {out.so}
          </p>
        </div>
      )}
    </li>
  );
}
