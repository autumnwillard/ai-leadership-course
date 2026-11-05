export type Status = "not-started" | "started" | "completed";

const STATUS = {
  completed: { label: "Completed", cls: "text-success", icon: "glyph-circle-check" },
  started: { label: "In progress", cls: "text-signal", icon: "glyph-circle-dot" },
  "not-started": { label: "Not started", cls: "text-mastery-0", icon: "glyph-circle" },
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
