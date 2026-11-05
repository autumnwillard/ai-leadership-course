import type { ReactNode } from "react";

/**
 * HUD panel (DESIGN.md §4.2): a 1px --line frame on --hull with an uppercase cyan title.
 * `emphasis` adds corner ticks: the one "thing to act on" in a view. Server component.
 */
export function Panel({
  label,
  meta,
  emphasis = false,
  as: Tag = "section",
  headingLevel = 2,
  className = "",
  children,
}: {
  label?: string;
  meta?: ReactNode;
  emphasis?: boolean;
  as?: "section" | "div" | "article" | "aside";
  headingLevel?: 2 | 3;
  className?: string;
  children: ReactNode;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <Tag className={`hud-panel ${emphasis ? "hud-ticks" : ""} ${className}`}>
      {(label || meta) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line-2 pb-3">
          {label && <H className="hud-title">{label}</H>}
          {meta && <span className="text-caption text-dim">{meta}</span>}
        </div>
      )}
      {children}
    </Tag>
  );
}

/** A frame with corner ticks and optional grid texture, for HUD stages and diagrams. */
export function HudFrame({
  grid = false,
  ticks = true,
  className = "",
  children,
}: {
  grid?: boolean;
  ticks?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative border border-line-2 ${ticks ? "hud-ticks" : ""} ${grid ? "hud-grid" : ""} ${className}`}>{children}</div>
  );
}

/** A decorative ticked rail (the split between a hero and its deck). */
export function TickRail({ lit = 0.14, className = "" }: { lit?: number; className?: string }) {
  return (
    <svg className={`block h-[18px] w-full ${className}`} aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1000 18">
      <path d={`M0 1H1000${Array.from({ length: 41 }, (_, i) => `M${i * 25} 1v${i % 5 ? 4 : 9}`).join("")}`} stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" fill="none" />
      <path d={`M0 1H${Math.round(lit * 1000)}`} stroke="var(--cyan)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
