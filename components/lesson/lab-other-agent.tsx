import Link from "next/link";
import type { LabMeta } from "@/lib/content";
import { CopyBlock } from "./copy-block";

const SET_TO: Record<LabMeta["mode"], string> = {
  manual: "Set it to ask you before it changes a file or runs a command. Claude's app calls that Manual.",
  acceptEdits: "Set it so that it can change files in this folder without asking each time. Claude's app calls that Accept edits.",
  plan: "Set it to make a plan first. Claude's app calls that Plan, and most agents have something like it.",
};

/**
 * The setup for somebody who isn't using Claude Code in a terminal: copy the folder, then open it in an app
 * or start another agent there. Labs that only work in a terminal don't get it (`agent: cli` in module.yaml).
 */
export function LabOtherAgent({ agent, mode, folder, notes, copy, hidden }: { agent: "any" | "claude"; mode: LabMeta["mode"]; folder: string; notes: boolean; copy: string; hidden: string[] }) {
  const any = agent === "any";
  return (
    <details className="lab-other">
      <summary>{any ? "Using a desktop app, or a different agent?" : "Using Claude's desktop app?"}</summary>
      <div className="lab-other-body">
        <p>
          Paste this into a terminal instead of the command above. It copies the lab folder and goes there, but it doesn&apos;t start Claude Code.
          {any && notes && " It also saves a copy of the lab's notes as AGENTS.md, the name that many other agents look for."}
        </p>
        <CopyBlock label="Copy the folder · shell" text={copy} shell />
        <ol>
          <li>
            In Claude&apos;s app, go to the Code tab, start a new session, choose Local and open the folder <code>{folder}</code>. The{" "}
            <code>~</code> stands for your home folder.
            {any && " In another app, open the same folder. In a terminal, you're already there, so start your agent."}
          </li>
          <li>{SET_TO[mode]}</li>
          <li>
            Follow the steps below. When one tells you to leave and run <code>claude</code> again, start a new {any ? "conversation" : "session"} in
            the same folder. When one gives you a command to type, use a terminal{!any && " or the app's terminal pane"}.
            {any && (
              <>
                {" "}
                If it starts with <code>!</code>, leave that out. Your agent won&apos;t see the result unless you paste it in.
              </>
            )}
          </li>
          <li>
            To start over, close the {any ? "conversation" : "session"}, delete the folder <code>{folder.split("/").slice(0, 3).join("/")}</code> and use this
            command again. The one under “Start over” opens Claude Code in a terminal.
          </li>
        </ol>
        {any && hidden.length > 0 && (
          <p>
            You&apos;ll check the work with {hidden.map((f, i) => (
              <span key={f}>
                {i > 0 && (i === hidden.length - 1 ? " and " : ", ")}
                <code>{f}</code>
              </span>
            ))}
            , so the agent shouldn&apos;t look there. Claude Code is blocked from reading {hidden.length > 1 ? "them" : "it"}. Other agents are only
            asked not to, so look at what yours opened.
          </p>
        )}
        {any && (
          <p>
            <Link href="/labs#other-agents">What these things are called in other agents</Link>
          </p>
        )}
      </div>
    </details>
  );
}
