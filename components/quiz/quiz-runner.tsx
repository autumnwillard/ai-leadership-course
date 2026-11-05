"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, CircleCheck, CircleX, RotateCcw, Square, SquareCheck } from "lucide-react";
import type { QuizQuestion } from "@/lib/content";
import { gradeQuestion, initialRankOrder, summarizeRun, type QuizAnswer } from "@/lib/quiz";
import { LEVELS, type Level } from "@/lib/mastery";
import { recordDiagnosticAnswer, recordQuizAnswer } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfidencePicker, type Confidence } from "@/components/lesson/confidence";
import { MasteryIndicator } from "@/components/course/mastery-indicator";
import { DiagnosticRecommendation, type ModuleInfo } from "./diagnostic-recommendation";

export type ObjectiveMastery = Record<string, { level: Level; checkDue: boolean }>;

type Props = {
  /**
   * "diagnostic" (U0): no pass mark or objectives; answers are recorded as diagnostic attempts,
   * which don't count toward mastery, and results recommend modules from each question's `informs`.
   */
  mode?: "quiz" | "diagnostic";
  /** Diagnostic only: every module in course order, for the recommendation. */
  modules?: ModuleInfo[];
  moduleId: string;
  intro?: string;
  pass: number;
  questions: QuizQuestion[];
  objectives: { id: string; text: string }[];
  /** Current mastery per objective; refreshed by the server after every answer. */
  mastery: ObjectiveMastery;
  lastRun?: { correct: number; total: number };
};

type Result = { value: QuizAnswer; confidence: Confidence; correct: boolean };

const LETTERS = "ABCDEFGH";

