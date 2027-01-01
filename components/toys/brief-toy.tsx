"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { FIRST_TRY, order, run, type Item, type Request, type Verdict } from "./brief-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./brief.css";

const UNIT = [{ value: "messages", label: "messages" }, { value: "alarms", label: "alarms" }, { value: "apartments", label: "apartments" }] as const;
const SCOPE = [{ value: "any", label: "anything about an alarm" }, { value: "smoke", label: "anything about a smoke alarm" }, { value: "broken", label: "only smoke alarms that need replacing" }] as const;
const UNCLEAR = [{ value: "silent", label: "(don't mention this)" }, { value: "ask", label: "don't count it, and tell me" }, { value: "judge", label: "use your best judgment" }] as const;
const KNOWN = [{ value: "silent", label: "(nothing)" }, { value: "vague", label: "some have been replaced already" }, { value: "told", label: "I replaced the ones in apartments 1 and 4" }] as const;
const PROOF = [{ value: "number", label: "the number" }, { value: "double", label: "the number, double-checked" }, { value: "show", label: "the number, plus what you counted and left out" }] as const;

export function BriefToy() {
  const [req, setReq] = useState<Request>(FIRST_TRY);
  const [open, setOpen] = useState<string | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [end, setEnd] = useState<Verdict | null>(null);

  const { total, counted, ask, out } = run(req);
  const shown = [...counted, ...ask, ...out].find((i) => i.key === open);
  const set = (part: Partial<Request>) => {
    setReq({ ...req, ...part });
    setEnd(null);
  };
  function look(i: Item) {
    setOpen(i.key);
    setOpened([...new Set([...opened, ...i.messages.map((m) => m.id)])]);
  }
  function restart() {
    setReq(FIRST_TRY);
    setOpen(null);
    setOpened([]);
    setEnd(null);
  }

  const pile = (title: string, items: Item[], kind: string) =>
    items.length > 0 && (
      <div className={`brief-pile is-${kind}`}>
        <h4>{title}</h4>
        <ul>
          {items.map((i) => (
            <li key={i.key}>
              <button type="button" aria-pressed={open === i.key} data-look={end?.look?.includes(i.key) || undefined} onClick={() => look(i)}>
                <i aria-hidden />
                {i.label}
                {i.messages.every((m) => opened.includes(m.id)) && <small>read</small>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <Toy
      title="Order the right number of smoke alarms"
      goal={
        <>
          This morning you put up new alarms in apartments 1 and 4, and nobody has written that down. Change the request until you trust the agent&apos;s number, then place the order. <b>Can you order exactly enough, and look up a few messages first so you know it&apos;s right?</b>
        </>
      }
      note="The building and the messages are invented."
    >
      <div className="brief-ask">
        <h4>Your request</h4>
        <p>“How many new smoke alarms do I need? The tenants&apos; messages are in this folder.”</p>
        <Segments label="Count the…" options={UNIT} value={req.unit} onChange={(unit) => set({ unit })} />
        <Segments label="Include…" options={SCOPE} value={req.scope} onChange={(scope) => set({ scope })} />
        <Segments label="If you can't tell whether an alarm is broken…" options={UNCLEAR} value={req.unclear} onChange={(unclear) => set({ unclear })} />
        <Segments label="Something you should know…" options={KNOWN} value={req.known} onChange={(known) => set({ known })} />
        <Segments label="Give me…" options={PROOF} value={req.proof} onChange={(proof) => set({ proof })} />
      </div>

      <div className="brief-total">
        <HoloIcon name="agent" />
        <p>
          “You need <b key={total}>{total}</b> new smoke alarms.{req.proof === "double" && " I've double-checked that."}”
        </p>
      </div>

      {req.proof === "show" ? (
        <div className="brief-piles">
          {pile(`Counted (${total})`, counted, "in")}
          {pile(`Not sure, so not counted (${ask.length})`, ask, "ask")}
          {pile(`Left out (${out.length})`, out, "out")}
          <div className="brief-view">
            {shown ? (
              shown.messages.map((m) => (
                <p key={m.id}>
                  <b>Apartment {m.apt}, {m.day}:</b> “{m.text}”
                </p>
              ))
            ) : (
              <p className="text-dim">Choose one to read the message behind it.</p>
            )}
          </div>
        </div>
      ) : (
        <p className="brief-blank">The agent hasn&apos;t shown you which messages it counted.</p>
      )}

      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={() => (end?.win ? restart() : setEnd(order(req, opened)))}>
          {end?.win ? "Play it again" : `Order ${total} alarms`}
        </button>
      </div>
      <div role="status">
        {end && (
          <div className="brief-end" data-tone={end.win ? "teal" : "amber"}>
            <HoloIcon name={end.win ? "flag" : "warning"} />
            <p>
              <b>{end.win ? "That worked." : "Not yet."}</b> {end.say}
            </p>
          </div>
        )}
      </div>
    </Toy>
  );
}
