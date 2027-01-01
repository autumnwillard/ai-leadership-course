"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { HomeModel } from "@/lib/home";
import { motionOK } from "@/lib/prefs";
import { sfx } from "@/lib/sound";
import type { Highlight, HoloApi, HoloData, Palette } from "./render";
import type * as CardModule from "./lesson-card";

const MONO = '"Kode Mono Variable", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

/** The night CSS tokens the renderer draws with (DESIGN.md §5.3), normalised to hex. Read once, on mount. */
const TOKENS: Record<keyof Palette, string> = {
  bg: "--void",
  bg2: "--hull",
  fg: "--fg",
  dim: "--dim",
  line: "--edge",
  lit: "--teal",
  now: "--cyan",
  lab: "--azure",
  due: "--amber",
  accent: "--azure",
};

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const norm = document.createElement("canvas").getContext("2d")!;
  const out = {} as Palette;
  for (const k of Object.keys(TOKENS) as (keyof Palette)[]) {
    norm.fillStyle = "#888888";
    norm.fillStyle = cs.getPropertyValue(TOKENS[k]).trim() || "#888888";
    out[k] = String(norm.fillStyle); // opaque colours come back as #rrggbb
  }
  return out;
}

/**
 * What each menu item (`data-hl`) lights, and the `data-highlight` name tests read. Key sets
 * that match nothing (no reviews due, say) dim the whole brain gently instead.
 */
function resolveHighlight(hl: string | undefined, brain: HomeModel["brain"]): { name: string; value: Highlight } {
  const block = (id: string | null) => {
    const i = id ? brain.blockIds.indexOf(id) : -1;
    return i >= 0 ? { name: id!, value: { block: i } } : { name: "all", value: null };
  };
  const keys = (name: string, list: string[]) => (list.length ? { name, value: { keys: new Set(list) } } : { name: "dim", value: "dim" as const });
  switch (hl) {
    case "continue":
      return block(brain.currentBlock);
    case "progress":
      return block(brain.focusBlock);
    case "missions": {
      const done = new Set(brain.done);
      return keys("missions", brain.lessons.filter((l) => l.written && !done.has(l.key)).map((l) => l.key));
    }
    case "labs":
      return keys("labs", brain.lessons.filter((l) => l.written && l.lab).map((l) => l.key));
    case "review":
      return keys("review", brain.due);
    case "answers":
      return keys("answers", brain.answered);
    case "codex":
      return keys("codex", brain.terms);
    default:
      return { name: "all", value: null };
  }
}

/**
 * The home backdrop: the course as a rotating holographic point-cloud brain (DESIGN.md §5.3).
 * Lessons are anchors spread evenly over the cortex in course order; done lessons light their
 * patch, the current lesson flares with a callout, labs are diamonds, due reviews get amber marks.
 *
 * The wrapper (role="img" with a text summary) and a CSS placeholder render on the server; the
 * renderer (`./render`) loads lazily after the boot sequence and draws into a canvas. The menu
 * sets `data-hl` on this element; it maps to a highlight (`resolveHighlight`), mirrored as
 * `data-highlight`.
 *
 * Clicking a node locks on to it and opens its lesson card (`./lesson-card`, loaded with the
 * renderer). The card, the "Explore lessons" button that opens it from the keyboard and the live
 * region sit beside the wrapper, not in it: everything inside a role="img" is presentational.
 */
