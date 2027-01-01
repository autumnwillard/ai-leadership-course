import { Children, isValidElement, type ReactNode } from "react";
import { Step } from "@/components/lesson/step";

/**
 * Renders an MDX module's content on the server and splits its top-level nodes
 * into steps at each <Step>. Content before the first <Step> joins step one;
 * stray content after a <Step> joins that step.
 */
export function splitSteps(Content: (props: object) => ReactNode): ReactNode[] {
  const tree = Content({});
  const nodes = isValidElement<{ children?: ReactNode }>(tree) ? tree.props.children : tree;
  const steps: ReactNode[][] = [];
  let current: ReactNode[] = [];
  let hasStep = false;
  for (const node of Children.toArray(nodes)) {
    if (typeof node === "string" && node.trim() === "") continue;
    const isStep = isValidElement(node) && node.type === Step;
    if (isStep && hasStep) {
      steps.push(current);
      current = [];
    }
    current.push(node);
    hasStep ||= isStep;
  }
  if (current.length) steps.push(current);
  return steps.map((s, i) => <div key={i}>{s}</div>);
}

type Props = { id?: unknown; question?: unknown; options?: unknown; prompt?: unknown; checklist?: unknown; children?: ReactNode };

/**
 * Ids of every check-like element (`<Check>`, `<Predict>`: props `id`, `question`, `options`)
 * in a rendered tree, so their saved answers can be loaded without knowing the components.
 */
export const collectCheckIds = (nodes: ReactNode) =>
  collectIds(nodes, (p) => typeof p.question === "string" && Array.isArray(p.options));

/** Ids of every `<WriteThenCompare>` (props `id`, `prompt`, `checklist`) in a rendered tree. */
export const collectExerciseIds = (nodes: ReactNode) =>
  collectIds(nodes, (p) => typeof p.prompt === "string" && Array.isArray(p.checklist));

function collectIds(nodes: ReactNode, matches: (props: Props) => boolean): string[] {
  const ids: string[] = [];
  const walk = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement<Props>(child)) return;
      if (typeof child.props.id === "string" && matches(child.props)) ids.push(child.props.id);
      walk(child.props.children);
    });
  };
  walk(nodes);
  return ids;
}
