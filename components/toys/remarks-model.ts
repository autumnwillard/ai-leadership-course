/** "Ten comments on one small change" (E3.1). An AI reviewer's comments, one at a time. One of them matters. */
export type Kind = "taste" | "wrong" | "real";
export type Remark = { text: string; kind: Kind; /** Minutes to act on it. */ fix: number };
export const READ = 1;
export const REMARKS: Remark[] = [
  { text: "The name \"msg\" could be clearer. Consider \"message\".", kind: "taste", fix: 3 },
  { text: "Consider adding a note that explains what this step does.", kind: "taste", fix: 3 },
  { text: "This might text the client twice if the clinic cancels twice.", kind: "wrong", fix: 20 },
  { text: "Consider keeping the words of the text in a separate file.", kind: "taste", fix: 10 },
  { text: "There are two blank lines here. One is enough.", kind: "taste", fix: 2 },
  { text: "This step could be split into two smaller ones.", kind: "taste", fix: 10 },
  { text: "If the client has no phone number, this stops at step 2.", kind: "real", fix: 10 },
  { text: "Consider a shorter way to write \"is canceled\".", kind: "taste", fix: 3 },
  { text: "Consider a test for clinics with very long names.", kind: "taste", fix: 10 },
  { text: "The text could sound friendlier.", kind: "taste", fix: 5 },
];
export const REAL = REMARKS.findIndex((r) => r.kind === "real");
/** `fixed[i]` is whether you had comment i fixed. */
export function tally(fixed: readonly boolean[]) {
  const minutes = fixed.reduce((sum, f, i) => sum + READ + (f ? REMARKS[i].fix : 0), 0);
  const needed = fixed[REAL] ? REMARKS[REAL].fix + READ : 0;
  return { minutes, caught: !!fixed[REAL], wasted: minutes - needed, others: fixed.filter((f, i) => f && i !== REAL).length };
}
