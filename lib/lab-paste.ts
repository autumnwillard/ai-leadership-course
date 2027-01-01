export type LabFile = {
  /** The file's own name. A chatbot doesn't see the folder it came from. */
  name: string;
  text: string;
};

/** Several files as one thing to paste, each under its name. Client-safe. */
export const joinFiles = (files: LabFile[]) => files.map((f) => `=== ${f.name} ===\n\n${f.text.trim()}\n`).join("\n");
