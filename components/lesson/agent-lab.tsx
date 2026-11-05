import path from "node:path";
import type { ReactNode } from "react";
import { Cpu, FlaskConical, Gauge, ListChecks, MonitorSmartphone, ShieldCheck, Timer, TriangleExclamationPoint } from "lucide-react";
import { getAllLabs, getTiers, type LabMeta } from "@/lib/content";
import { LabTag } from "@/components/course/lab-tag";
import { CopyBlock } from "./copy-block";
import { CheckBack } from "./check-back";
import { InlineText } from "./inline-text";

const WHERE_VALUE: Record<LabMeta["where"], string> = {
  terminal: "Terminal (Claude Code)",
  chat: "Chat",
  either: "Terminal or chat",
};

const EFFORT_BARS: Record<LabMeta["effort"], number> = { any: 0, low: 1, medium: 2, high: 3, max: 3 };

const DEFAULT_QUESTIONS = [
  "What did the agent do well?",
  "What did you have to fix or redirect?",
  "Would you delegate this again? What would you change in your brief?",
];

/**
 * The "Try it with an agent" card (SPEC §4.5, DESIGN §5.6). Lab metadata (where,
 * tier, effort, folder) lives in module.yaml; prompts and what-to-look-for come
 * from MDX children.
 */
export async function AgentLab({
  id,
  goal,
  setup,
  permissions = "default (the agent asks before editing files or running commands)",
  questions = DEFAULT_QUESTIONS,
  children,
}: {
  id: string;
  /** One-line goal under the title. */
  goal?: string;
  /** Extra setup steps shown after the folder command. A string may use `backticks` for code. */
  setup?: ReactNode;
  /** Recommended permission mode for terminal labs. */
  permissions?: string;
  questions?: string[];
  children: ReactNode;
}) {
  const [labs, { tiers }] = await Promise.all([getAllLabs(), getTiers()]);
  const entry = labs.find((l) => l.lab.id === id);
  if (!entry) throw new Error(`<AgentLab id="${id}"> has no matching lab in any module.yaml`);
  const { lab, module } = entry;
  const tier = tiers[lab.tier];
  const folderCmd = lab.folder ? `cd ${path.join(process.cwd(), "labs", lab.folder)} && claude` : undefined;
  const bars = EFFORT_BARS[lab.effort];

  return (
    <section
      aria-labelledby={`lab-${id}`}
      className="not-prose chamfer chamfer-lg hud-brackets hud-brackets-ion my-10 [--chamfer-edge:color-mix(in_oklab,var(--ion)_60%,transparent)]"
    >
      <header className="m-px flex flex-wrap items-center gap-x-4 gap-y-2 bg-ion-soft px-5 py-2.5 [clip-path:polygon(0_0,calc(100%-var(--cut-lg))_0,100%_var(--cut-lg),100%_100%,0_100%)]">
        <span className="flex items-center gap-2 text-hud text-ion">
          <FlaskConical aria-hidden className="size-4" /> Agent lab · {module.code}
        </span>
        <span className="ml-auto flex items-center gap-3">
          <span className="flex items-center gap-1 text-hud text-fg-secondary">
            <Timer aria-hidden className="size-3.5" /> ~{lab.minutes} min
          </span>
          <LabTag where={lab.where} />
        </span>
      </header>

      <div className="space-y-6 px-5 pb-6 pt-4">
        <div>
          <h3 id={`lab-${id}`} className="text-h3">
            {lab.title}
          </h3>
          {goal && <p className="mt-1 text-fg-secondary">{goal}</p>}
        </div>

        <div>
          <p className="mb-2 text-hud text-fg-secondary">Mission parameters</p>
          <dl className="grid overflow-hidden rounded-md border border-border sm:grid-cols-3">
            <Param icon={<MonitorSmartphone aria-hidden className="size-3.5" />} term="Where" value={WHERE_VALUE[lab.where]} why={lab.whereWhy} />
            <Param
              icon={<Cpu aria-hidden className="size-3.5" />}
              term="Model"
              value={lab.tier === "any" ? "Any" : tier.label}
              detail={lab.tier !== "any" && tier.examples.length ? `today: ${tier.examples.join(", ")}` : undefined}
              why={lab.tierWhy}
              muted={lab.tier === "any"}
            />
            <Param
              icon={<Gauge aria-hidden className="size-3.5" />}
              term="Effort"
              value={lab.effort === "any" ? "Default" : lab.effort[0].toUpperCase() + lab.effort.slice(1)}
              meter={bars}
              why={lab.effortWhy}
              muted={lab.effort === "any"}
            />
          </dl>
        </div>

        <p className="flex items-start gap-2 text-ui text-fg-secondary">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Use only the fictional data in this lab, never real customer data.
            {lab.where !== "chat" && <> Permission mode: {permissions}.</>}
          </span>
        </p>

        {(folderCmd || setup) && (
          <LabSection n={1} title="Setup">
            {folderCmd && <CopyBlock label="Setup · shell" text={folderCmd} shell />}
            {setup && (
              <div className="mt-2 max-w-[65ch] [&_code]:rounded-sm [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]">
                <InlineText>{setup}</InlineText>
              </div>
            )}
          </LabSection>
        )}

        <LabSection n={folderCmd || setup ? 2 : 1} title="Run it">
          <div className="space-y-3 [&>p]:max-w-[65ch] [&_code]:rounded-sm [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]">
            {children}
          </div>
        </LabSection>

        <CheckBack labId={id} questions={questions} />
      </div>
    </section>
  );
}

