import path from "node:path";

const LABS_HOME = "~/starboard-labs";

/** Single-quotes a path for POSIX shells (bash, zsh). */
function shq(s: string) {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/**
 * Labs run from a copy in ~/starboard-labs, outside the course repo, so Claude Code doesn't
 * load the repo's own CLAUDE.md (developer instructions for this app). `folder` may name a
 * subfolder (e.g. `u2-4-mcp-in-practice/desk`): the whole top-level lab folder is copied and
 * the session starts in the subfolder. The start command never overwrites an existing copy.
 */
export function labCommands(labsDir: string, folder: string) {
  if (!/^[\w-]+(\/[\w-]+)*$/.test(folder)) throw new Error(`Lab folder "${folder}" must be a plain relative path`);
  const root = folder.split("/")[0];
  const src = shq(path.join(labsDir, root));
  const copy = `${LABS_HOME}/${root}`;
  const go = `cd ${LABS_HOME}/${folder} && claude`;
  return {
    start: `mkdir -p ${LABS_HOME} && { test -d ${copy} || cp -R ${src} ${LABS_HOME}/; } && ${go}`,
    reset: `rm -rf ${copy} && mkdir -p ${LABS_HOME} && cp -R ${src} ${LABS_HOME}/ && ${go}`,
  };
}
