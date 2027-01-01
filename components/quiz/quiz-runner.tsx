"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, CircleCheck, CircleX, RotateCcw } from "lucide-react";
import type { QuizQuestion } from "@/lib/content";
import { gradeQuestion, initialRankOrder, shuffled, summarizeRun, type QuizAnswer, type QuizScore } from "@/lib/quiz";
import { LEVELS, type Level } from "@/lib/mastery";
import { recordDiagnosticAnswer, recordQuizAnswer } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { LevelBar, SummaryRing } from "@/components/ui/instruments";
import { ConfidencePicker, type Confidence } from "@/components/lesson/confidence";
import { DiagnosticRecommendation, type ModuleInfo } from "./diagnostic-recommendation";
import "./quiz.css";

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
  /** The last finished run. */
  lastRun?: QuizScore;
  /** Quiz only: the best finished run, and whether any of them passed. */
  bestRun?: QuizScore;
  passed?: boolean;
};

type Result = { value: QuizAnswer; confidence: Confidence; correct: boolean };

const LETTERS = "ABCDEFGH";

/**
 * One question at a time, immediate feedback, then a results screen (DESIGN §5.4, §5.6).
 *
 * Each attempt shuffles the options, and in a module quiz the questions too. The order is drawn when
 * the learner presses Start, so the server never renders one. Answers are always stored and graded by
 * an option's authored index, whatever position it was shown in.
 */
