import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCourse, getOutline } from "@/lib/content";
import { getDiagnosticResult, getLessonProgressMap, getTrack } from "@/lib/progress";
import { CoreLength } from "@/components/course/core-length";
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
        <p>
          The core path is <CoreLength />. Optional lessons come at the end of a module, and nothing is locked.
        </p>
      </header>
      <Suspense fallback={<div className="m-skeleton" role="status" aria-busy="true" aria-label="Loading your progress" />}>
        <Missions />
      </Suspense>
    </div>
  );
}

async function Missions() {
  const [course, outline, track, progress, diagnostic] = await Promise.all([
    getCourse(),
    getOutline(),
    getTrack(),
    getLessonProgressMap(),
    getDiagnosticResult(),
  ]);
  const model = buildMapModel(course, outline, track, progress, diagnostic);
  return (
    <>
      <p className="m-count">
        <span className="num">{model.done}</span> of <span className="num">{model.total}</span> core lessons done
        {model.deeper.done > 0 && (
          <>
            , and <span className="num">{model.deeper.done}</span> of <span className="num">{model.deeper.total}</span> optional ones
          </>
        )}
      </p>
      <TickRail lit={model.done / model.total} className="m-rail" />
      {model.unpicked && !model.chooseTrack && (
        <p className="m-track">
          Your track isn’t in that count yet. <Link href="/#track">Choose your track</Link>
        </p>
      )}
      <PickUp model={model} />
      <BlockNav blocks={model.blocks} />
      <Legend planned={model.planned} />
      <MissionIndex model={model} />
    </>
  );
}
