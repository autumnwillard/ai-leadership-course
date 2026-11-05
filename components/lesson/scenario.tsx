import { Suspense } from "react";
import { getScenario } from "@/lib/scenario-loader";
import { getScenarioProgress } from "@/lib/progress";
import { ScenarioPlayer } from "./scenario-player";

/**
 * `<Scenario id="..."/>` in MDX: the branching decision simulator (SPEC §4.2, DESIGN §5.5).
 * Content comes from `content/scenarios/<id>.yaml`; saved progress resumes mid-scenario.
 */
export function Scenario({ id }: { id: string }) {
  return (
    <Suspense fallback={<div aria-hidden className="not-prose my-10 h-96 rounded-md bg-surface-1" />}>
      <ScenarioLoaded id={id} />
    </Suspense>
  );
}

async function ScenarioLoaded({ id }: { id: string }) {
  const [{ scenario, objectives }, saved] = await Promise.all([getScenario(id), getScenarioProgress(id)]);
  return <ScenarioPlayer scenario={scenario} objectives={objectives} saved={saved} />;
}
