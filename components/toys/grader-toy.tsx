"use client";

import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { badFirst, FAIL, FIRST, grade, LOOK, NEW, score, truth, why, type Answer, type Mark, type Rule } from "./grader-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./grader.css";

type Result = "ran" | "tested" | "trusted";
const SIGN = { pass: "✓", fail: "✕" } as const;

export function GraderToy() {
  const name = useId();
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [recheck, setRecheck] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Partial<Rule>>({});
  const [result, setResult] = useState<Result | null>(null);
  /** You've already seen the new answers, with another rule. */
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  /** The heading of the newest set of marks. */
  const head = useRef<HTMLHeadingElement>(null);
  const toHead = () => requestAnimationFrame(() => head.current?.focus());

  const done = FIRST.filter((a) => marks[a.id]).length;
  const rule = pick.look && pick.fail ? (pick as Rule) : undefined;
  const later = result === "tested" || result === "trusted";
  const fresh = later && rule ? score(NEW, rule) : null;
  const won = result === "tested" && !!fresh?.perfect;

  function compare() {
    const off = FIRST.filter((a) => marks[a.id] !== truth(a)).map((a) => a.id);
    setRecheck(off);
    if (off.length) return root.current?.querySelector<HTMLElement>(`[data-id="${off[0]}"]`)?.focus();
    setOpen(true);
    toHead();
  }
  function show(r: Result) {
    setResult(r);
    toHead();
  }
  function choose(p: Partial<Rule>) {
    if (later) setSeen(true);
    setPick({ ...pick, ...p });
    setResult(null);
  }
  function restart() {
    setMarks({}); setRecheck([]); setOpen(false); setPick({}); setResult(null); setSeen(false);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-id]")?.focus());
  }

  let say: ReactNode = null;
  if (!open) say = recheck.length > 0 && `Look again at ${recheck.length === 1 ? "one answer" : `${recheck.length} answers`}. Compare each part with the fact.`;
  else if (rule && result === "ran") say = score(FIRST, rule).perfect ? <><b>It gave the same marks as you on all eight.</b> What do you do now?</> : <><b>It still isn&apos;t marking like you.</b> {why(FIRST, rule)}</>;
  else if (rule && result === "tested")
    say = won ? (
      <>
        <b>Now you have a reason to trust it.</b> It caught all three bad answers in a set it wasn&apos;t written for, and passed all the good ones. Eight answers is still a small test, so keep reading a few by hand each week.
        {seen && " You'd also seen these answers before you changed your rule, so in real life you'd mark a few more new ones first."}
      </>
    ) : (
      <><b>It doesn&apos;t work on new answers.</b> {why(NEW, rule)} Change your rule and try again.</>
    );
  else if (rule && result === "trusted")
    say = fresh!.missed.length ? (
      <>
        <b>Nobody was reading, so {fresh!.missed.length === 1 ? "a bad answer" : `${fresh!.missed.length} bad answers`} went out.</b> {fresh!.missed.map((a) => a.harm).join(" ")} {why(NEW, rule)}
      </>
    ) : fresh!.tooStrict.length ? (
      <><b>{fresh!.tooStrict.length} good answers were held back, so those visitors got no reply.</b> {why(NEW, rule)}</>
    ) : (
      <><b>Nothing bad went out this time, but you couldn&apos;t have known that.</b> A rule that only looks at the café and parking also matches your marks on the first eight, and it would have let three bad answers through. Test this one on new answers before you stop reading.</>
    );

  return (
    <Toy
      title="Check the grader"
      goal={
        <>
          You run the front desk at a museum. An AI assistant answers visitors&apos; emails, and you read every answer before it&apos;s sent, because a wrong one can spoil somebody&apos;s day out. A second AI, the grader, could do that reading for you. <b>Find out if you can trust it.</b>
        </>
      }
      note="The museum, the answers and the marks are made up."
    >
      <div ref={root} className="grader-root">
        {!open ? (
          <>
            <p>
              Start by marking these eight answers yourself. Pass an answer if it tells the visitor what they asked and everything in it matches the fact. The grader has marked them too, and you&apos;ll see its marks when you&apos;ve finished.
            </p>
            <ol className="grader-sheet">
              {FIRST.map((a) => (
                <li key={a.id} className={recheck.includes(a.id) ? "is-off" : ""}>
                  <h4 tabIndex={-1} data-id={a.id}><span className="grader-num">{a.id}</span> {a.asked}{recheck.includes(a.id) && <em>Look again</em>}</h4>
                  <p>“{a.said}”</p>
                  <p className="grader-fact"><b>Fact</b> {a.fact}</p>
                  <div className="grader-marks" role="group" aria-label={`Your mark for answer ${a.id}`}>
                    {(["pass", "fail"] as const).map((m) => (
                      <button key={m} type="button" className={`is-${m}`} aria-pressed={marks[a.id] === m} onClick={() => { setMarks({ ...marks, [a.id]: m }); setRecheck(recheck.filter((x) => x !== a.id)); }}>
                        <span aria-hidden>{SIGN[m]}</span> {m === "pass" ? "Pass" : "Fail"}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <Board ref={result ? undefined : head} title="Your marks and the grader's" set={FIRST} />
            <p className="grader-lead">
              Its rule was <b>“Fail an answer if it sounds unhelpful.”</b> The answers it missed sound friendly, so it passed them. Write it a better rule.
            </p>
            <div className="grader-rule">
              <Pieces name={`${name}-look`} label="Look at…" options={LOOK} value={pick.look} onPick={(look) => choose({ look })} />
              <Pieces name={`${name}-fail`} label="Fail the answer if…" options={FAIL} value={pick.fail} onPick={(fail) => choose({ fail })} />
            </div>
            {result && <Board ref={later ? undefined : head} title="The same eight, with your rule" set={FIRST} rule={rule} />}
            {later && <Board ref={head} title={result === "tested" ? "Eight new answers, marked by hand first" : "The next eight answers, which only the grader read"} set={NEW} rule={rule} alone={result === "trusted"} />}
          </>
        )}

        <div role="status" className={`grader-say${say ? " is-on" : ""}`} data-tone={won ? "teal" : result === "ran" && rule && score(FIRST, rule).perfect ? "cyan" : "amber"}>
          {say && <><HoloIcon name={won ? "flag" : result === "ran" && rule && score(FIRST, rule).perfect ? "search" : "warning"} /><p>{say}</p></>}
        </div>
        <div className="toy-row">
          {!open && (
            <>
              <Button size="sm" disabled={done < FIRST.length} onClick={compare}>Show the grader&apos;s marks</Button>
              <span className="text-dim">{done} of {FIRST.length} marked</span>
            </>
          )}
          {open && !result && <Button size="sm" disabled={!rule} onClick={() => show("ran")}>Try this rule on the eight</Button>}
          {open && result === "ran" && <Button size="sm" onClick={() => show("tested")}>Test it on eight new answers</Button>}
          {open && result === "ran" && <Button size="sm" variant="secondary" onClick={() => show("trusted")}>Stop reading and let it decide</Button>}
          {open && result === "trusted" && <Button size="sm" onClick={() => show("ran")}>Go back to before you stopped reading</Button>}
          {open && <Button size="sm" variant="ghost" onClick={restart}>Start over</Button>}
        </div>
      </div>
    </Toy>
  );
}

/** `alone` means nobody marked these by hand, so there are no marks of yours to compare with. */
function Board({ ref, title, set, rule, alone }: { ref?: Ref<HTMLHeadingElement>; title: string; set: Answer[]; rule?: Rule; alone?: boolean }) {
  const s = score(set, rule);
  const rows = badFirst(set);
  const off = [...s.missed.map((a) => ({ a, miss: true })), ...s.tooStrict.map((a) => ({ a, miss: false }))];
  return (
    <div className="grader-board">
      <h4 ref={ref} tabIndex={-1}>{title}</h4>
      <table>
        <thead>
          <tr>
            <td />
            <th colSpan={s.bad} scope="colgroup">{s.bad} bad</th>
            <th colSpan={s.good} scope="colgroup">{s.good} good</th>
          </tr>
          <tr>
            <th scope="row">Answer</th>
            {rows.map((a) => <th key={a.id} scope="col">{a.id}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{alone ? "Truth" : "You"}</th>
            {rows.map((a) => <td key={a.id}><Tile mark={truth(a)} /></td>)}
          </tr>
          <tr key={rule ? `${rule.look}-${rule.fail}` : "first"} className="is-grader">
            <th scope="row">Grader</th>
            {rows.map((a, i) => (
              <td key={a.id} className={s.missed.includes(a) ? "is-missed" : s.tooStrict.includes(a) ? "is-strict" : ""} style={{ animationDelay: `${i * 70}ms` }}>
                <Tile mark={grade(a, rule)} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <dl>
        <div><dt>{alone ? "Marked correctly" : "Same mark as you"}</dt><dd>{s.same} of {set.length} <small>({s.percent}%)</small></dd></div>
        <div data-tone={s.missed.length ? "red" : "teal"}><dt>Bad answers it missed</dt><dd>{s.missed.length} of {s.bad}</dd></div>
        <div data-tone={s.tooStrict.length ? "amber" : "teal"}><dt>Good answers it failed</dt><dd>{s.tooStrict.length} of {s.good}</dd></div>
      </dl>
      {off.length > 0 && (
        <ul>
          {off.map(({ a, miss }) => (
            <li key={a.id} data-tone={miss ? "red" : "amber"}>
              <b>{a.id}. {miss ? "Missed" : "Failed, but it's fine"}</b> “{a.said}” <span>Fact: {a.fact}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const Tile = ({ mark }: { mark: Mark }) => <span className={`grader-tile is-${mark}`}><span aria-hidden>{SIGN[mark]}</span><span className="sr-only">{mark}</span></span>;

function Pieces<T extends string>({ name, label, options, value, onPick }: { name: string; label: string; options: readonly { id: T; text: string }[]; value?: T; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="toy-seg-l">{label}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onPick(o.id)} />
          <span>{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
}
