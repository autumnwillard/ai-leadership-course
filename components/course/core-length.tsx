import { getOutline } from "@/lib/content";
import { isCore } from "@/lib/path";
import { sumTime } from "@/lib/time";
import { TotalTime } from "./lesson-time";

/** "34 lessons, about 11 hours": the core path's size, added up from the lessons on it. */
export async function CoreLength() {
  const core = (await getOutline()).filter(isCore);
  return (
    <>
      {core.length} lessons, about <TotalTime time={sumTime(core.map((l) => l.time))} long />
    </>
  );
}
