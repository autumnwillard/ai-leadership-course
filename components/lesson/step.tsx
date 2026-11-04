import type { ReactNode } from "react";

/** Marks one revealable step in a lesson. LessonShell splits the MDX body on these. */
export function Step({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
