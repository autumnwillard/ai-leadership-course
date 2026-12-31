import { Suspense } from "react";
import type { Metadata } from "next";
import { getCourse, getOutline } from "@/lib/content";
import { getDiagnosticResult, getLessonProgressMap } from "@/lib/progress";
import { TickRail } from "@/components/ui/panel";
import { buildMapModel } from "@/components/map/model";
import { BlockNav, Legend, MissionIndex, PickUp } from "@/components/map/mission-index";
import "@/components/map/map.css";

export const metadata: Metadata = { title: "Missions" };

/**
 * Missions (DESIGN.md §5.6): the whole course as one list, with the lesson to pick up on top.
 * One Suspense boundary over one progress read and the diagnostic result; the fallback is a
 * single sized box, not a second copy of the list (docs/perf-analysis.md).
 */
export default function MapPage() {
  return (
    <div className="map">
      <header className="m-head">
        <h1>Missions</h1>
        <p>Every lesson in the course, in the order we recommend. Nothing is locked.</p>
      </header>
      <Suspense fallback={<div className="m-skeleton" role="status" aria-busy="true" aria-label="Loading your progress" />}>
        <Missions />
      </Suspense>
    </div>
  );
}

async function Missions() {
  const [course, outline, progress, diagnostic] = await Promise.all([getCourse(), getOutline(), getLessonProgressMap(), getDiagnosticResult()]);
  const model = buildMapModel(course, outline, progress, diagnostic);
  return (
    <>
      <p className="m-count">
        <span className="num">{model.done}</span> of <span className="num">{model.total}</span> lessons done
      </p>
      <TickRail lit={model.done / model.total} className="m-rail" />
      <PickUp model={model} />
      <BlockNav blocks={model.blocks} />
      <Legend planned={model.planned} />
      <MissionIndex model={model} />
    </>
  );
}
