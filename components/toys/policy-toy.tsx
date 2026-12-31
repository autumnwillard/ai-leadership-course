"use client";

import { Fragment, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { eightWeeks, EXTRAS, LIMIT, OUT, OWNERS, rule, RULES, START, textOf, unread, words, type End, type ExtraId, type Line, type OwnerId, type Page, type RuleId } from "./policy-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./policy.css";

const Fold = () => <li className="policy-fold"><span>Most people stop reading here</span></li>;

export function PolicyToy() {
  const id = useId();
  const [page, setPage] = useState<Page>(START);
  const [open, setOpen] = useState<RuleId | null>(null);
  const [end, setEnd] = useState<End | null>(null);
  /** Lines changed since the last run, so an old mark doesn't sit next to a new line. */
  const [last, setLast] = useState<{ end: End; page: Page } | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const rows = useRef<Partial<Record<RuleId, HTMLButtonElement | null>>>({});

  const late = unread(page);
  const n = words(page);
  const mark = (r: RuleId) => (last && last.page.lines[r] === page.lines[r] ? last.end.results.find((x) => x.id === r) : undefined);

  const set = (r: RuleId, part: Partial<Line>) => setPage({ ...page, lines: { ...page.lines, [r]: { ...page.lines[r], ...part } } });
  const toggle = (e: ExtraId) => setPage({ ...page, extras: page.extras.includes(e) ? page.extras.filter((x) => x !== e) : [...page.extras, e] });

  function run() {
    const result = eightWeeks(page);
    flushSync(() => {
      setEnd(result);
      setLast({ end: result, page });
      setOpen(null);
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "start" });
  }
  function back(to?: RuleId) {
    flushSync(() => {
      setEnd(null);
      setOpen(to ?? null);
    });
    const el = to ? rows.current[to] : head.current;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: to ? "center" : "start" });
  }

  return (
    <Toy
      title="Fix the page, then test it"
      goal={
        <>
          This is the draft. Open any line to reword it, give it an owner or take it out. Then put the page through eight ordinary weeks at work. You can run them as often as you like, starting with the draft as it is. <b>Can you write a page that helps every time something happens?</b>
        </>
      }
      note={`Larkspur, the incidents and the ${LIMIT}-word limit are invented.`}
    >
      <div className="policy">
        <h4 ref={head} tabIndex={-1} className="policy-top">{end ? "Eight weeks later" : "The page"}</h4>
        {end ? (
          <>
            <div role="status" className="policy-end" data-tone={end.good ? "teal" : "amber"}>
              <p className="policy-title"><HoloIcon name={end.good ? "check" : "warning"} /><b>{end.title}</b></p>
              <p>The page helped in {end.helped} of {RULES.length} incidents. {end.text}</p>
              {end.cost && <p><b>What it cost:</b> {end.cost}</p>}
            </div>
            <ol className="policy-weeks">
              {end.results.map((r, i) => (
                <li key={r.id} data-tone={r.ok ? "teal" : "amber"} style={{ animationDelay: `${i * 70}ms` }}>
                  <p className="policy-wk">Week {rule(r.id).week}</p>
                  <div>
                    <p>{rule(r.id).what}</p>
                    <p className="policy-said">{textOf(r.id, page) ? <>The page said: “{textOf(r.id, page)}”</> : "The page had no line about this."}</p>
                    <p><b><span aria-hidden="true">{r.ok ? "✓" : "✕"} </span>{r.ok ? "It helped." : "It didn't help."}</b> {r.text}</p>
                    {!r.ok && <button type="button" onClick={() => back(r.id)}>Change this line<span className="sr-only">: {rule(r.id).name}</span></button>}
                  </div>
                </li>
              ))}
            </ol>
            <div className="toy-row"><Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={() => back()}>Back to the page</Button></div>
          </>
        ) : (
          <>
            <div className="policy-sheet">
              <p className="policy-name">How we use AI at work</p>
              <ol>
                {EXTRAS.filter((e) => page.extras.includes(e.id)).map((e) => (
                  <li key={e.id} className="policy-extra"><b>{e.name}</b> <span>{e.words} words</span><p>{e.start}</p><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /></li>
                ))}
                {RULES.map((r) => {
                  const { way, owner } = page.lines[r.id];
                  const text = textOf(r.id, page);
                  const m = mark(r.id);
                  const isOpen = open === r.id;
                  return (
                    <Fragment key={r.id}>
                      {late[0] === r.id && <Fold />}
                      <li data-open={isOpen || undefined} data-late={late.includes(r.id) || undefined}>
                        <button ref={(el) => void (rows.current[r.id] = el)} type="button" className="policy-line" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
                          <span className="policy-line-h"><b>{r.name}</b><i aria-hidden="true">{isOpen ? "Close" : "Change"}</i></span>
                          <span data-gone={!text || undefined}>{text ?? "Not on the page"}</span>
                          {text && <span className="policy-owner" data-none={owner === "none" || undefined}><HoloIcon name="person" />Owner: {OWNERS[owner]}</span>}
                          {m && <span className="policy-mark" data-tone={m.ok ? "teal" : "amber"}>{m.ok ? "✓ Helped last time" : "✕ Didn't help last time"}</span>}
                        </button>
                        {isOpen && (
                          <div className="policy-edit">
                            <fieldset>
                              <legend>What should it say?</legend>
                              {[...r.ways, { id: OUT, text: "Leave this line out" }].map((w) => (
                                <label key={w.id}><input type="radio" name={`${id}-${r.id}`} checked={way === w.id} onChange={() => set(r.id, { way: w.id })} /><span>{w.text}</span></label>
                              ))}
                            </fieldset>
                            {way !== OUT && (
                              <label className="policy-who">
                                <b>Who owns it?</b>
                                <select value={owner} onChange={(e) => set(r.id, { owner: e.target.value as OwnerId })}>
                                  {(Object.keys(OWNERS) as OwnerId[]).map((o) => <option key={o} value={o}>{OWNERS[o]}</option>)}
                                </select>
                              </label>
                            )}
                          </div>
                        )}
                      </li>
                    </Fragment>
                  );
                })}
              </ol>
            </div>
            <fieldset className="policy-extras">
              <legend>Sections from the template</legend>
              {EXTRAS.map((e) => (
                <label key={e.id} className="toy-tick"><input type="checkbox" checked={page.extras.includes(e.id)} onChange={() => toggle(e.id)} /><span>{e.name} ({e.words} words)</span></label>
              ))}
            </fieldset>
            <div className="policy-foot">
              <p role="status" data-over={late.length > 0 || undefined}><b>{n} words.</b> {late.length ? `${late.length} ${late.length === 1 ? "line comes" : "lines come"} after the point where people stop reading.` : "People will read to the end."}</p>
              <Button size="sm" onClick={run}>Run eight weeks</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
