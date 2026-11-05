"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { ExternalLink } from "lucide-react";
import { LANE_IDS, LANES, formatMonth, formatWhen, type Lane, type TimelineEvent } from "./timeline-lanes";

const noSubscribe = () => () => {};
const localToday = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

type Entry = { kind: "event"; event: TimelineEvent } | { kind: "today"; when: string };

/**
 * Vertical timeline (DESIGN §5.5 "mission log" language): months as headings, one list item per
 * event with its date, lane, headline, the sourced claim and a source link. Lane filters are
 * toggle buttons, and a polite status line says what's shown.
 */
export function TimelineView({ title, checked, events }: { title: string; checked: string; events: TimelineEvent[] }) {
  const headingId = useId();
  const [lane, setLane] = useState<Lane | "all">("all");
  const [status, setStatus] = useState("");
  // The server renders as of the date the sources were checked; the browser then uses today,
  // so "Ahead" labels and the Today marker stay right whenever the lesson is read.
  const today = useSyncExternalStore(noSubscribe, localToday, () => checked);

  const shown = lane === "all" ? events : events.filter((e) => e.lane === lane);
  const entries: Entry[] = shown.map((event) => ({ kind: "event", event }));
  const at = entries.findIndex((e) => e.kind === "event" && e.event.when > today);
  entries.splice(at < 0 ? entries.length : at, 0, { kind: "today", when: today });

  const months: { key: string; entries: Entry[] }[] = [];
  for (const e of entries) {
    const key = (e.kind === "event" ? e.event.when : e.when).slice(0, 7);
    const last = months.at(-1);
    if (last?.key === key) last.entries.push(e);
    else months.push({ key, entries: [e] });
  }

  function choose(next: Lane | "all") {
    setLane(next);
    const n = next === "all" ? events.length : events.filter((e) => e.lane === next).length;
    setStatus(`Showing ${n} of ${events.length} events${next === "all" ? "" : `: ${LANES[next].label}`}.`);
  }

  const filters: { id: Lane | "all"; label: string; count: number }[] = [
    { id: "all", label: "All", count: events.length },
    ...LANE_IDS.map((id) => ({ id, label: LANES[id].label, count: events.filter((e) => e.lane === id).length })),
  ];

  return (
    <section aria-labelledby={headingId} className="not-prose my-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
        <h3 id={headingId} className="text-h3">
          {title}
        </h3>
        <p className="text-hud text-fg-secondary">Sources checked {formatWhen(checked)}</p>
      </div>

      <div role="group" aria-label="Filter events by lane" className="mt-4 flex flex-wrap gap-2">
        {filters.map((f) => {
          const pressed = lane === f.id;
          const Icon = f.id === "all" ? null : LANES[f.id].Icon;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => choose(f.id)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-3 text-ui ${
                pressed
                  ? "border-signal bg-signal-soft font-semibold"
                  : "border-input bg-surface-2 hover:bg-surface-3"
              }`}
            >
              {Icon && <Icon aria-hidden className={`size-4 ${LANES[f.id as Lane].text}`} />}
              {f.label}
              <span className="font-mono text-fg-secondary tabular-nums">{f.count}</span>
            </button>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>

      <ol className="mt-6 space-y-6">
        {months.map((m) => (
          <li key={m.key}>
            <h4 className="mb-3 text-hud text-fg-secondary">{formatMonth(m.key)}</h4>
            <ol className="ml-1.5 border-l border-border">
              {m.entries.map((e) =>
                e.kind === "today" ? (
                  <li key="today" className="relative pb-5 pl-6">
                    <span
                      aria-hidden
                      className="absolute -left-[6px] top-1.5 size-[11px] rounded-full bg-signal dark:shadow-glow-signal"
                    />
                    <p className="text-hud text-signal">
                      Today · <time dateTime={e.when}>{formatWhen(e.when)}</time>
                    </p>
                  </li>
                ) : (
                  <EventItem key={e.event.id} event={e.event} ahead={e.event.when > today} />
                ),
              )}
            </ol>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EventItem({ event: e, ahead }: { event: TimelineEvent; ahead: boolean }) {
  const lane = LANES[e.lane];
  return (
    <li className="relative pb-6 pl-6 last:pb-1">
      <span
        aria-hidden
        className={`absolute -left-[6px] top-1.5 size-[11px] rotate-45 border-2 ${lane.border} ${ahead ? "border-dashed bg-background" : "bg-surface-1"}`}
      />
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-hud text-fg-secondary">
        <time dateTime={e.when} className="font-mono">
          {formatWhen(e.when)}
        </time>
        <span className="inline-flex items-center gap-1">
          <lane.Icon aria-hidden className={`size-3.5 ${lane.text}`} />
          {lane.label}
        </span>
        {ahead && <span className="rounded-sm bg-warning-soft px-1.5 text-warning">Ahead</span>}
        {e.press && <span className="text-fg-muted">Press report</span>}
      </p>
      <p className="mt-1 font-semibold leading-snug">{e.title}</p>
      <p className="mt-1 text-ui leading-relaxed text-fg-secondary">{e.claim}</p>
      <a
        href={e.source}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 block w-fit text-ui text-signal underline-offset-[0.2em] hover:underline"
      >
        Source: {e.sourceTitle}
        <ExternalLink aria-hidden className="ml-1 inline size-3.5 align-[-0.125em]" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  );
}
