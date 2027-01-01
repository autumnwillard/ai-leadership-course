import { Suspense } from "react";
import { getOutline } from "@/lib/content";
import { corePath, forTrack, trackUnpicked, type TrackChoice } from "@/lib/path";
import { getTrack } from "@/lib/progress";
import { sumTime } from "@/lib/time";
import { TotalTime } from "./lesson-time";

/** "34 lessons, about 11 hours": the size of this learner's core path, added up from the lessons on it. */
export const CoreLength = () => (
  // The fallback holds the line's space until the track choice is read.
  <Suspense fallback={<span aria-hidden className="invisible"><Length track={null} /></span>}>
    <ChosenLength />
  </Suspense>
);

const ChosenLength = async () => <Length track={await getTrack()} />;

async function Length({ track }: { track: TrackChoice | null }) {
  const lessons = forTrack(await getOutline(), track);
  const core = corePath(lessons);
  return (
    <>
      {core.length} lessons, about <TotalTime time={sumTime(core.map((l) => l.time))} long />
      {trackUnpicked(lessons) && ", plus the track you choose"}
    </>
  );
}