export function QuizRunner(props: Props) {
  const { mode = "quiz", modules = [], moduleId, intro, pass, objectives, mastery, lastRun, bestRun, passed = false } = props;
  const diagnostic = mode === "diagnostic";
  const noun = diagnostic ? "diagnostic" : "quiz";
  const [phase, setPhase] = useState<"intro" | "question" | "results">("intro");
  const [run, setRun] = useState("");
  // The questions of the current attempt. Fixed at the start, because the page refreshes after every answer.
  const [questions, setQuestions] = useState(props.questions);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [before, setBefore] = useState<ObjectiveMastery>(mastery);
  // The standing before this attempt, for the results screen.
  const [earlier, setEarlier] = useState<{ best?: QuizScore; passed: boolean }>({ passed: false });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to the new screen's heading, but only after the learner acted.
  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus();
  }, [phase, index]);

  function start() {
    moved.current = true;
    const id = crypto.randomUUID();
    setRun(id);
    setQuestions(diagnostic ? props.questions : shuffled(id, props.questions.length).map((i) => props.questions[i]));
    setResults({});
    setIndex(0);
    setBefore(mastery);
    setEarlier({ best: bestRun, passed });
    setPhase("question");
  }

  function next() {
    if (index + 1 < questions.length) setIndex(index + 1);
    else setPhase("results");
  }

  if (phase === "intro") {
    return (
      <section aria-labelledby="quiz-intro" className="qz-intro hud-panel hud-ticks">
        <h2 id="quiz-intro" ref={headingRef} tabIndex={-1} className="hud-title outline-none">
          Before you start
        </h2>
        {passed && (
          <p className="qz-verdict ok">
            <CircleCheck aria-hidden /> You&apos;ve passed this quiz. If you retake it and score lower, you&apos;ll still have passed.
          </p>
        )}
        {intro && <p>{intro}</p>}
        <dl className="qz-stats">
          <div>
            <dt>Questions</dt>
            <dd className="num">{props.questions.length}</dd>
          </div>
          {!diagnostic && (
            <div>
              <dt>Pass mark</dt>
              <dd className="num">{Math.round(pass * 100)}%</dd>
            </div>
          )}
          {bestRun && (
            <div>
              <dt>Best result</dt>
              <dd className="num">
                {bestRun.correct} / {bestRun.total}
              </dd>
            </div>
          )}
          {lastRun && (
            <div>
              <dt>Last result</dt>
              <dd className="num">
                {lastRun.correct} / {lastRun.total}
              </dd>
            </div>
          )}
        </dl>
        <p className="qz-note">Untimed. One question at a time, with feedback after each.</p>
        <Button size="lg" onClick={start}>
          {lastRun ? `Retake ${noun}` : `Start ${noun}`} <Icon name="go" />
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
    // One ring segment per question: full when right, empty when missed.
    const ring: Level[] = questions.map((q) => (results[q.id]?.correct ? 4 : 0));
    const objectiveText = new Map(objectives.map((o) => [o.id, o.text]));
    if (diagnostic) {
      return (
        <section aria-labelledby="quiz-results" className="qz">
          <DiagnosticRecommendation
            headingRef={headingRef}
            headingId="quiz-results"
            modules={modules}
            questions={questions.map((q) => ({ id: q.id, informs: q.informs ?? [] }))}
            answers={results}
            correct={summary.correct}
            total={summary.total}
            ring={ring}
          />
          <AnswerList questions={questions} results={results} />
          <div className="qz-acts">
            <Button variant="ghost" onClick={start}>
              <RotateCcw aria-hidden /> Retake diagnostic
            </Button>
            <Link href="/map" className={buttonClass("secondary", "md")}>
              Open course map
            </Link>
          </div>
        </section>
      );
    }
    return (
      <section aria-labelledby="quiz-results" className="qz">
        <div className="hud-panel hud-ticks">
          <h2 id="quiz-results" ref={headingRef} tabIndex={-1} className="hud-title outline-none">
            Results
          </h2>
          <div className="qz-score">
            <div className="sumring">
              <SummaryRing
                levels={ring}
                value={`${summary.correct}/${summary.total}`}
                unit="correct"
                label={`${summary.correct} of ${summary.total} questions correct`}
              />
            </div>
            <div className="qz-score-r">
              <p className="qz-read">
                <span className="qz-big num">
                  {summary.correct}
                  <small> / {summary.total}</small>
                </span>
                <span className="qz-pct num">{pct}%</span>
              </p>
              {summary.passed ? (
                <p className="qz-verdict ok">
                  <CircleCheck aria-hidden /> Passed. You reached the {Math.round(pass * 100)}% mastery bar.
                </p>
              ) : earlier.passed ? (
                <p className="qz-verdict ok">
                  <CircleCheck aria-hidden /> You&apos;ve still passed this quiz. This score is under {Math.round(pass * 100)}%, but your
                  earlier pass counts.
                </p>
              ) : (
                <p className="qz-verdict">
                  <RotateCcw aria-hidden /> Not yet. {Math.round(pass * 100)}% passes. Go back to the lessons for the
                  questions you missed, and retake it when you&apos;re ready.
                </p>
              )}
              {earlier.best && earlier.best.correct / earlier.best.total > summary.correct / summary.total && (
                <p className="qz-best">
                  Your best result is{" "}
                  <span className="num">
                    {earlier.best.correct} / {earlier.best.total}
                  </span>
                  .
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="hud-panel">
          <h3 className="hud-title qz-ph">By objective</h3>
          <table className="qz-obj">
            <thead>
              <tr>
                <th scope="col">Objective</th>
                <th scope="col">Score</th>
                <th scope="col">Mastery</th>
              </tr>
            </thead>
            <tbody>
              {summary.byObjective.map((row) => {
                const now = mastery[row.objective];
                const was = before[row.objective];
                const changed = now && was && now.level !== was.level;
                return (
                  <tr key={row.objective}>
                    <th scope="row">
                      {objectiveText.get(row.objective)}
                    </th>
                    <td className="num">
                      {row.correct} / {row.total}
                      <span className="sr-only"> correct</span>
                    </td>
                    <td>
                      {now && (
                        <span className={`qz-lv${now.level === 4 ? " m4" : ""}`}>
                          <LevelBar level={now.level} />
                          <span>
                            <span className="sr-only">Mastery: </span>
                            {LEVELS[now.level]}
                          </span>
                          {now.checkDue && (
                            <span className="chip chip-due">
                              <Icon name="due" /> Check due
                            </span>
                          )}
                        </span>
                      )}
                      {changed && (
                        <span className="qz-delta">
                          {LEVELS[was.level]} → <b>{LEVELS[now.level]}</b>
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

        <div className="qz-acts">
          <Button variant="ghost" onClick={start}>
            <RotateCcw aria-hidden /> Retake quiz
          </Button>
          <Link href={`/m/${moduleId}`} className={buttonClass("secondary", "md")}>
            <Icon name="back" /> Back to module
          </Link>
        </div>
      </section>
    );
  }

  const q = questions[index];
  return (
    <section aria-labelledby="quiz-question-heading">
      <div className="qz-qhead">
        <h2 id="quiz-question-heading" ref={headingRef} tabIndex={-1} className="hud-title outline-none">
          Question {index + 1} of {questions.length}
        </h2>
      </div>
      <div aria-hidden className="qz-pips">
        {questions.map((x, i) => (
          <i key={x.id} className={i < index || (i === index && results[x.id]) ? "on" : i === index ? "now" : undefined} />
        ))}
      </div>
      <QuestionCard
        key={`${run}-${q.id}`}
        question={q}
        seed={`${run}-${q.id}`}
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
    <div className="hud-panel">
      <h3 className="hud-title qz-ph">Your answers</h3>
      <ol className="qz-list">
        {questions.map((q, i) => {
          const r = results[q.id];
          return (
            <li key={q.id}>
              <span aria-hidden className="n">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="p">
                {r?.correct ? (
                  <span className="qz-res ok">
                    <CircleCheck aria-hidden /> Correct
                  </span>
                ) : (
                  <span className="qz-res no">
                    <CircleX aria-hidden /> Missed
                  </span>
                )}
                {r?.confidence === "sure" && !r.correct && <span className="dim"> (with confidence)</span>}
                <span className="dim"> · </span>
                {q.prompt}
                {!r?.correct && q.revisit && (
                  <Link href={q.revisit.href} className="qz-revisit">
                    <Icon name="book" />
                    <span>
                      Go back to <span className="t">{q.revisit.title}</span>
                    </span>
                  </Link>
                )}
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
  seed,
  saved,
  isLast,
  onAnswer,
  onNext,
}: {
  question: QuizQuestion;
  /** Decides the order the options are shown in. */
  seed: string;
  saved?: Result;
  isLast: boolean;
  onAnswer: (value: QuizAnswer, confidence: Confidence) => Promise<unknown>;
  onNext: () => void;
}) {
  const name = useId();
  const [single, setSingle] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>(() => (q.type === "rank" ? initialRankOrder(seed, q.items.length) : []));
  // Authored option indexes in the order shown, so letters, Tab order and reading order all match.
  const [shown] = useState<number[]>(() => (q.type === "rank" ? [] : shuffled(seed, q.options.length)));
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
    <div className="qz-card">
      {q.scenario && <p className="qz-scen">{q.scenario}</p>}
      <fieldset>
        <legend>{q.prompt}</legend>
        {q.type === "multi" && !submitted && <p className="qz-hint">Select all that apply.</p>}
        {q.type === "rank" && !submitted && (
          <p className="qz-hint">
            Use Move up and Move down to put the best first and the worst last. You&apos;re scored on the first and
            last places.
          </p>
        )}

        {q.type === "single" && (
          <div className="qz-opts">
            {shown.map((i, position) => {
              const opt = q.options[i];
              const isAnswer = submitted && opt.correct;
              const isWrongPick = submitted && saved.value === i && !opt.correct;
              const picked = submitted ? saved.value === i : single === i;
              return (
                <OptionRow
                  key={i}
                  letter={LETTERS[position]}
                  text={opt.text}
                  submitted={submitted}
                  state={isAnswer ? "right" : isWrongPick ? "wrong" : "none"}
                  tag={isAnswer ? (picked ? "Your answer · Best answer" : "Best answer") : isWrongPick ? "Your answer" : undefined}
                  why={submitted ? opt.why : undefined}
                  input={
                    <input type="radio" name={name} checked={picked} disabled={submitted} onChange={() => setSingle(i)} />
                  }
                />
              );
            })}
          </div>
        )}

        {q.type === "multi" && (
          <div className="qz-opts">
            {shown.map((i, position) => {
              const opt = q.options[i];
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
                  letter={LETTERS[position]}
                  text={opt.text}
                  submitted={submitted}
                  multi
                  state={state}
                  tag={tag}
                  why={submitted ? opt.why : undefined}
                  input={
                    <input
                      type="checkbox"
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
            <ol className="qz-opts qz-rank" aria-label="Your ranking, best first">
              {order.map((item, pos) => (
                <li key={item} className="qz-op">
                  <span aria-hidden className="qz-key num">
                    {pos + 1}
                  </span>
                  <span>
                    {q.items[item].text}
                    <span className="sr-only"> (position {pos + 1} of {order.length})</span>
                  </span>
                  <span className="qz-mv">
                    {([-1, 1] as const).map((dir) => {
                      const disabled = dir === -1 ? pos === 0 : pos === order.length - 1;
                      const Arrow = dir === -1 ? ArrowUp : ArrowDown;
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
                        >
                          <Arrow aria-hidden />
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
        <div className="qz-row">
          <ConfidencePicker name={`${name}-confidence`} value={confidence} onChange={setConfidence} />
          <Button onClick={submit} disabled={!ready}>
            Check answer
          </Button>
        </div>
      ) : (
        <div className={`qz-fb ${saved.correct ? "ok" : "no"}`}>
          <h3 ref={feedbackRef} tabIndex={-1} className="outline-none">
            {saved.correct ? (
              <>
                <CircleCheck aria-hidden /> Correct.
              </>
            ) : (
              <>
                <CircleX aria-hidden /> Not quite.
              </>
            )}
          </h3>
          <p>{q.explain}</p>
          <Button onClick={onNext}>
            {isLast ? "See results" : "Next question"} <Icon name="go" />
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
  multi = false,
  state,
  tag,
  why,
  input,
}: {
  letter: string;
  text: string;
  submitted: boolean;
  multi?: boolean;
  state: "right" | "wrong" | "none";
  tag?: string;
  why?: string;
  input: ReactNode;
}) {
  const cls = state === "right" ? "is-right" : state === "wrong" ? "is-wrong" : submitted ? "is-dim" : "";
  return (
    <label className={`qz-op${multi ? " is-multi" : ""} ${cls}`}>
      {input}
      <span aria-hidden className="qz-key">
        {letter}
      </span>
      <span>
        {text}
        {tag && (
          <span className={`qz-tag ${state === "right" ? "text-teal" : state === "wrong" ? "text-red" : ""}`}>
            {state === "right" ? <CircleCheck aria-hidden /> : state === "wrong" ? <CircleX aria-hidden /> : null}
            {tag}
          </span>
        )}
        {why && <span className="qz-why">{why}</span>}
      </span>
    </label>
  );
}

function RankFeedback({ question: q, answer }: { question: Extract<QuizQuestion, { type: "rank" }>; answer: number[] }) {
  const last = q.items.length - 1;
  return (
    <div>
      <p className="qz-sub">Best to worst</p>
      <ol className="qz-opts qz-rank is-done">
        {q.items.map((item, i) => {
          const yourPos = answer.indexOf(i);
          const scored = i === 0 || i === last;
          const right = scored && yourPos === i;
          const wrong = scored && yourPos !== i;
          return (
            <li key={i} className={`qz-op ${right ? "is-right" : wrong ? "is-wrong" : ""}`}>
              <span className="qz-key num">{i + 1}</span>
              <span>
                {item.text}
                <span className={`qz-tag ${right ? "text-teal" : wrong ? "text-red" : "text-dim"}`}>
                  {right && <CircleCheck aria-hidden />}
                  {wrong && <CircleX aria-hidden />}
                  You ranked it {yourPos + 1}
                </span>
                {item.why && <span className="qz-why">{item.why}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
