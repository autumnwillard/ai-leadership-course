import type { ComponentProps } from "react";
import type { MDXComponents } from "mdx/types";
import { Step } from "@/components/lesson/step";
import { Check } from "@/components/lesson/check";
import { Callout } from "@/components/lesson/callout";
import { AgentLab, Prompt, LookFor, Trap } from "@/components/lesson/agent-lab";
import { InChat } from "@/components/lesson/in-chat";
import { Compare, Side } from "@/components/lesson/compare";
import { Scenario } from "@/components/lesson/scenario";
import { WeeklyJob, YourJob } from "@/components/course/weekly-job";
import { Term } from "@/components/glossary/term";
import { Timeline } from "@/components/lesson/timeline";
import { WriteThenCompare } from "@/components/lesson/write-then-compare";
import { Diagnostic } from "@/components/quiz/diagnostic";
import { LarkspurToy } from "@/components/toys/larkspur-toy";
import { NotesToy } from "@/components/toys/notes-toy";
import { QueueToy } from "@/components/toys/queue-toy";
import { TriggerToy } from "@/components/toys/trigger-toy";
import { TrustToy } from "@/components/toys/trust-toy";
import { DecisionFlow } from "@/components/visuals/holo";

const components: MDXComponents = {
  Step,
  Check,
  Predict: (props: ComponentProps<typeof Check>) => <Check {...props} predict />,
  Callout,
  AgentLab,
  InChat,
  Prompt,
  LookFor,
  Trap,
  Compare,
  Side,
  WriteThenCompare,
  Scenario,
  Term,
  Timeline,
  Diagnostic,
  WeeklyJob,
  YourJob,
  LarkspurToy,
  NotesToy,
  QueueToy,
  TriggerToy,
  TrustToy,
  DecisionFlow,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
