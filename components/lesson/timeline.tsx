import { eventDateOf, getFacts } from "@/lib/facts";
import { LANES, type Lane, type TimelineEvent } from "./timeline-lanes";
import { TimelineView } from "./timeline-view";

export type TimelineItem = {
  /** A fact id from content/data/facts.yaml. The claim, date and source come from there. */
  fact: string;
  lane: Lane;
  /** A short headline for skimming. Keep numbers and dates in the fact, not here. */
  title: string;
};

/**
 * `<Timeline title="…" items={[{ fact, lane, title }]} />` in MDX: a dated, sourced timeline built
 * only from verified facts. Unknown ids, unknown lanes and `secondary`-confidence facts throw,
 * failing the page in dev and the build, so nothing unverified is stated as fact.
 */
export async function Timeline({ title, items }: { title: string; items: TimelineItem[] }) {
  const facts = new Map((await getFacts()).map((f) => [f.id, f]));
  const events: TimelineEvent[] = items.map((item) => {
    const f = facts.get(item.fact);
    if (!f) throw new Error(`<Timeline>: unknown fact id "${item.fact}"`);
    if (f.confidence === "secondary") {
      throw new Error(`<Timeline>: fact "${f.id}" is secondary-confidence and can't be stated as fact`);
    }
    if (!(item.lane in LANES)) throw new Error(`<Timeline>: unknown lane "${item.lane}" for "${f.id}"`);
    return {
      id: f.id,
      lane: item.lane,
      title: item.title,
      claim: f.claim,
      when: eventDateOf(f),
      source: f.source,
      sourceTitle: f.sourceTitle,
      press: f.confidence === "press",
    };
  });
  events.sort((a, b) => a.when.localeCompare(b.when));
  // The latest date any of these facts was checked against its source.
  const checked = items.map((i) => facts.get(i.fact)!.checked).reduce((a, b) => (b > a ? b : a), "");
  return <TimelineView title={title} checked={checked} events={events} />;
}
