import type { ReactNode } from "react";

/** Dashboard/console panel (DESIGN §5.2): chamfered card with a HUD header row. */
export function Panel({
  label,
  meta,
  emphasis = false,
  className = "",
  children,
}: {
  label?: string;
  meta?: ReactNode;
  /** The one "thing to act on" in a view: brackets + glow. */
  emphasis?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`chamfer p-6 ${emphasis ? "chamfer-lg hud-brackets [--chamfer-edge:var(--signal)] dark:shadow-glow-signal" : ""} ${className}`}
    >
      {(label || meta) && (
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-border pb-3">
          {label && <h2 className="font-sans text-hud font-medium text-fg-secondary">{label}</h2>}
          {meta && <span className="text-hud text-fg-secondary">{meta}</span>}
        </div>
      )}
      {children}
    </section>
  );
}
