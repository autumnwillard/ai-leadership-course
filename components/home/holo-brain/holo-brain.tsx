"use client";

import { useEffect, useMemo, useRef } from "react";
import type { HomeModel } from "@/lib/home";
import { motionOK } from "@/lib/prefs";
import type { Highlight, HoloApi, HoloData, Palette } from "./render";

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
      return keys("missions", brain.lessons.filter((l) => !done.has(l.key)).map((l) => l.key));
    }
    case "labs":
      return keys("labs", brain.lessons.filter((l) => l.lab).map((l) => l.key));
    case "review":
      return keys("review", brain.due);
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
 */
export function HoloBrain({ brain, id }: { brain: HomeModel["brain"]; id: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<HoloApi | null>(null);

  const { lessons, done, current, due } = brain;
  const data = useMemo<HoloData>(
    () => ({ lessons, done: new Set(done), current, due: new Set(due) }),
    [lessons, done, current, due],
  );
  const dataRef = useRef(data);
  const brainRef = useRef(brain);

  const cur = brain.lessons.find((l) => l.key === brain.current);
  const n = brain.lessons.length;
  const label = [
    `Course network shaped like a brain: ${n} lessons, ${brain.done.length} done.`,
    cur ? `Current lesson ${cur.code} ${cur.title}.` : brain.done.length === n ? "Every lesson is done." : "",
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
      const { mountHolo } = await import("./render");
      if (disposed) return;
      api = apiRef.current = mountHolo(host, dataRef.current, {
        palette: readPalette(),
        motion: motionOK(),
        highlight: highlight(),
        mono: mono(),
      });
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

    // Hover tooltip on pointer devices: the lesson under the cursor.
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || !api) return;
      const r = host.getBoundingClientRect();
      const a = api.hit(e.clientX - r.left, e.clientY - r.top);
      if (!a) return void (tip.hidden = true);
      tip.textContent = `${a.code} ${a.title}`;
      tip.style.transform = `translate(${Math.round(a.sx + 12)}px, ${Math.round(a.sy - 30)}px)`;
      tip.hidden = false;
    };
    const hideTip = () => (tip.hidden = true);
    host.addEventListener("pointermove", onHover);
    host.addEventListener("pointerleave", hideTip);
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
      host.removeEventListener("pointerleave", hideTip);
      host.removeEventListener("pointerdown", hideTip);
      api?.destroy();
      apiRef.current = null;
      delete wrap.dataset.ready;
    };
  }, []);

  return (
    <div id={id} ref={wrapRef} className="holo boot-fade" role="img" aria-label={label} data-hl="continue">
      <div className="holo-fallback" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="holo-host" ref={hostRef} />
      <div className="holo-tip" ref={tipRef} aria-hidden="true" hidden />
    </div>
  );
}