export function HoloBrain({ brain, id }: { brain: HomeModel["brain"]; id: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<HoloApi | null>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const exploreRef = useRef<HTMLButtonElement>(null);

  // The open lesson. `opened` counts openings (not steps), each of which moves focus into the card.
  const [sel, setSel] = useState<string | null>(null);
  const [opened, setOpened] = useState(0);
  const [said, setSaid] = useState("");
  const [card, setCard] = useState<typeof CardModule | null>(null);
  const wantRef = useRef<string | null>(null); // opened from the keyboard before the renderer loaded

  const { lessons, done, current, due, progress } = brain;
  const data = useMemo<HoloData>(
    () => ({ lessons, done: new Set(done), current, due: new Set(due), progress }),
    [lessons, done, current, due, progress],
  );
  const dataRef = useRef(data);
  const brainRef = useRef(brain);

  const cur = brain.lessons.find((l) => l.key === brain.current);
  const n = brain.lessons.length;
  const written = brain.lessons.filter((l) => l.written).length;
  const label = [
    `Course network shaped like a brain: ${n} lessons, ${written < n ? `${written} of them written so far, ` : ""}${brain.done.length} done.`,
    cur ? `Current lesson ${cur.code} ${cur.title}.` : brain.done.length ? "Every core lesson is done." : "",
    brain.due.length ? `${brain.due.length} ${brain.due.length === 1 ? "lesson has" : "lessons have"} review cards due.` : "No reviews due.",
    "Agent-lab lessons are diamonds.",
  ]
    .filter(Boolean)
    .join(" ");

  // New data from the server (after a progress change): relight without remounting.
  // New data from the server can change what a highlight covers (Missions, Review), so re-resolve it.
  useEffect(() => {
    dataRef.current = data;
    brainRef.current = brain;
    const wrap = wrapRef.current!;
    const { name, value } = resolveHighlight(wrap.dataset.hl, brain);
    wrap.dataset.highlight = name;
    apiRef.current?.setData(data);
    apiRef.current?.setView({ highlight: value });
  }, [data, brain]);

  const open = useCallback((key: string, face: boolean) => {
    wantRef.current = key;
    apiRef.current?.select(key, face);
    if (tipRef.current) tipRef.current.hidden = true;
    setSel(key);
    setOpened((n) => n + 1);
    setSaid("");
    sfx.tick();
  }, []);

  /** Closes the card. Focus returns to "Explore lessons" unless it has moved elsewhere on the page. */
  const close = useCallback(() => {
    const at = document.activeElement;
    if (!at || at === document.body || uiRef.current?.contains(at)) exploreRef.current?.focus({ preventScroll: true });
    wantRef.current = null;
    apiRef.current?.select(null);
    setSel(null);
    setSaid("");
  }, []);

  const step = (by: 1 | -1) => {
    const i = lessons.findIndex((l) => l.key === sel);
    const to = lessons[(i + by + lessons.length) % lessons.length];
    apiRef.current?.select(to.key, true);
    setSel(to.key);
    if (card) setSaid(`${to.code} ${to.title}, ${card.stateWord(to)}`);
    sfx.tick();
  };

  const index = card && sel ? lessons.findIndex((l) => l.key === sel) : -1;
  const shown = index >= 0;

  // Tell the renderer how big the card is and where it may go; it places it and draws the line.
  useLayoutEffect(() => {
    const el = cardRef.current, ui = uiRef.current, host = hostRef.current;
    if (!shown || !el || !ui || !host) return;
    const measure = () => {
      const h = host.getBoundingClientRect(), a = ui.getBoundingClientRect();
      const x = a.left - h.left, y = a.top - h.top;
      if (getComputedStyle(ui).getPropertyValue("--dock").trim()) {
        el.style.transform = "";
        const c = el.getBoundingClientRect();
        apiRef.current?.setCard({ docked: { x: c.left - h.left, y: c.top - h.top, w: c.width, h: c.height } });
      } else apiRef.current?.setCard({ size: { w: el.offsetWidth, h: el.offsetHeight }, area: { x, y, w: a.width, h: a.height } });
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const t of [el, ui, host]) ro.observe(t);
    return () => {
      ro.disconnect();
      apiRef.current?.setCard(null);
    };
  }, [shown]);

  useEffect(() => {
    if (!shown || !opened) return;
    cardRef.current?.focus({ preventScroll: true });
    cardRef.current?.scrollIntoView({ block: "nearest", behavior: motionOK() ? "smooth" : "auto" });
  }, [shown, opened]);

  // Esc closes the card from anywhere on the page, except inside another dialog.
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      const other = (e.target as Element | null)?.closest?.("dialog, [role=dialog]");
      if (other && other !== cardRef.current) return;
      e.preventDefault();
      close();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [shown, close]);

  useEffect(() => {
    const wrap = wrapRef.current!, host = hostRef.current!, tip = tipRef.current!;
    const html = document.documentElement;
    let api: HoloApi | null = null;
    let disposed = false, loading = false, raf = 0, last = 0, inView = true;

    const mono = () => getComputedStyle(html).getPropertyValue("--font-mono").trim() || MONO;
    const highlight = () => {
      const { name, value } = resolveHighlight(wrap.dataset.hl, brainRef.current);
      wrap.dataset.highlight = name;
      return value;
    };

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      api!.frame(t, last ? t - last : 16);
      last = t;
    };
    /** Runs the loop only while motion is allowed, the tab is visible and the canvas is on screen. */
    const sync = () => {
      const motion = motionOK();
      wrap.dataset.motion = motion ? "live" : "still";
      if (!api) return;
      const run = motion && !document.hidden && inView;
      if (run && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    // Mount after the boot sequence, so building the geometry doesn't stall its animation.
    const load = async () => {
      if (loading || html.classList.contains("boot-pending")) return;
      loading = true;
      const [{ mountHolo }, cardModule] = await Promise.all([import("./render"), import("./lesson-card")]);
      if (disposed) return;
      api = apiRef.current = mountHolo(
        host,
        dataRef.current,
        { palette: readPalette(), motion: motionOK(), highlight: highlight(), mono: mono() },
        {
          onPick: (a) => (a ? open(a.key, false) : wantRef.current && close()),
          onLost: close,
          onPlace: (x, y) => {
            const el = cardRef.current, ui = uiRef.current;
            if (!el || !ui) return;
            el.style.transform = `translate(${x - (ui.offsetLeft - wrap.offsetLeft)}px, ${y - (ui.offsetTop - wrap.offsetTop)}px)`;
            el.dataset.placed = "";
          },
        },
      );
      // For tests: where each node is on the canvas right now.
      Object.assign(host, { holoNodes: api.nodes });
      if (wantRef.current) api.select(wantRef.current, true);
      setCard(cardModule);
      wrap.dataset.ready = "";
      sync();
    };

    // <html> changes: the boot sequence ending (mount then) and the Motion setting.
    const htmlObs = new MutationObserver(() => {
      if (!api) return void load();
      api.setView({ motion: motionOK() });
      sync();
    });
    htmlObs.observe(html, { attributes: true, attributeFilter: ["class", "data-motion"] });

    const hlObs = new MutationObserver(() => api?.setView({ highlight: highlight() }) ?? highlight());
    hlObs.observe(wrap, { attributes: true, attributeFilter: ["data-hl"] });
    highlight();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      api?.setView({ motion: motionOK() });
      sync();
    };
    mq.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", sync);

    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    });
    io.observe(wrap);
    const ro = new ResizeObserver(([e]) => api?.resize(e.contentRect.width, e.contentRect.height));
    ro.observe(host);

    // Hover on pointer devices: ring the node under the cursor and name it.
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || !api) return;
      const r = host.getBoundingClientRect();
      const a = api.hit(e.clientX - r.left, e.clientY - r.top);
      api.hover(a?.key ?? null);
      if (!a || a.key === wantRef.current) return void (tip.hidden = true);
      tip.textContent = `${a.code} ${a.title}`;
      tip.style.transform = `translate(${Math.round(a.sx + 12)}px, ${Math.round(a.sy - 30)}px)`;
      tip.hidden = false;
    };
    const hideTip = () => (tip.hidden = true);
    const onLeave = () => {
      hideTip();
      api?.hover(null);
    };
    host.addEventListener("pointermove", onHover);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", hideTip);

    sync();
    load();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      htmlObs.disconnect();
      hlObs.disconnect();
      io.disconnect();
      ro.disconnect();
      mq.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", sync);
      host.removeEventListener("pointermove", onHover);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", hideTip);
      api?.destroy();
      apiRef.current = null;
      delete wrap.dataset.ready;
      wantRef.current = null;
      setSel(null); // leaving the page closes the card
    };
  }, [open, close]);

  return (
    <>
      <div id={id} ref={wrapRef} className="holo boot-fade" role="img" aria-label={label} data-hl="continue">
        <div className="holo-fallback" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="holo-host" ref={hostRef} />
        <div className="holo-tip" ref={tipRef} aria-hidden="true" hidden />
      </div>
      <div className="holo-ui" ref={uiRef}>
        <button
          type="button"
          ref={exploreRef}
          className="holo-explore btn btn-sm"
          aria-haspopup="dialog"
          onClick={() => open(brain.current ?? lessons[0].key, true)}
        >
          Explore lessons
        </button>
        {shown && card && (
          <card.LessonCard
            ref={cardRef}
            lesson={lessons[index]}
            due={due.includes(lessons[index].key)}
            position={index + 1}
            total={lessons.length}
            onStep={step}
            onClose={close}
          />
        )}
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>
    </>
  );
}
