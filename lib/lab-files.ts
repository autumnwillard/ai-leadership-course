import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import type { LabFile } from "./lab-paste";


const PLAIN = /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/;
const TEXT = /\.(md|csv|txt|json)$/;

/**
 * Reads the files a lab lists in `<InChat files={[…]}>`, from its own folder in labs/. The page is
 * built with their text in it, so there's no address that serves files: the only ones a browser can
 * get are the ones a lesson names. A name that leads out of the folder fails the build.
 */
export function readLabFiles(labsDir: string, folder: string, files: string[]): LabFile[] {
  if (!PLAIN.test(folder)) throw new Error(`Lab folder "${folder}" must be a plain relative path`);
  const root = realpathSync(path.join(labsDir, folder));
  const out = files.map((file) => {
    if (!PLAIN.test(file) || !TEXT.test(file)) throw new Error(`Lab file "${file}" must be a plain relative path to a text file`);
    const real = realpathSync(path.join(root, file));
    if (!real.startsWith(root + path.sep)) throw new Error(`Lab file "${file}" is outside labs/${folder}`);
    return { name: path.basename(file), text: readFileSync(real, "utf8") };
  });
  if (new Set(out.map((f) => f.name)).size < out.length) throw new Error(`Two files in labs/${folder} have the same name, and a chatbot couldn't tell them apart`);
  return out;
}
