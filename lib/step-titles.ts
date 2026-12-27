/** A short title per step for the rail, read from the MDX source: the step's first `##`
 * heading, else a callout title or bold lead-in, else what the step holds. */
export function stepTitlesFromSource(source: string): string[] {
  const chunks = source.split(/^<Step>\s*$/m);
  if (chunks.length < 2) return [];
  const steps = chunks.slice(1);
  steps[0] = chunks[0] + steps[0];
  const clean = (t: string) => t.replace(/[*_`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/:$/, "").trim();
  return steps.map((body, i) => {
    const h = body.match(/^##\s+(.+)$/m) ?? body.match(/<Callout[^>]*\btitle="([^"]+)"/) ?? body.match(/^\*\*([^*]+?)\*\*/m);
    if (h) return clean(h[1]);
    if (/<AgentLab\b/.test(body)) return "Agent lab";
    if (/<Scenario\b/.test(body)) return "Scenario";
    if (/<(Check|Predict)\b/.test(body)) return "Check";
    return `Step ${i + 1}`;
  });
}
