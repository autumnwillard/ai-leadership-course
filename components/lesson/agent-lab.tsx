import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Children, isValidElement, type ReactNode } from "react";
import { Cpu, FlaskConical, Gauge, ListChecks, MonitorSmartphone, ShieldCheck, Timer, TriangleExclamationPoint } from "lucide-react";
import { getAllLabs, getTiers, type LabMeta } from "@/lib/content";
import { AgentTag, LabTag } from "@/components/course/lab-tag";
import { hiddenFiles, labCommands } from "@/lib/lab-commands";
import { readLabFiles } from "@/lib/lab-files";
import { CopyBlock } from "./copy-block";
import { CheckBack } from "./check-back";
import { InChat, type InChatProps } from "./in-chat";
import { InlineText } from "./inline-text";
import { LabFiles } from "./lab-files";
import { LabGate } from "./lab-gate";
import { LabOtherAgent } from "./lab-other-agent";
import { LabWhere } from "./lab-where";
import "./blocks.css";

const AGENT_VALUE: Record<LabMeta["agent"], string> = {
  any: "Any agent on your computer",
  claude: "Claude Code, in a terminal or the app",
  cli: "Claude Code in a terminal",
};

const whereValue = ({ where, agent }: LabMeta) => (where === "chat" ? "Chat" : AGENT_VALUE[agent] + (where === "either" ? ", or a chatbot" : ""));

const EFFORT_BARS: Record<LabMeta["effort"], number> = { any: 0, low: 1, medium: 2, high: 3, max: 3 };

const DEFAULT_QUESTIONS = [
  "What did the agent do well?",
  "What did you have to fix or redirect?",
  "Would you delegate this again? What would you change in your brief?",
];

/**
 * The "Try it with an agent" card (SPEC §4.5, DESIGN §5.6). Lab metadata (where,
 * tier, effort, folder) lives in module.yaml; prompts and what-to-look-for come
 * from MDX children. A lab with an `<InChat>` among its children has two versions, and the learner
 * chooses one (lab-where.tsx).
 */
export async function AgentLab({
  id,
  goal,
  setup,
  permissions = "Manual (the agent asks before editing files or running commands)",
  questions = DEFAULT_QUESTIONS,
  privacy = "Use only the fictional data in this lab, never real customer data.",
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
  /** What to keep out of the lab, when the learner brings their own material. */
  privacy?: string;
  children: ReactNode;
}) {
  const [labs, { tiers }] = await Promise.all([getAllLabs(), getTiers()]);
  const entry = labs.find((l) => l.lab.id === id);
  if (!entry) throw new Error(`<AgentLab id="${id}"> has no matching lab in any module.yaml`);
  const { lab, module } = entry;
  const tier = tiers[lab.tier];
  const labsDir = path.join(process.cwd(), "labs");
  const { chat, steps } = splitChat(children);
  if (!!chat !== lab.chat) throw new Error(`Lab "${id}": set \`chat: true\` in module.yaml when it has an <InChat>, and only then`);
  const settings = lab.folder && path.join(labsDir, lab.folder, ".claude/settings.json");
  const hidden = settings && existsSync(settings) ? hiddenFiles(readFileSync(settings, "utf8")) : [];
  const cmds = lab.folder ? labCommands(labsDir, lab.folder, lab.mode, hidden) : undefined;
  // Without notes (E2.2, where the learner writes them) there's nothing to save as AGENTS.md.
  const hasNotes = !!lab.folder && existsSync(path.join(labsDir, lab.folder, "CLAUDE.md"));
  const folderCmd = cmds?.start;
  const bars = EFFORT_BARS[lab.effort];

  const card = (
      <section
        aria-labelledby={`lab-${id}`}
        className="not-prose lab hud-ticks"
      >
        <header className="lab-hd">
          <span className="lab-kicker">
            <FlaskConical aria-hidden className="size-4" /> Agent lab · <span className="num">{module.code}</span>
          </span>
          <span className="ml-auto flex flex-wrap items-center gap-3">
            <span className="num flex items-center gap-1 text-caption text-dim">
              <Timer aria-hidden className="size-3.5" /> ~{lab.minutes} min
            </span>
            <LabTag where={lab.where} agent={lab.agent} />
            {lab.where !== "chat" && <AgentTag agent={lab.agent} />}
          </span>
        </header>

        <div className="space-y-6 px-5 pb-6 pt-4">
          <div>
            <h3 id={`lab-${id}`} className="font-display text-h3 font-semibold text-fg">
              {lab.title}
            </h3>
            {goal && <p className="mt-1 text-dim">{goal}</p>}
          </div>

          {chat && <LabWhere />}

          <div>
            <p className="lab-sec-h mb-2">Mission parameters</p>
            <dl className="lab-params">
              <Param icon={<MonitorSmartphone aria-hidden className="size-3.5" />} term="Where" value={whereValue(lab)} why={lab.whereWhy} />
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

          <p className="flex items-start gap-2 text-ui text-dim">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              {privacy}
              {lab.where !== "chat" && (
                <span className={chat && "in-terminal"}>
                  {" "}
                  Permission mode: {permissions}.{cmds && " The setup command starts in the right mode."}
                </span>
              )}
            </span>
          </p>

          <div className={chat ? "in-terminal space-y-6" : "space-y-6"}>
            {(folderCmd || setup) && (
              <LabSection n={1} title="Setup">
                {cmds && (
                  <>
                    <CopyBlock label="Setup · shell" text={cmds.start} shell />
                    <p className="mt-2 max-w-[65ch] text-caption text-dim">
                      The lab runs from a copy in <code className="font-code">~/starboard-labs</code>, which keeps your lab separate from the course files.
                      On Windows, paste the command into Git Bash instead of PowerShell.
                    </p>
                  </>
                )}
                {cmds && lab.agent !== "cli" && (
                  <LabOtherAgent
                    agent={lab.agent}
                    mode={lab.mode}
                    folder={cmds.folder}
                    notes={hasNotes}
                    copy={lab.agent === "any" && hasNotes ? cmds.copyForOthers : cmds.copy}
                    hidden={hidden}
                  />
                )}
                {lab.elsewhere && (
                  <p className="mt-3 max-w-[65ch] text-ui text-dim">
                    <b className="text-fg">If you use a different agent:</b> <InlineText>{lab.elsewhere}</InlineText>
                  </p>
                )}
                {setup && (
                  <div className="mt-2 max-w-[65ch] [&_code]:bg-plate [&_code]:px-1 [&_code]:font-code [&_code]:text-[0.9em]">
                    <InlineText>{setup}</InlineText>
                  </div>
                )}
                {cmds && (
                  <div className="mt-4">
                    <p className="mb-2 max-w-[65ch] text-caption text-dim">
                      Start over: deletes your lab copy and copies a fresh one. This discards your changes to the lab copy.
                    </p>
                    <CopyBlock label="Start over · shell" text={cmds.reset} shell />
                  </div>
                )}
              </LabSection>
            )}

            <LabSection n={folderCmd || setup ? 2 : 1} title="Run it">
              <Steps>{steps}</Steps>
            </LabSection>
          </div>

          {chat && <ChatVersion labsDir={labsDir} folder={lab.folder!} chat={chat} />}

          <CheckBack labId={id} questions={questions} />
        </div>
      </section>
  );
  return chat ? card : <LabGate minutes={lab.minutes}>{card}</LabGate>;
}

