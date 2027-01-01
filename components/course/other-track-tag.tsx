import { offTrack, type Track } from "@/lib/path";
import { getTrack } from "@/lib/progress";
import { DeeperTag } from "./deeper-tag";

/** "Optional" on a module or lesson from the track the learner didn't choose. Reads the choice, so render it in <Suspense>. */
export async function OtherTrackTag({ track, as: Tag = "span" }: { track?: Track; as?: "span" | "li" }) {
  if (!track || offTrack(track, await getTrack()) !== "other") return null;
  return (
    <Tag>
      <DeeperTag />
    </Tag>
  );
}
