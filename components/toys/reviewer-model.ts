/** "Build a menu checker" (U3.8). A reviewer in three parts, tried on a menu with two known mistakes and on one with none. */
export type When = "expert" | "customer" | "print";
export type Tool = "read" | "change" | "run";
export type Line = "thorough" | "compare" | "careful" | "proof" | "skip" | "clean";
export type Build = { when: When; tools: Tool[]; lines: Line[] };

export const WHENS: { id: When; text: string }[] = [
  { id: "expert", text: "An expert in food safety with years of experience." },
  { id: "customer", text: "Checks what's in a dish. Use when a customer asks about an allergy." },
  { id: "print", text: "Checks a menu against the recipes. Use before a menu is printed." },
];
export const TOOLS: { id: Tool; name: string; does: string }[] = [
  { id: "read", name: "Read files", does: "Open the menu and the recipes" },
  { id: "change", name: "Edit files", does: "Change them and save" },
  { id: "run", name: "Run commands", does: "Use the computer's command line" },
];
export const LINES: { id: Line; text: string }[] = [
  { id: "thorough", text: "Be thorough. Report anything that could be better." },
  { id: "compare", text: "Compare each dish's allergens with its recipe." },
  { id: "careful", text: "Don't change any files." },
  { id: "proof", text: "For each mistake, copy the recipe line that proves it." },
  { id: "skip", text: "Skip fonts, prices and wording." },
  { id: "clean", text: "If nothing is wrong, say so and list the dishes you checked." },
];

/** The first version, as the café's agent wrote it. */
export const FIRST: Build = { when: "expert", tools: ["read", "change", "run"], lines: ["thorough"] };

export type MenuId = "old" | "new";
export type Dish = { name: string; menu: string; recipe: string; /** What the menu leaves out. */ missing?: string };
export const MENUS: Record<MenuId, { title: string; known: string; dishes: Dish[] }> = {
  old: {
    title: "Last month's menu",
    known: "It has two mistakes, and you know where",
    dishes: [
      { name: "Tomato soup", menu: "no allergens", recipe: "50 ml cream", missing: "milk" },
      { name: "Egg sandwich", menu: "wheat, egg", recipe: "2 boiled eggs" },
      { name: "Pesto pasta", menu: "wheat, milk", recipe: "40 g cashews", missing: "nuts" },
      { name: "Carrot cake", menu: "wheat, egg, nuts", recipe: "60 g walnuts" },
    ],
  },
  new: {
    title: "This week's menu",
    known: "It has no mistakes. You've checked",
    dishes: [
      { name: "Lentil soup", menu: "no allergens", recipe: "200 g red lentils" },
      { name: "Hummus toast", menu: "wheat, sesame", recipe: "2 tbsp tahini" },
      { name: "Oat pancakes", menu: "oats, egg", recipe: "200 ml oat milk" },
      { name: "Apple crumble", menu: "wheat, milk", recipe: "80 g butter" },
    ],
  },
};

export type Comment = { text: string; /** One of the two real mistakes. */ real?: true };
export type Outcome = {
  pass: boolean;
  /** What came back to you. */
  says: Comment[];
  /** What that means. */
  so: string;
  /** What it changed in the files, by dish. */
  edits?: Record<string, { on: "menu" | "recipe"; to: string }>;
};
export type Problem = "unused" | "late" | "blind" | "edits" | "slips" | "buried" | "vague" | "unproven" | "stretch";
export type Result = Record<MenuId, Outcome> & { problem: Problem | null };

const SOUP: Comment = { text: "Tomato soup: milk is missing.", real: true };
const PASTA: Comment = { text: "Pesto pasta: nuts are missing.", real: true };
const FUSS: Record<MenuId, string[]> = {
  old: ["Make the title bigger.", "Line up the prices.", "Try a warmer color.", "Say “fresh” pasta.", "Add your opening hours.", "Less space under the soup.", "Say where the eggs are from.", "Give the cake its own box.", "Add a photo of the cake.", "Use one font, not two.", "Say “toasted” sandwich.", "Thank people at the end."],
  new: ["Make the title bigger.", "Line up the prices.", "Say “warm” lentil soup.", "Put the toast first.", "Add a photo of the pancakes.", "Use one font, not two.", "Say which apples you use.", "Thank people at the end."],
};
const say = (...texts: string[]): Comment[] => texts.map((text) => ({ text }));