/** Takes the chat version out of a lab's children. */
function splitChat(children: ReactNode) {
  const all = Children.toArray(children);
  const chat = all.find((c) => isValidElement<InChatProps>(c) && c.type === InChat);
  return { chat: isValidElement<InChatProps>(chat) ? chat.props : undefined, steps: chat ? all.filter((c) => c !== chat) : children };
}

const Steps = ({ children }: { children: ReactNode }) => (
  <div className="space-y-3 text-ink [&>p]:max-w-[65ch] [&_code]:bg-plate [&_code]:px-1 [&_code]:font-code [&_code]:text-[0.9em]">{children}</div>
);

function ChatVersion({ labsDir, folder, chat }: { labsDir: string; folder: string; chat: InChatProps }) {
  if (!chat.files?.length)
    return (
      <div className="in-chat space-y-6">
        <LabSection n={1} title="Run it">
          <Steps>{chat.children}</Steps>
        </LabSection>
      </div>
    );
  return (
    <div className="in-chat space-y-6">
      <LabSection n={1} title="Give it the files">
        <p className="mb-3 max-w-[65ch] text-ink">
          Start a new chat in any chatbot. It can&apos;t open a folder on your computer, so copy the text below and paste it into the
          message box. If your chatbot takes attachments, you can download the files and attach them instead. Don&apos;t send it yet.
          The prompt goes in the same message.
        </p>
        <LabFiles files={readLabFiles(labsDir, folder, chat.files)} later={readLabFiles(labsDir, folder, chat.later ?? [])} />
      </LabSection>
      <LabSection n={2} title="Run it">
        <Steps>{chat.children}</Steps>
      </LabSection>
    </div>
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
    <div className="lab-param">
      <dt>
        {icon} {term}
      </dt>
      <dd className={`mt-1 flex items-center gap-2 font-semibold ${muted ? "text-dim" : "text-fg"}`}>
        {meter !== undefined && meter > 0 && (
          <span aria-hidden className="lab-meter">
            {[1, 2, 3].map((i) => (
              <i key={i} className={i <= meter ? "on" : ""} />
            ))}
          </span>
        )}
        {value}
      </dd>
      {detail && <dd className="num text-caption text-dim">{detail}</dd>}
      {why && <dd className="mt-1 text-caption text-dim">{why}</dd>}
    </div>
  );
}

export function LabSection({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="lab-sec-h mb-2">
        <span className="n">{String(n).padStart(2, "0")}</span>
        <span>{title}</span>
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
      <h4 className="lab-sec-h mb-2">
        <ListChecks aria-hidden className="size-4" />
        <span>What to look for</span>
      </h4>
      <div className="lab-look max-w-[65ch]">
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
      <span data-trap className="lab-trap">
        <TriangleExclamationPoint aria-hidden className="size-3.5 self-center" /> Planted trap
        <span className="sr-only">:</span>
      </span>
      {children}
    </>
  );
}
