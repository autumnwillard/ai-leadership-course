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
