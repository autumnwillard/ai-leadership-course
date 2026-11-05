import type { ComponentProps } from "react";
import type { MDXComponents } from "mdx/types";
import { Step } from "@/components/lesson/step";
import { Check } from "@/components/lesson/check";
import { Callout } from "@/components/lesson/callout";
import { AgentLab, Prompt, LookFor } from "@/components/lesson/agent-lab";
import { Term } from "@/components/glossary/term";
import { Timeline } from "@/components/lesson/timeline";
import { Diagnostic } from "@/components/quiz/diagnostic";

const components: MDXComponents = {
  Step,
  Check,
  Predict: (props: ComponentProps<typeof Check>) => <Check {...props} predict />,
  Callout,
  AgentLab,
  Prompt,
  LookFor,
  Term,
  Timeline,
  Diagnostic,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
