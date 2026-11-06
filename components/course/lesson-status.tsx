export type Status = "not-started" | "started" | "completed";

// Shape carries the state as well as colour: ring, ring with a dot, ring with a check.
const STATUS = {
  completed: { label: "Completed", cls: "text-teal", icon: "glyph-circle-check" },
  started: { label: "In progress", cls: "text-cyan", icon: "glyph-circle-dot" },
  "not-started": { label: "Not started", cls: "text-dim", icon: "glyph-circle" },
} as const;

/** Lesson status marker. A CSS mask glyph, not lucide-react: /map shows one per lesson (globals.css). */
export function LessonStatus({ status }: { status: Status }) {
  const { label, cls, icon } = STATUS[status];
  return (
    <span className={`${cls} flex`} title={label}>
      <span aria-hidden className={`glyph size-4 ${icon}`} />
      <span className="sr-only">{label}</span>
    </span>
  );
}
