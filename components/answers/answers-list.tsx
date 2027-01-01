"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, Copy, Trash2 } from "lucide-react";
import { deleteJobCheckin } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { answersToMarkdown, type AnswerGroup, type JobLogEntry, type WrittenAnswer } from "@/lib/written";
import { deleteAnswer, useLastSaved } from "@/lib/written-store";

/** The weekly job's log, then every written answer by module, to copy, edit in its lesson or delete. `children` is the empty state. */
export function AnswersList({ groups, log, readAt, children }: { groups: AnswerGroup[]; log: JobLogEntry[]; readAt: number; children: ReactNode }) {
  const router = useRouter();
  const lastSaved = useLastSaved();
  // A save can finish just after this page was read, or after it was kept for the Back button.
  useEffect(() => {
    if (lastSaved > readAt) router.refresh();
  }, [lastSaved, readAt, router]);

  const [deleted, setDeleted] = useState("");
  const written = groups.flatMap((g) => g.answers.map((a) => a.id));
  const ids = [...log.map((e) => logId(e.id)), ...written];

  async function remove(id: string, name: string, del: () => Promise<unknown>) {
    const i = ids.indexOf(id);
    const neighbor = ids[i + 1] ?? ids[i - 1];
    await del();
    setDeleted(`Deleted your answer for ${name}.`);
    // The button that had focus is gone, so go to the next answer.
    document.getElementById(neighbor ? headingId(neighbor) : "answers-h")?.focus();
  }

  return (
    <>
      <p role="status" className="sr-only">
        {deleted}
      </p>
      {ids.length === 0 ? (
        <section className="hud-panel ans-empty">{children}</section>
      ) : (
        <>
          <div className="ans-all">
            <p>
              {written.length > 0 && (
                <>
                  <span className="num">{written.length}</span> {written.length === 1 ? "answer" : "answers"} from lessons
                </>
              )}
              {written.length > 0 && log.length > 0 && " · "}
              {log.length > 0 && (
                <>
                  <span className="num">{log.length}</span> about your job
                </>
              )}
            </p>
            <CopyButton text={answersToMarkdown(groups, log)} size="md" variant="secondary">
              Copy all as Markdown
            </CopyButton>
          </div>
          {log.length > 0 && (
            <Panel label="Your weekly job" meta={`Used AI ${log.filter((e) => e.used).length} of ${log.length} times`}>
              <ul className="ans-log">
                {log.map((e) => (
                  <LogEntry key={e.id} entry={e} onDelete={() => remove(logId(e.id), e.date, () => deleteJobCheckin(e.id))} />
                ))}
              </ul>
            </Panel>
          )}
          {groups.map((g) => (
            <Panel key={g.title} label={g.title}>
              {g.answers.map((a) => (
                <Answer key={a.id} answer={a} onDelete={() => remove(a.id, a.lesson, () => deleteAnswer(a.id))} />
              ))}
            </Panel>
          ))}
        </>
      )}
    </>
  );
}

const headingId = (id: string) => `answer-${id}`;
const logId = (id: number) => `job-${id}`;

/** One week's answer about their job: the date, the job, yes or not, and what they fixed. */
function LogEntry({ entry: e, onDelete }: { entry: JobLogEntry; onDelete: () => Promise<void> }) {
  const id = headingId(logId(e.id));
  return (
    <li>
      <p id={id} tabIndex={-1} className="ans-week">
        <b>{e.date}</b> <span>{e.used ? "Used AI" : "Not this week"}</span>
      </p>
      <p className="ans-prompt">{e.job}</p>
      {e.fixed && (
        <p className="ans-fixed">
          <span>What you fixed:</span> {e.fixed}
        </p>
      )}
      <Deletable labelId={id} name={e.date} onDelete={onDelete} />
    </li>
  );
}

