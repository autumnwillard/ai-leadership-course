"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ChargeLink } from "@/components/ui/charge-link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { LabTag } from "@/components/course/lab-tag";
import { sfx } from "@/lib/sound";
import { DiagChip } from "./diag-chip";
import type { MapBlock, MapLesson, MapModel, MapModule } from "./model";

/**
 * The course map's holo-ring (DESIGN.md §5.6, design/reference/07-map.js). Three focus rings,
 * blocks outside, the selected block's modules, then that module's lessons. Each ring is one
 * radio group, so one tab stop with roving focus: arrows move and select, Enter goes one ring
 * inward (from lessons, to the lesson's action), Esc goes one ring outward (from blocks, the
 * top bar's Back takes it home). Every ring has a list twin in the side panels, and the
 * server-rendered mission index below lists every module and lesson as plain links.
 */

type Level = "b" | "m" | "l";
type Sel = { b: number; m: number; l: number };

const C = 300;
const rad = (a: number) => (a * Math.PI) / 180;
const pt = (r: number, a: number): [number, number] => [+(C + r * Math.cos(rad(a))).toFixed(2), +(C + r * Math.sin(rad(a))).toFixed(2)];
function arc(r: number, a0: number, a1: number) {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

const STATE_WORD = { done: "Done", now: "In progress", ahead: "Not started" } as const;
const STATE_GLYPH = { done: "glyph-circle-check", now: "glyph-circle-dot", ahead: "glyph-circle" } as const;
const ringLabel = (title: string) => title.replace(/ track$/i, "");

/** The lesson a module opens on: the current one, else in progress, else the first not done. */
function defaultLesson(m: MapModule, current: string | null) {
  const i = m.lessons.findIndex((l) => l.key === current);
  if (i >= 0) return i;
  const now = m.lessons.findIndex((l) => l.state === "now");
  if (now >= 0) return now;
  const open = m.lessons.findIndex((l) => l.state !== "done");
  return open >= 0 ? open : 0;
}
function defaultModule(b: MapBlock, current: string | null) {
  const i = b.modules.findIndex((m) => m.lessons.some((l) => l.key === current));
  if (i >= 0) return i;
  const now = b.modules.findIndex((m) => m.lessons.some((l) => l.state === "now"));
  return now >= 0 ? now : 0;
}
function initial(model: MapModel): Sel {
  const b = Math.max(0, model.blocks.findIndex((x) => x.modules.some((m) => m.lessons.some((l) => l.key === model.current))));
  const m = defaultModule(model.blocks[b], model.current);
  return { b, m, l: defaultLesson(model.blocks[b].modules[m], model.current) };
}

/** The outer ring: every lesson as a tick, grouped into one arc per block. */
function outerRing(blocks: MapBlock[], total: number) {
  const GAP = 4;
  const SPAN = (360 - GAP * blocks.length) / total;
  let a = -90 + GAP / 2;
  const ticks: { l: MapLesson; an: number }[] = [];
  const blockArcs = blocks.map((b) => {
    const a0 = a;
    for (const m of b.modules)
      for (const l of m.lessons) {
        ticks.push({ l, an: a + SPAN / 2 });
        a += SPAN;
      }
    const a1 = a;
    a += GAP;
    return [a0, a1] as const;
  });
  return { ticks, blockArcs };
}

/** The middle ring: the block's modules, each sized by its lesson count. [start, end, span] */
function moduleArcs(block: MapBlock) {
  const n = block.modules.reduce((t, m) => t + m.lessons.length, 0);
  const gap = block.modules.length > 1 ? 3 : 0;
  let a = -90 + gap / 2;
  return block.modules.map((m) => {
    const sp = ((360 - gap * block.modules.length) * m.lessons.length) / n;
    const a0 = a;
    a += sp + gap;
    return [a0, a0 + sp - 0.01, sp] as const;
  });
}

/** The inner ring: the module's lessons as equal segments. */
function lessonArcs(mod: MapModule) {
  const n = mod.lessons.length;
  const gap = n > 1 ? 4 : 0;
  return mod.lessons.map((_, i) => {
    const a0 = -90 + i * (360 / n) + gap / 2;
    return [a0, a0 + 360 / n - gap - 0.01] as const;
  });
}

export function HoloRing({ model }: { model: MapModel }) {
  const { blocks, current } = model;
  const [sel, setSel] = useState<Sel>(() => initial(model));
  const [level, setLevel] = useState<Level | null>(null);
  const [labs, setLabs] = useState(false);
  const pending = useRef<Level | "act" | null>(null);
  const items = useRef<Record<Level, (SVGGElement | null)[]>>({ b: [], m: [], l: [] });
  const action = useRef<HTMLAnchorElement>(null);

  const block = blocks[sel.b];
  const mod = block.modules[sel.m];
  const les = mod.lessons[sel.l];

  // Focus follows a keyboard or click selection once the new ring has rendered.
  useLayoutEffect(() => {
    const to = pending.current;
    pending.current = null;
    if (!to) return;
    if (to === "act") action.current?.focus();
    else items.current[to][to === "b" ? sel.b : to === "m" ? sel.m : sel.l]?.focus();
  });

  const pickBlock = (b: number) => {
    const m = defaultModule(blocks[b], current);
    setSel({ b, m, l: defaultLesson(blocks[b].modules[m], current) });
  };
  const pickModule = (m: number) => setSel((s) => ({ ...s, m, l: defaultLesson(blocks[s.b].modules[m], current) }));
  const pickLesson = (l: number) => setSel((s) => ({ ...s, l }));
  const pick = (lv: Level, i: number) => (lv === "b" ? pickBlock(i) : lv === "m" ? pickModule(i) : pickLesson(i));
  const focusRing = (to: Level | "act") => {
    pending.current = to;
    setSel((s) => ({ ...s })); // re-render so the layout effect runs
  };

  function onRingKey(e: KeyboardEvent, lv: Level) {
    const n = lv === "b" ? blocks.length : lv === "m" ? block.modules.length : mod.lessons.length;
    const i = lv === "b" ? sel.b : lv === "m" ? sel.m : sel.l;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let to: number | null = null;
    if (step) to = (i + step + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    if (to !== null) {
      e.preventDefault();
      if (to !== i) {
        pick(lv, to);
        sfx.tick();
      }
      pending.current = lv;
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sfx.select();
      focusRing(lv === "b" ? "m" : lv === "m" ? "l" : "act");
      return;
    }
    // From the blocks ring Esc is left to the top bar's Back (home).
    if (e.key === "Escape" && lv !== "b" && !e.defaultPrevented) {
      e.preventDefault();
      focusRing(lv === "l" ? "m" : "b");
    }
  }

  /** Esc from a list twin goes to its ring. */
  const onEscTo = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    focusRing(e.currentTarget.dataset.esc as Level);
  };

  const ringProps = (lv: Level, i: number, selected: boolean, label: string) => ({
    ref: (el: SVGGElement | null) => {
      items.current[lv][i] = el;
    },
    role: "radio",
    "aria-checked": selected,
    "aria-label": label,
    tabIndex: selected ? 0 : -1,
    className: `sel-g ${lv === "b" ? "blk" : lv === "m" ? "mod" : "les"}`,
    onClick: () => {
      if (!selected) {
        pick(lv, i);
        sfx.tick();
      }
      pending.current = lv;
      setLevel(lv);
      if (selected) focusRing(lv);
    },
    onFocus: () => setLevel(lv),
  });

  const { ticks, blockArcs } = outerRing(blocks, model.total);
  const modArcs = moduleArcs(block);
  const lesArcs = lessonArcs(mod);

  const primary =
    les.state === "now" ? "Continue" : les.state === "done" ? "Open again" : "Start lesson";

  return (
    <div className={`map-stage${labs ? " labs" : ""}`}>
      <div className="m-bar">
        <p className="m-lv" aria-hidden="true">
          {(["b", "m", "l"] as const).map((k, i) => (
            <span key={k}>
              {i > 0 && " › "}
              {k === level ? <b>{{ b: "Blocks", m: "Modules", l: "Lessons" }[k]}</b> : { b: "Blocks", m: "Modules", l: "Lessons" }[k]}
            </span>
          ))}
        </p>
        <button className="tog" type="button" aria-pressed={labs} onClick={() => setLabs((x) => !x)}>
          <span className="sw" aria-hidden="true" />
          Labs only
        </button>
      </div>

      <div className="m-st">
        <aside className="m-pan hud-ticks m-left" aria-labelledby="m-block-h">
          <p className="k">Block</p>
          <h2 id="m-block-h">{block.title}</h2>
          <p>
            <b className="num">{block.done}</b> of {block.total} lessons done
          </p>
          <h3>Modules</h3>
          <ul className="mlist" data-esc="m" onKeyDown={onEscTo}>
            {block.modules.map((m, i) => (
              <li key={m.id}>
                <button
                  className="mbtn"
                  type="button"
                  aria-pressed={i === sel.m}
                  data-nolab={m.lessons.some((l) => l.lab) ? undefined : ""}
                  onClick={() => pickModule(i)}
                >
                  <span className="c">{m.code}</span>
                  <span className="n">{m.title}</span>
                  <span className="s">
                    <span>
                      {m.done}/{m.lessons.length} done
                    </span>
                    <span>{m.hours.toFixed(1)} h</span>
                    <DiagChip mark={m.diag} />
                  </span>
                  <span className="bar2" aria-hidden="true">
                    {m.lessons.map((l) => (
                      <i key={l.key} className={l.state === "done" ? "on" : l.state === "now" ? "now" : ""} />
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <h3>All blocks</h3>
          <ul className="mlist m-blocks" data-esc="b" onKeyDown={onEscTo}>
            {blocks.map((b, i) => (
              <li key={b.id}>
                <button className="mbtn bsw" type="button" aria-pressed={i === sel.b} onClick={() => pickBlock(i)}>
                  <span className="n">{b.title}</span>
                  <span className="s">
                    {b.done}/{b.total}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="m-mid">
          <div className="m-ringwrap">
            <div className="m-ringbox">
              <svg className="m-ring" viewBox="-160 -60 920 720" role="group" aria-label="Course ring" data-level={level ?? undefined}>
                <defs>
                  <radialGradient id="m-coreg">
                    <stop offset="0" stopColor="var(--cyan)" stopOpacity=".2" />
                    <stop offset=".6" stopColor="var(--cyan)" stopOpacity=".04" />
                    <stop offset="1" stopColor="var(--cyan)" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g aria-hidden="true">
                  <circle className="orb" cx="300" cy="300" r="290" />
                  <path
                    className="dec"
                    d={Array.from({ length: 120 }, (_, k) => {
                      const d = k * 3, [x1, y1] = pt(290, d), [x2, y2] = pt(d % 30 === 0 ? 300 : 295, d);
                      return `M${x1} ${y1}L${x2} ${y2}`;
                    }).join("")}
                  />
                  {ticks.map(({ l, an }) => {
                    const [x1, y1] = pt(244, an), [x2, y2] = pt(l.state === "now" ? 276 : l.lab ? 266 : 258, an);
                    return (
                      <line
                        key={l.key}
                        className={`tick ${l.state}${l.lab ? " lab" : ""}${l.state !== "ahead" ? " glw" : ""}`}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                      />
                    );
                  })}
                </g>

                <g className="ring-b" role="radiogroup" aria-label="Blocks" onKeyDown={(e) => onRingKey(e, "b")}>
                  {blocks.map((b, i) => {
                    const [a0, a1] = blockArcs[i], mid = (a0 + a1) / 2;
                    const [lx, ly] = pt(318, mid);
                    const c = Math.cos(rad(mid)), s = Math.sin(rad(mid));
                    const anchor = Math.abs(c) < 0.25 ? "middle" : c > 0 ? "start" : "end";
                    const dy = s > 0.5 ? 14 : s < -0.5 ? -14 : 0;
                    return (
                      <g key={b.id} {...ringProps("b", i, i === sel.b, `${b.title}, ${b.done} of ${b.total} lessons done`)}>
                        <path className="hit" strokeWidth="44" d={arc(256, a0, a1)} />
                        <path className="barc" d={arc(238, a0, a1)} />
                        <path className="hl" d={arc(238, a0, a1)} />
                        <path className="fr" d={arc(283, a0, a1)} />
                        <text className="bl" x={lx} y={+(ly + dy).toFixed(1)} textAnchor={anchor} aria-hidden="true">
                          {ringLabel(b.title)}
                          <tspan className="bv" x={lx} dy="21">
                            {b.done}/{b.total}
                          </tspan>
                        </text>
                      </g>
                    );
                  })}
                </g>

                <g className="ring-m" role="radiogroup" aria-label={`Modules in ${block.title}`} onKeyDown={(e) => onRingKey(e, "m")}>
                  <g key={block.id} className="swap">
                    {block.modules.map((m, i) => {
                      const [a0, a1, sp] = modArcs[i];
                      const [lx, ly] = pt(214, a0 + sp / 2);
                      return (
                        <g
                          key={m.id}
                          {...ringProps("m", i, i === sel.m, `${m.code} ${m.title}, ${m.done} of ${m.lessons.length} done`)}
                          data-nolab={m.lessons.some((l) => l.lab) ? undefined : ""}
                        >
                          <path className="hit" strokeWidth="34" d={arc(186, a0, a1)} />
                          <path className="mbg" d={arc(186, a0, a1)} />
                          {m.done > 0 && <path className="mfg glw" d={arc(186, a0, a0 + ((sp - 0.01) * m.done) / m.lessons.length)} />}
                          <path className="hl" d={arc(198, a0, a1)} />
                          <path className="fr" d={arc(203, a0, a1)} />
                          <text className="mlab" x={lx} y={+(ly + 5).toFixed(1)} textAnchor="middle" aria-hidden="true">
                            {m.code}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </g>

                <g className="ring-l" role="radiogroup" aria-label={`Lessons in ${mod.code}`} onKeyDown={(e) => onRingKey(e, "l")}>
                  <g key={mod.id} className="swap">
                    {mod.lessons.map((l, i) => {
                      const [a0, a1] = lesArcs[i];
                      return (
                        <g
                          key={l.key}
                          {...ringProps("l", i, i === sel.l, `${l.code} ${l.title}, ${STATE_WORD[l.state].toLowerCase()}${l.lab ? ", agent lab" : ""}`)}
                          data-lab={l.lab ? "" : undefined}
                        >
                          <path className="hit" strokeWidth="30" d={arc(130, a0, a1)} />
                          <path className={`lseg ${l.state}${l.state !== "ahead" ? " glw" : ""}`} d={arc(130, a0, a1)} />
                          {l.state === "ahead" && (
                            <>
                              <path className="lout" d={arc(136, a0, a1)} />
                              <path className="lout" d={arc(124, a0, a1)} />
                            </>
                          )}
                          <path className="hl" d={arc(143, a0, a1)} />
                          <path className="fr" d={arc(147, a0, a1)} />
                          {l.lab && <path className="ldia" transform={`translate(${pt(152, (a0 + a1) / 2).join(" ")})`} d="M0 -4L4 0L0 4L-4 0Z" />}
                        </g>
                      );
                    })}
                  </g>
                </g>

                <g aria-hidden="true">
                  <g className="amb">
                    <g className="rot">
                      <circle cx="300" cy="300" r="160" fill="none" stroke="var(--azure)" strokeWidth="1" strokeDasharray="2 6" opacity=".5" />
                    </g>
                    <g className="rot2">
                      <path d={arc(108, -90, -40)} fill="none" stroke="var(--cyan)" strokeWidth="1.2" opacity=".6" />
                    </g>
                  </g>
                  <circle className="core-bg" cx="300" cy="300" r="100" />
                  <circle cx="300" cy="300" r="100" fill="none" stroke="var(--line)" />
                </g>
              </svg>
              <div className="m-core" aria-hidden="true">
                <span className="cd">{les.code}</span>
                <span className="tt">{les.title}</span>
                <span className="st">{STATE_WORD[les.state]}</span>
              </div>
            </div>
          </div>
          <p className="m-hint">
            <kbd>←</kbd> <kbd>→</kbd> move · <kbd>Enter</kbd> go inward · <kbd>Esc</kbd> go outward
          </p>
        </div>

        <aside className="m-pan hud-ticks m-right" aria-labelledby="m-les-h" data-esc="l" onKeyDown={onEscTo}>
          <p className="k">Lesson</p>
          <h2 id="m-les-h">
            <span className="num m-code">{les.code}</span>
            {les.title}
          </h2>
          <p className={`det-st ${les.state}`}>
            <span aria-hidden="true" className={`glyph size-4 ${STATE_GLYPH[les.state]}`} />
            {STATE_WORD[les.state]}
          </p>
          <dl>
            <dt>Module</dt>
            <dd>
              {mod.code} {mod.title}
            </dd>
            <dt>Time</dt>
            <dd>{les.minutes} min</dd>
            <dt>Agent lab</dt>
            <dd>{les.lab ? <LabTag where={les.lab} /> : "None"}</dd>
            {mod.diag && (
              <>
                <dt>Diagnostic</dt>
                <dd>
                  <DiagChip mark={mod.diag} />
                </dd>
              </>
            )}
          </dl>
          <ChargeLink ref={action} href={les.href} className={buttonClass("primary", "md", "m-act")}>
            {primary} <span className="sr-only">{les.code} {les.title}</span>
            <Icon name="go" />
          </ChargeLink>
          <Link href={mod.href} className={buttonClass("ghost", "sm", "m-act")}>
            Module overview <span className="sr-only">{mod.code} {mod.title}</span>
          </Link>
          <h3>Lessons in {mod.code}</h3>
          <ul className="llist">
            {mod.lessons.map((l, i) => (
              <li key={l.key}>
                <button
                  className="lbtn"
                  type="button"
                  aria-pressed={i === sel.l}
                  data-lab={l.lab ? "" : undefined}
                  onClick={() => pickLesson(i)}
                >
                  <span aria-hidden="true" className={`glyph size-3.5 ${STATE_GLYPH[l.state]} ${l.state}`} />
                  <span className="num">{l.code}</span>
                  <span>
                    {l.title}
                    {l.lab ? " · lab" : ""}
                    <span className="sr-only">, {STATE_WORD[l.state].toLowerCase()}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