/** One question at a time, immediate feedback, then a results screen (DESIGN §5.5, §5.9). */
export function QuizRunner(props: Props) {
  const { mode = "quiz", modules = [], moduleId, intro, pass, questions, objectives, mastery, lastRun } = props;
  const diagnostic = mode === "diagnostic";
  const noun = diagnostic ? "diagnostic" : "quiz";
  const [phase, setPhase] = useState<"intro" | "question" | "results">("intro");
  const [run, setRun] = useState("");
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [before, setBefore] = useState<ObjectiveMastery>(mastery);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to the new screen's heading, but only after the learner acted.
  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus();
  }, [phase, index]);

  function start() {
    moved.current = true;
    setRun(crypto.randomUUID());
    setResults({});
    setIndex(0);
    setBefore(mastery);
    setPhase("question");
  }

  function next() {
    if (index + 1 < questions.length) setIndex(index + 1);
    else setPhase("results");
  }

  if (phase === "intro") {
    return (
      <section aria-labelledby="quiz-intro" className="chamfer chamfer-lg hud-brackets p-6 sm:p-8">
        <h2 id="quiz-intro" ref={headingRef} tabIndex={-1} className="text-hud text-fg-secondary outline-none">
          Before you start
        </h2>
        {intro && <p className="mt-3 text-prose text-fg-secondary">{intro}</p>}
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-ui">
          <div>
            <dt className="text-hud text-fg-secondary">Questions</dt>
            <dd className="readout text-h3">{questions.length}</dd>
          </div>
          {!diagnostic && (
            <div>
              <dt className="text-hud text-fg-secondary">Pass mark</dt>
              <dd className="readout text-h3">{Math.round(pass * 100)}%</dd>
            </div>
          )}
          {lastRun && (
            <div>
              <dt className="text-hud text-fg-secondary">Last result</dt>
              <dd className="readout text-h3">
                {lastRun.correct} / {lastRun.total}
              </dd>
            </div>
          )}
        </dl>
        <p className="mt-4 text-ui text-fg-secondary">Untimed. One question at a time, with feedback after each.</p>
        <Button size="lg" className="mt-6" onClick={start}>
          {lastRun ? `Retake ${noun}` : `Start ${noun}`} <ArrowRight aria-hidden className="size-4" />
        </Button>
      </section>
    );
  }

  if (phase === "results") {
    const summary = summarizeRun(
      questions,
      Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r.correct])),
      pass,
    );
    const pct = Math.round((summary.correct / summary.total) * 100);
    const objectiveText = new Map(objectives.map((o) => [o.id, o.text]));
    if (diagnostic) {
      return (
        <section aria-labelledby="quiz-results" className="space-y-6">
          <DiagnosticRecommendation
            headingRef={headingRef}
            headingId="quiz-results"
            modules={modules}
            questions={questions.map((q) => ({ id: q.id, informs: q.informs ?? [] }))}
            answers={results}
            correct={summary.correct}
            total={summary.total}
          />
          <AnswerList questions={questions} results={results} />
          <div className="flex flex-wrap gap-3">
            <Button onClick={start}>
              <RotateCcw aria-hidden className="size-4" /> Retake diagnostic
            </Button>
            <Link href="/map" className={buttonClass("secondary", "md")}>
              Open course map
            </Link>
          </div>
        </section>
      );
    }
    return (
      <section aria-labelledby="quiz-results" className="space-y-6">
        <div className="chamfer chamfer-lg p-6 sm:p-8">
          <h2 id="quiz-results" ref={headingRef} tabIndex={-1} className="text-hud text-fg-secondary outline-none">
            Results
          </h2>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <span className="readout text-display">
              {summary.correct}
              <span className="text-h2 text-fg-secondary"> / {summary.total}</span>
            </span>
            <span className="readout text-h2">{pct}%</span>
          </p>
          <p
            className={`mt-3 flex items-center gap-2 text-body font-semibold ${summary.passed ? "text-success" : "text-foreground"}`}
          >
            {summary.passed ? (
              <>
                <CircleCheck aria-hidden className="size-5" /> Passed. You reached the {Math.round(pass * 100)}% mastery bar.
              </>
            ) : (
              <>
                <RotateCcw aria-hidden className="size-5" /> Not yet. {Math.round(pass * 100)}% passes; review the
                objectives below and retake it when you&apos;re ready.
              </>
            )}
          </p>
        </div>

        <div className="chamfer p-6">
          <h3 className="mb-4 border-b border-border pb-3 font-sans text-hud font-medium text-fg-secondary">
            By objective
          </h3>
          <table className="w-full text-left text-ui">
            <thead className="sr-only sm:not-sr-only">
              <tr className="text-hud text-fg-secondary">
                <th scope="col" className="pb-2 pr-4 font-medium">
                  Objective
                </th>
                <th scope="col" className="pb-2 pr-4 font-medium">
                  Score
                </th>
                <th scope="col" className="pb-2 font-medium">
                  Mastery
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.byObjective.map((row) => {
                const now = mastery[row.objective];
                const was = before[row.objective];
                const changed = now && was && now.level !== was.level;
                return (
                  <tr key={row.objective} className="border-t border-border align-top max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:py-3">
                    <th scope="row" className="py-3 pr-4 font-normal max-sm:py-0">
                      <span className="block text-hud text-fg-muted">{row.objective}</span>
                      {objectiveText.get(row.objective)}
                    </th>
                    <td className="py-3 pr-4 font-mono tabular-nums whitespace-nowrap max-sm:py-0">
                      {row.correct} / {row.total}
                      <span className="sr-only"> correct</span>
                    </td>
                    <td className="py-3 max-sm:py-0">
                      {now && <MasteryIndicator level={now.level} checkDue={now.checkDue} />}
                      {changed && (
                        <span className="mt-1 block text-caption text-fg-secondary">
                          {LEVELS[was.level]} → {LEVELS[now.level]}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <AnswerList questions={questions} results={results} />

        <div className="flex flex-wrap gap-3">
          <Button onClick={start}>
            <RotateCcw aria-hidden className="size-4" /> Retake quiz
          </Button>
          <Link href={`/m/${moduleId}`} className={buttonClass("secondary", "md")}>
            Back to module
          </Link>
        </div>
      </section>
    );
  }

  const q = questions[index];
  return (
    <section aria-labelledby="quiz-question-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="quiz-question-heading" ref={headingRef} tabIndex={-1} className="text-hud text-fg-secondary outline-none">
          Question {index + 1} of {questions.length}
        </h2>
        {q.objective && <span className="text-hud text-fg-muted">Obj · {q.objective}</span>}
      </div>
      <div aria-hidden className="mb-6 flex gap-1">
        {questions.map((x, i) => (
          <span
            key={x.id}
            className={`h-1.5 flex-1 rounded-sm ${i < index || (i === index && results[x.id]) ? "bg-signal" : i === index ? "bg-signal/40" : "bg-surface-3"}`}
          />
        ))}
      </div>
      <QuestionCard
        key={`${run}-${q.id}`}
        question={q}
        saved={results[q.id]}
        isLast={index + 1 === questions.length}
        onAnswer={(value, confidence) => {
          const correct = gradeQuestion(q, value);
          setResults((r) => ({ ...r, [q.id]: { value, confidence, correct } }));
          return diagnostic
            ? recordDiagnosticAnswer({ questionId: q.id, run, value, confidence })
            : recordQuizAnswer({ moduleId, questionId: q.id, run, value, confidence });
        }}
        onNext={next}
      />
    </section>
  );
}

function AnswerList({ questions, results }: { questions: QuizQuestion[]; results: Record<string, Result> }) {
  return (
    <div className="chamfer p-6">
      <h3 className="mb-4 border-b border-border pb-3 font-sans text-hud font-medium text-fg-secondary">
        Your answers
      </h3>
      <ol className="space-y-2">
        {questions.map((q, i) => {
          const r = results[q.id];
          return (
            <li key={q.id} className="flex items-start gap-3 text-ui">
              <span aria-hidden className="font-mono text-fg-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              {r?.correct ? (
                <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
              )}
              <span className="flex-1">
                <span className="font-semibold">{r?.correct ? "Correct" : "Missed"}</span>
                {r?.confidence === "sure" && !r.correct && (
                  <span className="text-fg-secondary"> (with confidence)</span>
                )}
                <span className="text-fg-secondary"> · </span>
                {q.prompt}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function QuestionCard({
  question: q,
  saved,
  isLast,
  onAnswer,
  onNext,
}: {
  question: QuizQuestion;
  saved?: Result;
  isLast: boolean;
  onAnswer: (value: QuizAnswer, confidence: Confidence) => Promise<unknown>;
  onNext: () => void;
}) {
  const name = useId();
  const [single, setSingle] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>(() => (q.type === "rank" ? initialRankOrder(q.id, q.items.length) : []));
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [, startTransition] = useTransition();
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const moveRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pendingFocus = useRef<string | null>(null);
  const submitted = saved !== undefined;

  const value: QuizAnswer | null =
    q.type === "single" ? single : q.type === "multi" ? (multi.length ? multi : null) : order;
  const ready = value !== null && confidence !== null;

  useEffect(() => {
    if (submitted) feedbackRef.current?.focus();
  }, [submitted]);

  useEffect(() => {
    if (pendingFocus.current) moveRefs.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  }, [order]);

  function submit() {
    if (!ready || value === null || !confidence) return;
    startTransition(async () => {
      await onAnswer(value, confidence);
    });
  }

  function move(item: number, dir: -1 | 1) {
    if (q.type !== "rank") return;
    const from = order.indexOf(item);
    const to = from + dir;
    if (to < 0 || to >= order.length) return;
    const nextOrder = [...order];
    [nextOrder[from], nextOrder[to]] = [nextOrder[to], nextOrder[from]];
    // Keep focus on the moved item; if it hit an end, switch to its other button.
    const atEnd = to === 0 || to === order.length - 1;
    pendingFocus.current = `${item}:${atEnd ? -dir : dir}`;
    setOrder(nextOrder);
    setAnnouncement(`${q.items[item].text}: moved to position ${to + 1} of ${order.length}.`);
  }

  return (
    <div className="chamfer p-5 sm:p-6">
      {q.scenario && (
        <p className="mb-4 border-l-2 border-border pl-4 text-prose text-fg-secondary">{q.scenario}</p>
      )}
      <fieldset>
        <legend className="mb-4 text-prose font-semibold leading-snug">{q.prompt}</legend>
        {q.type === "multi" && !submitted && (
          <p className="-mt-2 mb-4 text-ui text-fg-secondary">Select all that apply.</p>
        )}
        {q.type === "rank" && !submitted && (
          <p className="-mt-2 mb-4 text-ui text-fg-secondary">
            Use Move up and Move down to put the best first and the worst last. You&apos;re scored on the first and
            last places.
          </p>
        )}

        {q.type === "single" && (
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const isAnswer = submitted && opt.correct;
              const isWrongPick = submitted && saved.value === i && !opt.correct;
              const picked = submitted ? saved.value === i : single === i;
              return (
                <OptionRow
                  key={i}
                  letter={LETTERS[i]}
                  text={opt.text}
                  submitted={submitted}
                  selected={picked}
                  state={isAnswer ? "right" : isWrongPick ? "wrong" : "none"}
                  tag={isAnswer ? (picked ? "Your answer · Best answer" : "Best answer") : isWrongPick ? "Your answer" : undefined}
                  why={submitted ? opt.why : undefined}
                  input={
                    <input
                      type="radio"
                      name={name}
                      className="sr-only"
                      checked={picked}
                      disabled={submitted}
                      onChange={() => setSingle(i)}
                    />
                  }
                />
              );
            })}
          </div>
        )}

        {q.type === "multi" && (
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const picked = submitted ? (saved.value as number[]).includes(i) : multi.includes(i);
              const state = !submitted ? "none" : opt.correct ? "right" : picked ? "wrong" : "none";
              const tag = !submitted
                ? undefined
                : opt.correct
                  ? picked
                    ? "You selected · Correct"
                    : "Should be selected"
                  : picked
                    ? "You selected · Shouldn't be"
                    : undefined;
              return (
                <OptionRow
                  key={i}
                  letter={LETTERS[i]}
                  text={opt.text}
                  submitted={submitted}
                  selected={picked}
                  checkbox
                  state={state}
                  tag={tag}
                  why={submitted ? opt.why : undefined}
                  input={
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={picked}
                      disabled={submitted}
                      onChange={(e) =>
                        setMulti((m) => (e.target.checked ? [...m, i].sort((a, b) => a - b) : m.filter((x) => x !== i)))
                      }
                    />
                  }
                />
              );
            })}
          </div>
        )}

        {q.type === "rank" &&
          (!submitted ? (
            <ol className="space-y-2" aria-label="Your ranking, best first">
              {order.map((item, pos) => (
                <li
                  key={item}
                  className="flex min-h-12 items-center gap-3 rounded-md border border-input bg-surface-2 p-2 pl-3"
                >
                  <span aria-hidden className="w-6 font-mono text-fg-secondary">
                    {pos + 1}.
                  </span>
                  <span className="flex-1">
                    {q.items[item].text}
                    <span className="sr-only"> (position {pos + 1} of {order.length})</span>
                  </span>
                  <span className="flex gap-1">
                    {([-1, 1] as const).map((dir) => {
                      const disabled = dir === -1 ? pos === 0 : pos === order.length - 1;
                      const Icon = dir === -1 ? ArrowUp : ArrowDown;
                      const label = dir === -1 ? "Move up" : "Move down";
                      return (
                        <button
                          key={dir}
                          type="button"
                          ref={(el) => {
                            moveRefs.current[`${item}:${dir}`] = el;
                          }}
                          aria-label={`${label}: ${q.items[item].text}`}
                          title={label}
                          disabled={disabled}
                          onClick={() => move(item, dir)}
                          className="inline-flex size-9 items-center justify-center rounded-md border border-input bg-surface-1 text-fg-secondary hover:bg-surface-3 hover:text-foreground disabled:cursor-not-allowed disabled:border-border disabled:text-fg-muted"
                        >
                          <Icon aria-hidden className="size-4" />
                        </button>
                      );
                    })}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <RankFeedback question={q} answer={saved.value as number[]} />
          ))}
      </fieldset>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {!submitted ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <ConfidencePicker name={`${name}-confidence`} value={confidence} onChange={setConfidence} />
          <Button onClick={submit} disabled={!ready}>
            Check answer
          </Button>
        </div>
      ) : (
        <div className={`mt-5 border-l-[3px] pl-4 ${saved.correct ? "border-success" : "border-danger"}`}>
          <h3 ref={feedbackRef} tabIndex={-1} className="flex items-center gap-2 text-h4 font-bold outline-none">
            {saved.correct ? (
              <>
                <CircleCheck aria-hidden className="size-5 text-success" /> Correct.
              </>
            ) : (
              <>
                <CircleX aria-hidden className="size-5 text-danger" /> Not quite.
              </>
            )}
          </h3>
          <p className="mt-1 text-prose leading-relaxed">{q.explain}</p>
          <Button className="mt-5" onClick={onNext}>
            {isLast ? "See results" : "Next question"} <ArrowRight aria-hidden className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function OptionRow({
  letter,
  text,
  submitted,
  selected,
  checkbox = false,
  state,
  tag,
  why,
  input,
}: {
  letter: string;
  text: string;
  submitted: boolean;
  selected: boolean;
  checkbox?: boolean;
  state: "right" | "wrong" | "none";
  tag?: string;
  why?: string;
  input: ReactNode;
}) {
  const cls =
    state === "right"
      ? "border-2 border-success bg-success-soft"
      : state === "wrong"
        ? "border-2 border-danger bg-danger-soft"
        : selected
          ? "border-2 border-signal bg-signal-soft"
          : `border border-input bg-surface-2 ${submitted ? "text-fg-secondary" : "hover:border-fg-muted hover:bg-surface-3"}`;
  const Box = selected ? SquareCheck : Square;
  return (
    <label
      className={`flex min-h-12 items-start gap-3 rounded-md p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${cls} ${submitted ? "" : "cursor-pointer"}`}
    >
      {input}
      {checkbox && <Box aria-hidden className="mt-0.5 size-5 shrink-0 text-fg-secondary" />}
      <span aria-hidden className="font-mono text-fg-secondary">
        [{letter}]
      </span>
      <span className="flex-1">
        {text}
        {tag && (
          <span
            className={`ml-2 inline-flex items-center gap-1 font-semibold ${state === "right" ? "text-success" : state === "wrong" ? "text-danger" : ""}`}
          >
            {state === "right" ? (
              <CircleCheck aria-hidden className="size-4" />
            ) : state === "wrong" ? (
              <CircleX aria-hidden className="size-4" />
            ) : null}
            {tag}
          </span>
        )}
        {why && <span className="mt-1 block text-ui text-fg-secondary">{why}</span>}
      </span>
    </label>
  );
}

function RankFeedback({ question: q, answer }: { question: Extract<QuizQuestion, { type: "rank" }>; answer: number[] }) {
  const last = q.items.length - 1;
  return (
    <div>
      <p className="mb-2 text-hud text-fg-secondary">Best to worst</p>
      <ol className="space-y-2">
        {q.items.map((item, i) => {
          const yourPos = answer.indexOf(i);
          const scored = i === 0 || i === last;
          const right = scored && yourPos === i;
          const wrong = scored && yourPos !== i;
          return (
            <li
              key={i}
              className={`flex items-start gap-3 rounded-md p-3 ${right ? "border-2 border-success bg-success-soft" : wrong ? "border-2 border-danger bg-danger-soft" : "border border-input bg-surface-2"}`}
            >
              <span className="w-6 font-mono text-fg-secondary">{i + 1}.</span>
              <span className="flex-1">
                {item.text}
                <span
                  className={`ml-2 inline-flex items-center gap-1 font-semibold ${right ? "text-success" : wrong ? "text-danger" : "text-fg-secondary"}`}
                >
                  {right && <CircleCheck aria-hidden className="size-4" />}
                  {wrong && <CircleX aria-hidden className="size-4" />}
                  You ranked it {yourPos + 1}
                </span>
                {item.why && <span className="mt-1 block text-ui text-fg-secondary">{item.why}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
