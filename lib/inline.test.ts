import { describe, expect, it } from "vitest";
import { paragraphs, splitInlineCode } from "./inline";

describe("splitInlineCode", () => {
  it("leaves plain text alone", () => {
    expect(splitInlineCode("Run the setup script.")).toEqual([{ code: false, text: "Run the setup script." }]);
  });

  it("splits code spans out of text", () => {
    expect(splitInlineCode("type `! bash setup.sh` and press `Enter`.")).toEqual([
      { code: false, text: "type " },
      { code: true, text: "! bash setup.sh" },
      { code: false, text: " and press " },
      { code: true, text: "Enter" },
      { code: false, text: "." },
    ]);
  });

  it("keeps an unmatched backtick as text", () => {
    expect(splitInlineCode("a ` b")).toEqual([{ code: false, text: "a ` b" }]);
  });
});

describe("paragraphs", () => {
  it("splits on blank lines and joins wrapped lines", () => {
    expect(paragraphs("One\nline.\n\n  Two.\n")).toEqual(["One line.", "Two."]);
  });
});
