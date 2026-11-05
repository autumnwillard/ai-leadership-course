import type { CSSProperties } from "react";
import type { HomeModel } from "@/lib/home";
import type { RegionId } from "@/lib/brain-layout";

/**
 * The home backdrop: the course as a neural network shaped like a brain (DESIGN.md §5.3).
 * Server-rendered SVG from a deterministic layout (lib/brain-layout.ts); the only client
 * involvement is the menu setting `data-hl`, which CSS turns into a lit region.
 *
 * Cheap to render: the silhouette, fissures and each edge class are single paths, so the SVG is
 * about one element per lesson plus a few dozen.
 */

/** Region labels on small screens: two rows above and below the brain, larger. */
const MOBILE_LABEL: Record<RegionId, [number, number]> = {
  frontal: [196, -14],
  motor: [410, -14],
  parietal: [554, -14],
  occipital: [1000, -14],
  temporal: [380, 712],
  cerebellum: [1000, 712],
};

const VIEWBOX = "0 -56 1060 784";

export function BrainNetwork({ brain, blocks, id }: { brain: HomeModel["brain"]; blocks: HomeModel["blocks"]; id: string }) {
  const { layout, current, currentBlock, focusModule } = brain;
  const done = new Set(brain.done);
  const due = new Set(brain.due);
  const terms = new Set(brain.terms);
  const cur = layout.nodes.find((n) => n.key === current);

  const edges = { done: "", ahead: "", module: "", tract: "" };
  for (const e of layout.edges) {
    if (e.kind === "chain") edges[done.has(e.a) && done.has(e.b) ? "done" : "ahead"] += e.d;
    else edges[e.kind] += e.d;
  }

  const cls = (n: (typeof layout.nodes)[number]) =>
    [
      "nd",
      `b-${n.block}`,
      n.lab && "lab",
      due.has(n.key) && "due",
      terms.has(n.key) && "term",
      n.module === focusModule && "focus",
      n.block === currentBlock && "cur-b",
      done.has(n.key) ? "done" : n.key === current ? "now" : "ahead",
    ]
      .filter(Boolean)
      .join(" ");

  const shape = (n: (typeof layout.nodes)[number]) =>
    n.lab ? (
      <path key={n.key} className={cls(n)} d={`M${n.x} ${n.y - 8}L${n.x + 8} ${n.y}L${n.x} ${n.y + 8}L${n.x - 8} ${n.y}Z`} />
    ) : (
      <circle key={n.key} className={cls(n)} cx={n.x} cy={n.y} r="6" />
    );

  // One due triangle per module, on its first due lesson: a chain of due lessons stays readable.
  const dueModules = new Set<string>();
  const dueMarks = layout.nodes
    .filter((n) => due.has(n.key) && !dueModules.has(n.module) && dueModules.add(n.module))
    .map((n) => `M${n.x + 11} ${n.y - 21}l8 13h-16z`)
    .join("");

  const blockStat = new Map(blocks.map((b) => [b.id, b]));
  const summary = [
    `Course network shaped like a brain: ${layout.nodes.length} lessons as nodes in ${layout.regions.length} regions.`,
    layout.regions
      .map((r) => {
        const b = blockStat.get(r.block);
        return `${r.title}: ${b ? `${b.done} of ${b.total} done` : ""}`;
      })
      .join("; ") + ".",
    cur ? `Current lesson ${cur.code}.` : "",
    due.size ? `${due.size} ${due.size === 1 ? "lesson has" : "lessons have"} review cards due.` : "",
    "Agent-lab lessons are diamonds.",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg id={id} className="brain boot-fade" viewBox={VIEWBOX} role="img" aria-labelledby={`${id}-t`} data-hl="continue">
      <title id={`${id}-t`}>{summary}</title>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="var(--cyan)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--cyan)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g aria-hidden="true">
        {layout.regions.map((r) => (
          <ellipse
            key={r.block}
            className={`rg b-${r.block}${r.block === currentBlock ? " cur-b" : ""}${layout.nodes.some((n) => n.block === r.block && n.module === focusModule) ? " focus" : ""}`}
            cx={r.glow.cx}
            cy={r.glow.cy}
            rx={r.glow.rx}
            ry={r.glow.ry}
            fill={`url(#${id}-glow)`}
          />
        ))}
        <path className="cl" d={layout.contourLinks} />
        <path className="cd" d={layout.contourDots} />
        <path className="su" d={layout.sulci} />
        <path className="ed tract" d={edges.tract} />
        <path className="ed module" d={edges.module} />
        <path className="ed" d={edges.ahead} />
        <path className="ed done" d={edges.done} />
        <g className="nodes">{layout.nodes.filter((n) => !done.has(n.key) && n.key !== current).map(shape)}</g>
        <g className="nodes lit">{layout.nodes.filter((n) => done.has(n.key)).map(shape)}</g>
        {dueMarks && <path className="due-m" d={dueMarks} />}
        {cur && (
          <g className="cur">
            <g className="amb">
              <circle className="pulse" cx={cur.x} cy={cur.y} r="8" />
              <circle className="pulse p2" cx={cur.x} cy={cur.y} r="8" />
            </g>
            <g className="lit">
              {shape(cur)}
              <path
                className="lock"
                d={`M${cur.x - 18} ${cur.y - 9}v-9h9M${cur.x + 18} ${cur.y - 9}v-9h-9M${cur.x - 18} ${cur.y + 9}v9h9M${cur.x + 18} ${cur.y + 9}v9h-9`}
              />
            </g>
            <text className="cur-code" x={cur.x + 26} y={cur.y + 7}>
              {cur.code}
            </text>
          </g>
        )}
        {layout.regions.map((r) => {
          const [mx, my] = MOBILE_LABEL[r.region];
          return (
            <text
              key={r.block}
              className={`rl b-${r.block}${r.block === currentBlock ? " cur-b" : ""}`}
              x={r.label.x}
              y={r.label.y}
              textAnchor={r.label.anchor}
              style={{ "--mx": `${mx - r.label.x}px`, "--my": `${my - r.label.y}px` } as CSSProperties}
            >
              {r.title.toUpperCase()}
            </text>
          );
        })}
        <g className="amb">
          <line className="sweep" x1="90" y1="20" x2="90" y2="680" />
        </g>
      </g>
    </svg>
  );
}
