import { Suspense } from "react";
import { getTrack } from "@/lib/progress";
import { TrackPicker } from "./track-picker";

/** The track question with the saved answer, for U0.2 and Settings. */
export const TrackQuestion = ({ inSettings }: { inSettings?: boolean }) => (
  <Suspense fallback={<div aria-hidden className="min-h-24" />}>
    <SavedTrack inSettings={inSettings} />
  </Suspense>
);

const SavedTrack = async ({ inSettings }: { inSettings?: boolean }) => <TrackPicker track={await getTrack()} inSettings={inSettings} />;
