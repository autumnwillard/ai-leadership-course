import { Suspense } from "react";
import type { Metadata } from "next";
import { getCourse } from "@/lib/content";
import { getMasteryMap } from "@/lib/progress";
import { getReviewQueue, getReviewSummary } from "@/lib/review";
import { formatDueIn } from "@/lib/srs";
import { ReviewSession } from "@/components/review/review-session";
import "@/components/review/review.css";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPage() {
  return (
    <Suspense fallback={<div aria-hidden className="rv rv-card min-h-80" />}>
      <Review />
    </Suspense>
  );
}

async function Review() {
  const [items, summary, mastery, course] = await Promise.all([
    getReviewQueue(),
    getReviewSummary(),
    getMasteryMap(),
    getCourse(),
  ]);
  // Every objective, not just this session's: after each grade the page re-renders with a
  // shorter queue, while the session (client state) still needs mastery for the cards it showed.
  const objectives = Object.fromEntries(
    Object.values(course.moduleMap).flatMap((m) =>
      m.objectives.map((o) => [
        o.id,
        { text: o.text, level: mastery[o.id]?.level ?? 0, checkDue: mastery[o.id]?.checkDue ?? false },
      ]),
    ),
  );

  // Always the same component, so a re-render after grading keeps the session's state.
  return (
    <ReviewSession
      items={items}
      objectives={objectives}
      eligible={summary.eligible}
      nextDue={summary.nextDue ? formatDueIn(summary.nextDue) : null}
    />
  );
}
