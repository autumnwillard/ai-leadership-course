import { CheckCircle2, Circle, CircleDot } from "lucide-react";

export type Status = "not-started" | "started" | "completed";

export function LessonStatus({ status }: { status: Status }) {
  if (status === "completed")
    return (
      <span className="text-success" title="Completed">
        <CheckCircle2 aria-hidden className="size-4" />
        <span className="sr-only">Completed</span>
      </span>
    );
  if (status === "started")
    return (
      <span className="text-signal" title="In progress">
        <CircleDot aria-hidden className="size-4" />
        <span className="sr-only">In progress</span>
      </span>
    );
  return (
    <span className="text-mastery-0" title="Not started">
      <Circle aria-hidden className="size-4" />
      <span className="sr-only">Not started</span>
    </span>
  );
}
