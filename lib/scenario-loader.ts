import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { getModule } from "./content";
import { parseScenario, type Scenario } from "./scenarios";

/** A scenario from `content/scenarios/<id>.yaml`, validated, with its objectives' text. */
export async function getScenario(id: string): Promise<{ scenario: Scenario; objectives: Record<string, string> }> {
  "use cache";
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error(`Invalid scenario id "${id}"`);
  const rel = `content/scenarios/${id}.yaml`;
  const scenario = parseScenario(parse(await readFile(path.join(process.cwd(), rel), "utf8")), rel);
  if (scenario.id !== id) throw new Error(`${rel} has id "${scenario.id}"`);
  const mod = await getModule(scenario.module);
  if (!mod) throw new Error(`${rel}: unknown module "${scenario.module}"`);
  const known = new Map(mod.objectives.map((o) => [o.id, o.text]));
  for (const o of scenario.objectives) {
    if (!known.has(o)) throw new Error(`${rel}: objective "${o}" is not in ${scenario.module}/module.yaml`);
  }
  return { scenario, objectives: Object.fromEntries(scenario.objectives.map((o) => [o, known.get(o)!])) };
}