function Param({
  icon,
  term,
  value,
  detail,
  why,
  meter,
  muted,
}: {
  icon: ReactNode;
  term: string;
  value: string;
  detail?: string;
  why?: string;
  meter?: number;
  muted?: boolean;
}) {
  return (
    <div className="border-border bg-surface-2 p-3 [&:not(:last-child)]:border-b sm:[&:not(:last-child)]:border-b-0 sm:[&:not(:last-child)]:border-r">
      <dt className="flex items-center gap-1.5 text-hud text-fg-secondary">
        {icon} {term}
      </dt>
      <dd className={`mt-1 flex items-center gap-2 font-semibold ${muted ? "text-fg-secondary" : ""}`}>
        {meter !== undefined && meter > 0 && (
          <span aria-hidden className="flex gap-0.5">
            {[1, 2, 3].map((i) => (
              <span key={i} className={`h-3 w-1.5 rounded-sm ${i <= meter ? "bg-signal" : "border border-input"}`} />
            ))}
          </span>
        )}
        {value}
      </dd>
      {detail && <dd className="font-mono text-caption text-fg-secondary">{detail}</dd>}
      {why && <dd className="mt-1 text-caption text-fg-secondary">{why}</dd>}
    </div>
  );
}

export function LabSection({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-2">
        <span className="font-mono text-ion">{String(n).padStart(2, "0")}</span>
        <span className="text-hud text-fg-secondary">{title}</span>
      </h4>
      {children}
    </section>
  );
}

export function Prompt({ label = "Prompt", text }: { label?: string; text: string }) {
  return <CopyBlock label={label} text={text.trim()} />;
}

/** "What to look for" list. Wrap planted traps in <Trap> to flag them. */
export function LookFor({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6">
      <h4 className="mb-2 flex items-center gap-2">
        <ListChecks aria-hidden className="size-4 text-ion" />
        <span className="text-hud text-fg-secondary">What to look for</span>
      </h4>
      <div className="max-w-[65ch] [&_li]:ml-5 [&_li]:list-disc [&_li]:marker:text-fg-muted [&_li+li]:mt-1.5 [&_li:has([data-trap])]:list-none [&_li:has([data-trap])]:rounded-md [&_li:has([data-trap])]:bg-warning-soft [&_li:has([data-trap])]:px-3 [&_li:has([data-trap])]:py-2">
        {children}
      </div>
    </div>
  );
}

/**
 * Marks a planted trap inside a <LookFor> list item (DESIGN §5.6): warning icon, the label
 * "Planted trap" and a warning-tinted row, so it never relies on color alone.
 * Use `- <Trap /> **What's wrong.** Detail` or wrap the item text: `- <Trap>text</Trap>`.
 */
export function Trap({ children }: { children?: ReactNode }) {
  return (
    <>
      <span data-trap className="mr-2 inline-flex items-center gap-1 align-baseline text-hud text-warning">
        <TriangleExclamationPoint aria-hidden className="size-3.5 self-center" /> Planted trap
        <span className="sr-only">:</span>
      </span>
      {children}
    </>
  );
}
