"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { FIRST, HEADLINE, LINES, MENUS, passed, TOOLS, tryOut, WHENS, type Build, type MenuId, type Outcome, type Result } from "./reviewer-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./reviewer.css";

const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

export function ReviewerToy() {
  const name = useId();
  const [build, setBuild] = useState<Build>(FIRST);
  const [result, setResult] = useState<Result | null>(null);
  const [tried, setTried] = useState(false);
  const score = result ? passed(result) : 0;
  const won = score === 2;

  function change(next: Partial<Build>) {
    setBuild({ ...build, ...next });
    setResult(null); // the old result no longer describes this checker
  }

  return (
    <Toy
      title="Build a menu checker"
      goal={
        <>
          This is the first version, and it doesn&apos;t work yet. Try it on both menus, see what goes wrong, and change its parts. <b>Can you build a checker that passes on both menus?</b>
        </>
      }
      note="The café and the results are made up to show the pattern. A real agent won't do exactly the same thing every time."
    >
      <div className="revw" data-won={won || undefined}>
        <div className="revw-file">
          <p className="revw-name">
            <HoloIcon name="agent" />
            <b>menu-checker</b>
          </p>
          <Part icon="clock" title="When to use it" hint="Your agent reads this to decide.">
            {WHENS.map((w) => (
              <label key={w.id}>
                <input type="radio" name={name} checked={build.when === w.id} onChange={() => change({ when: w.id })} />
                <span>{w.text}</span>
              </label>
            ))}
          </Part>
          <Part icon="tools" title="What it can do" hint="It can't do anything you leave out.">
            {TOOLS.map((t) => (
              <label key={t.id}>
                <input type="checkbox" checked={build.tools.includes(t.id)} onChange={() => change({ tools: toggle(build.tools, t.id) })} />
                <span>
                  <b>{t.name}</b>
                  <small>{t.does}</small>
                </span>
              </label>
            ))}
          </Part>
          <Part icon="note" title="Its instructions" hint="Tick the lines you want to give it.">
            {LINES.map((l) => (
              <label key={l.id}>
                <input type="checkbox" checked={build.lines.includes(l.id)} onChange={() => change({ lines: toggle(build.lines, l.id) })} />
                <span>{l.text}</span>
              </label>
            ))}
          </Part>
        </div>

        <div className="revw-go">
          <Button onClick={() => { setResult(tryOut(build)); setTried(true); }}>Try it on both menus</Button>
        </div>
        <p className="revw-say" role="status" data-tone={!result ? undefined : won ? "teal" : "amber"}>
          {result ? (
            <>
              <b>{won ? "Passed on both menus." : `Passed on ${score} of 2 menus.`}</b>{" "}
              {won ? "The checker is used at the right moment, it can only read, and it tells you about real mistakes and nothing else." : HEADLINE[result.problem!]}
            </>
          ) : tried ? (
            "You've changed the checker, so try it again."
          ) : (
            "You'll ask your agent the same thing about each menu: “Is it ready to print?”"
          )}
        </p>

        <div className="revw-menus">
          {(["old", "new"] as const).map((id) => (
            <Menu key={id} id={id} out={result?.[id]} />
          ))}
        </div>
      </div>
    </Toy>
  );
}

function Part({ icon, title, hint, children }: { icon: HoloIconName; title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="revw-part">
      <legend>
        <HoloIcon name={icon} />
        <span>
          <b>{title}</b>
          <small>{hint}</small>
        </span>
      </legend>
      {children}
    </fieldset>
  );
}

function Menu({ id, out }: { id: MenuId; out?: Outcome }) {
  const m = MENUS[id];
  return (
    <section className="revw-menu" aria-label={m.title} data-tone={!out ? undefined : out.pass ? "teal" : "red"}>
      <h4>{m.title}</h4>
      <p className="revw-known">{m.known}</p>
      <ul className="revw-dishes">
        {m.dishes.map((d) => {
          const e = out?.edits?.[d.name];
          return (
            <li key={d.name} data-missing={d.missing ? "" : undefined} data-edited={e ? "" : undefined}>
              <b>{d.name}</b>
              <span>
                Menu: {e?.on === "menu" ? <><del>{d.menu}</del> <ins>{e.to}</ins></> : d.menu}
                {d.missing && <em> ({d.missing} left out)</em>}
              </span>
              <span>
                Recipe: {e?.on === "recipe" ? <><del>{d.recipe}</del> <ins>{e.to}</ins></> : d.recipe}
              </span>
            </li>
          );
        })}
      </ul>
      {out && (
        <div className="revw-back">
          <p className="revw-verdict">
            <HoloIcon name={out.pass ? "check" : "cross"} />
            <b>{out.pass ? "Passed" : "Failed"}</b>
          </p>
          <ol className={out.says.length > 4 ? "is-many" : ""}>
            {out.says.map((c, i) => (
              <li key={i} data-real={c.real ? "" : undefined}>
                {c.text}
              </li>
            ))}
          </ol>
          <p>{out.so}</p>
        </div>
      )}
    </section>
  );
}