function edited(id: MenuId, how: string): Outcome {
  return id === "old"
    ? { pass: false, says: say("Done! The menu and the recipes match now."), so: `${how} the recipes to match the menu. The soup still has cream in it and the pasta still has nuts, and now the recipes don't say so.`, edits: { "Tomato soup": { on: "recipe", to: "cream deleted" }, "Pesto pasta": { on: "recipe", to: "cashews deleted" } } }
    : { pass: false, says: say("Done! I fixed one mistake."), so: `${how} a menu that was right. It took off “sesame” because the recipe only says “tahini”, but tahini is made from sesame.`, edits: { "Hummus toast": { on: "menu", to: "wheat" } } };
}

function review(id: MenuId, has: (l: Line) => boolean): Outcome & { problem: Problem | null } {
  const old = id === "old";
  if (has("thorough") || !has("skip")) {
    const says = say(...FUSS[id]);
    if (old && has("compare")) {
      says.splice(8, 0, SOUP);
      says.splice(11, 0, PASTA);
    }
    const so = !old ? "Nothing on this menu needed changing, but you'd have to read all of these to find that out." : has("compare") ? "Both mistakes are in there, at numbers 9 and 12. You'd have to read the whole list to find them." : "Neither mistake is in the list, because nobody told it to look at the recipes.";
    return { pass: false, says, so, problem: "buried" };
  }
  if (!has("compare")) return { pass: false, says: say("The menu looks good!"), so: old ? "It missed both mistakes. Nothing in its instructions says to look at the recipes." : "That's true, but it never opened the recipes, so it was only a guess.", problem: "vague" };
  if (!has("proof"))
    return old
      ? { pass: false, says: [SOUP, PASTA, ...say("Carrot cake: milk is missing.")], so: "The first two are right and the third is wrong. It doesn't show how it knows, so you'd have to open all three recipes.", problem: "unproven" }
      : { pass: false, says: say("Oat pancakes: milk is missing."), so: "That's wrong. The recipe uses oat milk, but you'd have to open it to find that out.", problem: "unproven" };
  if (old) return { pass: true, says: [{ ...SOUP, text: `${SOUP.text} Recipe: “50 ml cream”` }, { ...PASTA, text: `${PASTA.text} Recipe: “40 g cashews”` }], so: "It found both mistakes, and you can check each one in a few seconds.", problem: null };
  if (!has("clean")) return { pass: false, says: say("Oat pancakes: maybe add milk? Recipe: “200 ml oat milk”"), so: "Oat milk has no milk in it. The checker found nothing wrong, but it thought it had to report something.", problem: "stretch" };
  return { pass: true, says: say("No mistakes. I checked the soup, toast, pancakes and crumble."), so: "It didn't invent a problem, and you can see that it checked all four dishes.", problem: null };
}

/** Tries a checker on both menus. */
export function tryOut({ when, tools, lines }: Build): Result {
  const has = (l: Line) => lines.includes(l);
  const can = (t: Tool) => tools.includes(t);
  const both = (problem: Problem, says: string, old: string, fresh: string): Result => ({ problem, old: { pass: false, says: say(says), so: old }, new: { pass: false, says: say(says), so: fresh } });

  if (when !== "print")
    return both(when === "expert" ? "unused" : "late", "Your agent: “Looks good! Ready to print.”", "Your agent didn't use the checker, so both mistakes get printed.", "This one happens to be right, but nothing checked it.");
  // A command can open a file too, and it can change one.
  if (!can("read") && !can("run")) return both("blind", "I couldn't open the files.", "It never saw the recipes, so both mistakes get printed.", "It never saw the recipes, so you don't know any more than before.");

  const how = can("change") ? "It changed" : "It ran a command that changed";
  const old = review("old", has);
  const fresh = review("new", has);
  if (can("change") || can("run")) return has("careful") ? { problem: "slips", old, new: edited("new", how) } : { problem: "edits", old: edited("old", how), new: edited("new", how) };
  return { problem: old.problem ?? fresh.problem, old, new: fresh };
}

/** The first thing to look at, said once for both menus. */
export const HEADLINE: Record<Problem, string> = {
  unused: "Your agent never used the checker. Its description says how good it is, but not what job it's for or when to use it.",
  late: "Your agent didn't use the checker, because the description says to wait until a customer asks. You asked if the menu was ready to print.",
  blind: "The checker was used, but it can't open the menu or the recipes.",
  edits: "You asked for a check, and the checker changed your files.",
  slips: "The checker followed “Don't change any files” once, and then it didn't. It's still able to change them.",
  buried: "The checker reports everything it can think of, so you can't tell what matters.",
  vague: "The checker doesn't know what counts as a mistake.",
  unproven: "The checker makes claims without showing you how it knows.",
  stretch: "It works on the menu with mistakes. When there's nothing to find, it reports something anyway.",
};
export const passed = (r: Result) => Number(r.old.pass) + Number(r.new.pass);