function Answer({ answer: a, onDelete }: { answer: WrittenAnswer; onDelete: () => Promise<void> }) {
  return (
    <article className="ans-item" aria-labelledby={headingId(a.id)}>
      <h3 id={headingId(a.id)} tabIndex={-1}>
        {a.lesson}
      </h3>
      <p className="ans-prompt">{a.prompt}</p>
      <p className="ans-text">{a.text}</p>
      <p className="ans-when">Last changed {a.changed}</p>
      <Deletable labelId={headingId(a.id)} name={a.lesson} onDelete={onDelete}>
        <CopyButton text={a.text} label={`your answer for ${a.lesson}`}>
          Copy
        </CopyButton>
        {a.href && (
          <Link href={a.href} className={buttonClass("ghost", "sm")}>
            Open in lesson<span className="sr-only"> for {a.lesson}</span>
          </Link>
        )}
      </Deletable>
    </article>
  );
}

/** An answer's buttons: `children`, then Delete, which asks first, in place. */
function Deletable({ labelId, name, onDelete, children }: { labelId: string; name: string; onDelete: () => Promise<void>; children?: ReactNode }) {
  const [step, setStep] = useState<"idle" | "asking" | "deleting">("idle");
  const [failed, setFailed] = useState(false);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<"delete" | "keep" | null>(null);

  // Focus moves only in response to the learner.
  useEffect(() => {
    if (focusTarget.current === "delete") deleteRef.current?.focus();
    if (focusTarget.current === "keep") keepRef.current?.focus();
    focusTarget.current = null;
  }, [step]);

  function ask() {
    focusTarget.current = "keep";
    setFailed(false);
    setStep("asking");
  }

  function keep() {
    focusTarget.current = "delete";
    setStep("idle");
  }

  async function confirm() {
    if (step === "deleting") return;
    setStep("deleting");
    try {
      await onDelete();
    } catch {
      setFailed(true);
      keep();
    }
  }

  return (
    <>
      {step === "idle" ? (
        <div className="ans-acts">
          {children}
          <Button ref={deleteRef} variant="quiet" size="sm" onClick={ask}>
            <Trash2 aria-hidden /> Delete<span className="sr-only"> your answer for {name}</span>
          </Button>
        </div>
      ) : (
        <div
          role="group"
          aria-labelledby={`${labelId}-ask`}
          className="ans-ask"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault(); // Esc is also Back (crumbs.tsx)
            if (step === "asking") keep();
          }}
        >
          <p id={`${labelId}-ask`}>Delete this answer? You can’t get it back.</p>
          <div className="ans-acts">
            <Button variant="ghost" size="sm" onClick={confirm} aria-disabled={step === "deleting"}>
              <Trash2 aria-hidden /> Delete it
            </Button>
            <Button ref={keepRef} variant="quiet" size="sm" onClick={keep}>
              Keep it
            </Button>
          </div>
        </div>
      )}
      <p role="alert" className="ans-failed">
        {failed && (
          <>
            <CircleAlert aria-hidden /> It wasn’t deleted. Check that the course is still running, then try again.
          </>
        )}
      </p>
    </>
  );
}

function CopyButton({
  text,
  label,
  size = "sm",
  variant = "ghost",
  children,
}: {
  text: string;
  /** Finishes the button's name when several on the page look the same. */
  label?: string;
  size?: "sm" | "md";
  variant?: "ghost" | "secondary";
  children: ReactNode;
}) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
    setTimeout(() => setResult(null), 3000);
  }

  return (
    <span className="ans-copy">
      <Button variant={variant} size={size} onClick={copy}>
        {result === "copied" ? <Check aria-hidden className="text-teal" /> : <Copy aria-hidden />}
        {result === "copied" ? "Copied" : children}
        {label && <span className="sr-only"> {label}</span>}
      </Button>
      <span role="status" className={result === "failed" ? "ans-nocopy" : "sr-only"}>
        {result === "copied" && "Copied"}
        {result === "failed" && "Your browser blocked the copy. Select the text and copy it yourself."}
      </span>
    </span>
  );
}
