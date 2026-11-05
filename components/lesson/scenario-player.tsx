"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChartColumn,
  ChevronRight,
  CircleCheck,
  CircleX,
  FileDiff,
  FileText,
  Lightbulb,
  Mail,
  MessageSquareText,
  Receipt,
  RotateCcw,
  Route,
  Signpost,
  Target,
  TriangleExclamationPoint,
} from "lucide-react";
import { finishScenario, saveScenarioProgress } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { paragraphs } from "@/lib/inline";
import {
  describeChange,
  expertPath,
  replay,
  scoreRun,
  type Grade,
  type MeterChange,
  type Scenario,
  type ScenarioArtifact,
  type Step,
} from "@/lib/scenarios-core";
import { InlineText } from "./inline-text";

const GRADE: Record<Grade, { label: string; Icon: typeof CircleCheck; text: string; bar: string }> = {
  good: { label: "Good call", Icon: CircleCheck, text: "text-success", bar: "border-success" },
  ok: { label: "Partly right", Icon: TriangleExclamationPoint, text: "text-warning", bar: "border-warning" },
  poor: { label: "Costly", Icon: CircleX, text: "text-danger", bar: "border-danger" },
};

const RATING = {
  good: { label: "Good ending", Icon: CircleCheck, text: "text-success", bar: "border-success" },
  mixed: { label: "Mixed ending", Icon: TriangleExclamationPoint, text: "text-warning", bar: "border-warning" },
  bad: { label: "Bad ending", Icon: CircleX, text: "text-danger", bar: "border-danger" },
};

const KIND: Record<ScenarioArtifact["kind"], { label: string; Icon: typeof Mail }> = {
  email: { label: "Email", Icon: Mail },
  chat: { label: "Chat", Icon: MessageSquareText },
  dashboard: { label: "Dashboard", Icon: ChartColumn },
  diff: { label: "Diff", Icon: FileDiff },
  quote: { label: "Quote", Icon: Receipt },
  doc: { label: "Document", Icon: FileText },
};

const newRun = () => crypto.randomUUID();

/**
 * The scenario simulator UI. State is the list of choice ids taken; everything else is
 * replayed from it (lib/scenarios.ts). Each commit saves progress; reaching an ending
 * records attempts on the server. Focus moves to each new node's heading, and meter
 * changes are announced in a polite live region.
 */
