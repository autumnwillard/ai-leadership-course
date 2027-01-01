import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { InChat } from "./in-chat";
import { LabFiles } from "./lab-files";
import { LabWhere } from "./lab-where";
import { PREFS_SCRIPT } from "@/lib/prefs";

const A = { name: "a.md", text: "Notes <b>" };
const B = { name: "b.csv", text: "x,y" };

it("lists each file with its buttons, and only offers to copy them all when there are several", () => {
  const two = renderToStaticMarkup(<LabFiles files={[A, B]} />);
  expect(two).toContain("Copy all 2 files");
  for (const verb of ["Read", "Copy", "Download"]) for (const f of [A, B]) expect(two).toContain(`aria-label="${verb} ${f.name}"`);
  expect(two).toContain("Notes &lt;b&gt;");
  const one = renderToStaticMarkup(<LabFiles files={[A]} later={[B]} />);
  expect(one).not.toContain("Copy all");
  expect(one.indexOf("don&#x27;t paste this one yet")).toBeLessThan(one.indexOf("b.csv"));
});

it("offers both versions, with the terminal first and chosen until the browser says otherwise", () => {
  const html = renderToStaticMarkup(<LabWhere />);
  expect(html.match(/type="radio"/g)).toHaveLength(2);
  expect(html).toMatch(/checked=""[^>]*value="terminal"|value="terminal"[^>]*checked=""/);
});

it("says so when a chat version isn't in a lab", () => {
  expect(() => renderToStaticMarkup(<InChat files={["a.md"]}>steps</InChat>)).toThrow(/directly inside an <AgentLab>/);
});

it("the inline script applies the saved choices before the page shows", () => {
  const run = (saved: Record<string, string>) => {
    const dataset: Record<string, string> = {};
    const store = { getItem: (k: string) => saved[k] ?? null };
    new Function("document", "localStorage", "sessionStorage", "location", "matchMedia", PREFS_SCRIPT)({ documentElement: { dataset, classList: { add() {} } } }, store, store, { pathname: "/m" }, () => ({ matches: false }));
    return dataset;
  };
  expect(run({})).toEqual({});
  expect(run({ "sb-lab-in": "chat" })).toEqual({ labIn: "chat" });
  expect(run({ "sb-lab-in": "nonsense", "sb-labs": "off" })).toEqual({ labs: "off" });
});
