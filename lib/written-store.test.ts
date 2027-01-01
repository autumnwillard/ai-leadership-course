import { beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.fn();
const remove = vi.fn();
vi.mock("@/app/actions", () => ({ saveWrittenAnswer: save, deleteWrittenAnswer: remove }));

const { deleteAnswer, editDraft, saveDraft } = await import("./written-store");
const { MAX_ANSWER } = await import("./written");

/** An answer from the server that arrives when the test says so. */
function pending() {
  let resolve!: (v: unknown) => void;
  save.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
  return () => (resolve({ ok: true, at: 1 }), vi.advanceTimersByTimeAsync(0));
}
const texts = () => save.mock.calls.map(([c]) => c.text);

describe("saving what they write", () => {
  let id = "";
  let n = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    save.mockReset().mockResolvedValue({ ok: true, at: 1 });
    remove.mockReset().mockResolvedValue({ at: 2 });
    id = `test.${n++}`;
  });

  it("waits for a pause, then saves once", async () => {
    editDraft(id, "H");
    await vi.advanceTimersByTimeAsync(300);
    editDraft(id, "Hi");
    await vi.advanceTimersByTimeAsync(300);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(texts()).toEqual(["Hi"]);
    await saveDraft(id);
    expect(save).toHaveBeenCalledTimes(1); // nothing new
  });

  it("saves the newest text when they leave while an older save is running", async () => {
    const answer = pending();
    editDraft(id, "one");
    saveDraft(id);
    editDraft(id, "one two");
    saveDraft(id);
    expect(texts()).toEqual(["one"]); // never two at once
    await answer();
    expect(texts()).toEqual(["one", "one two"]);
  });

  it("keeps trying while the server can't be reached", async () => {
    save.mockRejectedValueOnce(new Error("fetch failed"));
    editDraft(id, "keep me");
    await saveDraft(id);
    await vi.advanceTimersByTimeAsync(5000);
    expect(texts()).toEqual(["keep me", "keep me"]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("never sends, or cuts, an answer that's too long", async () => {
    editDraft(id, "x".repeat(MAX_ANSWER + 1));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(save).not.toHaveBeenCalled();
    editDraft(id, "x".repeat(MAX_ANSWER));
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("doesn't bring a deleted answer back", async () => {
    editDraft(id, "old");
    await deleteAnswer(id);
    await vi.advanceTimersByTimeAsync(10_000);
    await saveDraft(id);
    expect(save).not.toHaveBeenCalled();
  });
});