export function ScenarioPlayer({
  scenario,
  objectives,
  saved,
}: {
  scenario: Scenario;
  /** Objective id → text, for the debrief. */
  objectives: Record<string, string>;
  saved: { run: string; picks: string[] } | null;
}) {
  const [picks, setPicks] = useState<string[]>(() => replay(scenario, saved?.picks ?? []).picks);
  const [selected, setSelected] = useState<string | null>(null);
  const [showExpert, setShowExpert] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [, startTransition] = useTransition();
  const run = useRef<string | null>(saved?.run ?? null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const uid = useId();

  const state = useMemo(() => replay(scenario, picks), [scenario, picks]);
  const score = useMemo(() => (state.ended ? scoreRun(scenario, state.picks) : null), [scenario, state]);
  const expert = useMemo(() => expertPath(scenario), [scenario]);
  const node = scenario.nodes[state.current];
  const last = state.steps.at(-1);

  // Focus follows the learner's actions only, never the first render of a resumed scenario.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    headingRef.current?.focus();
  }, [picks]);

  function commit() {
    const choice = node.choices?.find((c) => c.id === selected);
    if (!choice) return;
    const next = replay(scenario, [...state.picks, choice.id]);
    const changes = next.steps.at(-1)!.changes;
    setAnnouncement(
      [GRADE[choice.grade].label, ...changes.map(describeChange), next.ended ? "Scenario finished" : ""]
        .filter(Boolean)
        .join(". "),
    );
    moveFocus.current = true;
    setPicks(next.picks);
    setSelected(null);
    const input = { scenarioId: scenario.id, run: (run.current ??= newRun()), picks: next.picks };
    startTransition(async () => {
      if (next.ended) await finishScenario(input);
      else await saveScenarioProgress(input);
    });
  }

  function restart() {
    run.current = newRun();
    moveFocus.current = true;
    setPicks([]);
    setSelected(null);
    setShowExpert(false);
    setAnnouncement("Scenario restarted. Meters are back to their starting values.");
    const input = { scenarioId: scenario.id, run: run.current, picks: [] };
    startTransition(() => saveScenarioProgress(input));
  }

  const titleId = `${uid}-title`;
  const expertId = `${uid}-expert`;

  return (
    <section aria-labelledby={titleId} className="not-prose chamfer chamfer-lg my-10 text-body">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border px-5 py-2.5">
        <span className="flex items-center gap-2 text-hud text-signal">
          <Signpost aria-hidden className="size-4" /> Scenario
        </span>
        <span className="ml-auto text-hud text-fg-secondary">
          {state.ended ? "Finished" : `Decision ${state.steps.length + 1}`}
        </span>
      </header>

      <div className="space-y-6 px-5 pb-6 pt-4">
        <div>
          <h3 id={titleId} className="text-h3">
            {scenario.title}
          </h3>
          {scenario.intro && <p className="mt-1 max-w-[65ch] text-fg-secondary">{scenario.intro}</p>}
        </div>

        {scenario.meters.length > 0 && <Meters scenario={scenario} values={state.meters} changes={last?.changes ?? []} />}

        <p role="status" className="sr-only">
          {announcement}
        </p>

        {!state.ended && state.steps.length > 0 && <DecisionLog scenario={scenario} steps={state.steps} />}

        <div key={state.current} className="space-y-5">
          <div>
            {node.from && (
              <p className="mb-1 text-ui text-fg-secondary">
                <span className="text-hud">Incoming</span> · {node.from}
              </p>
            )}
            <h4 ref={headingRef} tabIndex={-1} className="text-h3 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              {node.title}
            </h4>
          </div>

          {last && <Outcome step={last} />}

          <div className="max-w-[65ch] space-y-3 text-prose leading-relaxed">
            {paragraphs(node.situation).map((p, i) => (
              <p key={i}>
                <InlineText>{p}</InlineText>
              </p>
            ))}
          </div>

          {node.artifacts.length > 0 && (
            <div>
              <p className="mb-2 text-hud text-fg-secondary">Inspect · {node.artifacts.length === 1 ? "1 item" : `${node.artifacts.length} items`}</p>
              <div className="space-y-2">
                {node.artifacts.map((a, i) => (
                  <Artifact key={i} artifact={a} />
                ))}
              </div>
            </div>
          )}

          {node.choices && (
            <fieldset>
              <legend className="mb-3 font-semibold">What do you do?</legend>
              <div className="space-y-2">
                {node.choices.map((c, i) => (
                  <label
                    key={c.id}
                    className={`flex min-h-16 cursor-pointer items-start gap-3 rounded-md p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                      selected === c.id ? "border-2 border-signal bg-signal-soft" : "border border-input bg-surface-2 hover:border-fg-muted hover:bg-surface-3"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-${state.current}`}
                      value={c.id}
                      className="sr-only"
                      checked={selected === c.id}
                      onChange={() => setSelected(c.id)}
                    />
                    <span aria-hidden className="font-mono text-fg-secondary">
                      [{"ABCD"[i]}]
                    </span>
                    <span className="flex-1">{c.text}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={commit} disabled={!selected}>
                  Commit decision
                </Button>
              </div>
            </fieldset>
          )}

          {node.ending && score && (
            <Debrief scenario={scenario} objectives={objectives} steps={state.steps} score={score}>
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={restart}>
                  <RotateCcw aria-hidden className="size-4" /> Replay
                </Button>
                <Button
                  variant="secondary"
                  aria-expanded={showExpert}
                  aria-controls={expertId}
                  onClick={() => setShowExpert((v) => !v)}
                >
                  <Route aria-hidden className="size-4" /> {showExpert ? "Hide the expert path" : "Show the expert path"}
                </Button>
              </div>
              <div id={expertId} hidden={!showExpert}>
                {showExpert && <ExpertPath scenario={scenario} steps={expert.steps} endingId={expert.current} />}
              </div>
            </Debrief>
          )}
        </div>
      </div>
    </section>
  );
}

function Meters({ scenario, values, changes }: { scenario: Scenario; values: Record<string, number>; changes: MeterChange[] }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-md border border-border sm:grid-cols-4">
      {scenario.meters.map((m) => {
        const v = values[m.id];
        const pct = ((v - m.min) / (m.max - m.min)) * 100;
        const ch = changes.find((c) => c.id === m.id);
        return (
          <div key={m.id} className="border-border bg-surface-2 p-3 [&:not(:last-child)]:border-r max-sm:[&:nth-child(2)]:border-r-0 max-sm:[&:nth-child(-n+2)]:border-b">
            <dt className="text-hud text-fg-secondary">{m.label}</dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-h3 tabular-nums">{v}</span>
              <span className="text-caption text-fg-muted">/ {m.max}</span>
              {ch && (
                <span className={`flex items-center gap-0.5 text-caption font-semibold ${ch.better ? "text-success" : "text-danger"}`}>
                  {ch.delta > 0 ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />}
                  {ch.delta > 0 ? "+" : "−"}
                  {Math.abs(ch.delta)} {ch.better ? "better" : "worse"}
                </span>
              )}
            </dd>
            <dd aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
              <span className="block h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
            </dd>
            <dd className="mt-1 text-caption text-fg-muted">{m.better === "higher" ? "Higher is better" : "Lower is better"}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function GradeTag({ grade }: { grade: Grade }) {
  const g = GRADE[grade];
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${g.text}`}>
      <g.Icon aria-hidden className="size-4" /> {g.label}
    </span>
  );
}

function Outcome({ step }: { step: Step }) {
  const g = GRADE[step.choice.grade];
  return (
    <div className={`border-l-[3px] pl-4 ${g.bar}`}>
      <p className="text-hud text-fg-secondary">Your last call</p>
      <p className="mt-1 max-w-[65ch] text-ui text-fg-secondary">{step.choice.text}</p>
      <p className="mt-2">
        <GradeTag grade={step.choice.grade} />
      </p>
      <div className="mt-2 max-w-[65ch] rounded-r-md border-l-[3px] border-info bg-info-soft p-3">
        <p className="mb-1 flex items-center gap-2 text-ui font-semibold">
          <Lightbulb aria-hidden className="size-4 text-info" /> Expert rationale
        </p>
        <p className="leading-relaxed">{step.choice.rationale}</p>
      </div>
    </div>
  );
}

function DecisionLog({ scenario, steps }: { scenario: Scenario; steps: Step[] }) {
  return (
    <details className="group rounded-md border border-border">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-3 text-ui text-fg-secondary hover:text-foreground [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
        Your decisions so far ({steps.length})
      </summary>
      <ol className="space-y-2 border-t border-border p-3 text-ui">
        {steps.map((s, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-mono text-fg-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className="font-semibold">{scenario.nodes[s.nodeId].title}:</span>
            <span className="text-fg-secondary">{s.choice.text}</span>
            <GradeTag grade={s.choice.grade} />
          </li>
        ))}
      </ol>
    </details>
  );
}

function Artifact({ artifact: a }: { artifact: ScenarioArtifact }) {
  const k = KIND[a.kind];
  return (
    <details className="group rounded-md border border-input bg-surface-2 open:bg-surface-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 py-2 text-ui hover:bg-surface-3 [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 shrink-0 text-fg-secondary transition-transform group-open:rotate-90" />
        <k.Icon aria-hidden className="size-4 shrink-0 text-fg-secondary" />
        <span className="text-hud text-fg-secondary">{k.label}</span>
        <span className="font-semibold">{a.title}</span>
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        {a.meta && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-ui">
            {Object.entries(a.meta).map(([term, value]) => (
              <div key={term} className="contents">
                <dt className="text-fg-muted">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {a.body !== undefined &&
          (a.kind === "diff" ? (
            <DiffBody body={a.body} />
          ) : (
            <div className="max-w-[65ch] whitespace-pre-wrap text-ui leading-relaxed">
              <InlineText>{a.body.trimEnd()}</InlineText>
            </div>
          ))}
        {a.table && (
          <div className="scroll-region" tabIndex={0} role="region" aria-label={a.title}>
            <table className="w-full border-collapse text-ui">
              <caption className="sr-only">{a.title}</caption>
              <thead>
                <tr>
                  {a.table.columns.map((c) => (
                    <th key={c} scope="col" className="border-b border-border-strong py-1.5 pr-4 text-left text-hud text-fg-secondary">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {a.table.rows.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-b-0">
                    {row.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row" className="py-1.5 pr-4 text-left font-semibold">
                          {cell}
                        </th>
                      ) : (
                        <td key={j} className="py-1.5 pr-4 tabular-nums">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </details>
  );
}

/** Diff lines get a + or − gutter and a colored bar, plus hidden "Added"/"Removed" words. */
function DiffBody({ body }: { body: string }) {
  const lines = body.replace(/\n+$/, "").split("\n");
  return (
    <pre className="console whitespace-pre-wrap rounded-md p-3 font-mono text-sm leading-relaxed text-foreground">
      {lines.map((line, i) => {
        const mark = line[0] === "+" || line[0] === "-" ? line[0] : " ";
        const text = line.slice(1).replace(/^ /, "");
        const style = mark === "+" ? "border-success bg-success-soft" : mark === "-" ? "border-danger bg-danger-soft" : "border-transparent";
        return (
          <span key={i} className={`block border-l-2 pl-2 ${style}`}>
            <span aria-hidden className="mr-2 select-none text-fg-muted">
              {mark === "-" ? "−" : mark}
            </span>
            {mark !== " " && <span className="sr-only">{mark === "+" ? "Added: " : "Removed: "}</span>}
            {text}
          </span>
        );
      })}
    </pre>
  );
}

function Debrief({
  scenario,
  objectives,
  steps,
  score,
  children,
}: {
  scenario: Scenario;
  objectives: Record<string, string>;
  steps: Step[];
  score: NonNullable<ReturnType<typeof scoreRun>>;
  children: ReactNode;
}) {
  const ending = scenario.nodes[score.ending].ending!;
  const r = RATING[ending.rating];
  return (
    <section aria-label="Debrief" className="space-y-5 border-t border-border pt-5">
      <div className={`border-l-[3px] pl-4 ${r.bar}`}>
        <p className="text-hud text-fg-secondary">Debrief</p>
        <p className={`mt-1 flex items-center gap-2 text-h3 font-semibold ${r.text}`}>
          <r.Icon aria-hidden className="size-5" /> {r.label}
        </p>
        <p className="mt-2 max-w-[65ch] text-prose leading-relaxed">{ending.debrief}</p>
      </div>

      <div>
        <h5 className="mb-2 flex items-center gap-2 text-hud text-fg-secondary">
          <Target aria-hidden className="size-4" /> Objectives
        </h5>
        <ul className="space-y-2">
          {score.objectives.map((o) => (
            <li key={o.objective} className="flex items-start gap-2">
              {o.correct ? (
                <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
              )}
              <span>
                <span className={`font-semibold ${o.correct ? "text-success" : "text-danger"}`}>
                  {o.correct ? "Demonstrated" : "Not yet"}:
                </span>{" "}
                {objectives[o.objective] ?? o.objective}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-caption text-fg-secondary">Recorded toward your mastery of these objectives.</p>
      </div>

      <div>
        <h5 className="mb-2 text-hud text-fg-secondary">Your path vs. the expert&apos;s</h5>
        <p className="mb-3 text-ui">
          You matched the expert on {score.matchedExpert} of {score.decisions} decisions.
        </p>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="rounded-md border border-border bg-surface-2 p-3 text-ui">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono text-fg-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-semibold">{scenario.nodes[s.nodeId].title}</span>
              </p>
              <p className="mt-1">
                <span className="text-fg-secondary">You: </span>
                {s.choice.text} <GradeTag grade={s.choice.grade} />
              </p>
              {s.choice.expert ? (
                <p className="mt-1 flex items-center gap-1 text-fg-secondary">
                  <Route aria-hidden className="size-4" /> Same as the expert
                </p>
              ) : (
                <p className="mt-1">
                  <span className="text-fg-secondary">Expert: </span>
                  {s.expertChoice.text}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>

      {children}
    </section>
  );
}

function ExpertPath({ scenario, steps, endingId }: { scenario: Scenario; steps: Step[]; endingId: string }) {
  const end = scenario.nodes[endingId];
  return (
    <div className="mt-4 rounded-md border border-border p-4">
      <h5 className="mb-3 flex items-center gap-2 text-hud text-fg-secondary">
        <Route aria-hidden className="size-4" /> The expert path
      </h5>
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={i} className="text-ui">
            <p className="font-semibold">
              <span className="mr-2 font-mono text-fg-muted">{String(i + 1).padStart(2, "0")}</span>
              {scenario.nodes[s.nodeId].title}
            </p>
            <p className="mt-1">{s.choice.text}</p>
            <p className="mt-1 max-w-[65ch] text-fg-secondary">{s.choice.rationale}</p>
          </li>
        ))}
        <li className="text-ui">
          <p className="font-semibold">
            <span className="mr-2 font-mono text-fg-muted">{String(steps.length + 1).padStart(2, "0")}</span>
            {end.title}
          </p>
          <p className="mt-1 max-w-[65ch] text-fg-secondary">{end.ending!.debrief}</p>
        </li>
      </ol>
    </div>
  );
}
