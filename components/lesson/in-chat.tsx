import type { ReactNode } from "react";

export type InChatProps = {
  /** Files in the lab's folder that the learner gives the chatbot, if any. Only these reach the page. */
  files?: string[];
  /** Files for a later step. They're listed apart, and "Copy all" leaves them out. */
  later?: string[];
  /** The steps, prompts and what to look for, written for a chatbot. */
  children: ReactNode;
};

/**
 * The chat version of a lab, inside its `<AgentLab>` (docs/LESSON-GUIDE.md). AgentLab takes it out of
 * its children and renders it, because it needs the lab's folder.
 */
export function InChat({ files = [] }: InChatProps): ReactNode {
  throw new Error(`<InChat files={${JSON.stringify(files)}}> must be directly inside an <AgentLab>`);
}
