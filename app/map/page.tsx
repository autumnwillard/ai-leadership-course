import { Suspense } from "react";
import type { Metadata } from "next";
import { getCourse } from "@/lib/content";
import { getDiagnosticResult, getLessonProgressMap } from "@/lib/progress";
import { TickRail } from "@/components/ui/panel";
import { buildMapModel } from "@/components/map/model";
import { HoloRing } from "@/components/map/holo-ring";
import { MissionIndex } from "@/components/map/mission-index";
import "@/components/map/map.css";

export const metadata: Metadata = { title: "Course map" };

/**
 * The course map (DESIGN.md §5.6): the holo-ring with its list-twin panels, then the mission
 * index. One Suspense boundary over one progress read and the diagnostic result; the fallback
 * is a single sized box, not a second copy of the lists (docs/perf-analysis.md).
 */
export default async function MapPage() {
  const course = await getCourse();
  return (
    <div className="map">
      <header className="m-head">
        <h1>Course map</h1>
        <p>{course.tagline} Nothing is locked; the order is a recommendation.</p>
      </header>
      <Suspense fallback={<div className="m-skeleton" aria-busy="true" aria-label="Loading your progress" />}>
        <MapStage />
      </Suspense>
    </div>
  );
}

async function MapStage() {
  const [course, progress, diagnostic] = await Promise.all([getCourse(), getLessonProgressMap(), getDiagnosticResult()]);
  const model = buildMapModel(course, progress, diagnostic);
  return (
    <>
      <p className="m-count">
        <span className="num">{model.done}</span> of {model.total} lessons done
      </p>
      <TickRail lit={model.total ? model.done / model.total : 0} className="m-rail" />
      <HoloRing model={model} />
      <MissionIndex model={model} />
    </>
  );
}
