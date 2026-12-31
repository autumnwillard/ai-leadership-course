// Stops a change that switches a test off.
// Owner: Lena. Added after the same review comment came up twice in a month.

/** The folders this check looks in. */
export const folders = ["tests"];

/** Takes the text of one file. Returns one { line, message } for each problem, or an empty list. */
export function find(source) {
  return source.split("\n").flatMap((text, i) =>
    /\btest\.(skip|todo)\(/.test(text)
      ? [{ line: i + 1, message: "This test is switched off. Fix it, or delete it and say why in the change." }]
      : [],
  );
}
