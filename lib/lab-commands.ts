import path from "node:path";

const LABS_HOME = "~/starboard-labs";

export type LabMode = "manual" | "acceptEdits" | "plan";

/** Single-quotes a path for POSIX shells (bash, zsh). */
function shq(s: string) {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** The files a lab's Claude Code settings keep the agent from reading, e.g. an answer key. */
export function hiddenFiles(settings: string): string[] {
  const deny: string[] = JSON.parse(settings).permissions?.deny ?? [];
  return deny.flatMap((rule) => /^Read\(\/(.+?)(?:\/\*\*)?\)$/.exec(rule)?.[1] ?? []);
}

/**
 * Labs run from a copy in ~/starboard-labs, outside the course repo, so Claude Code doesn't
 * load the repo's own CLAUDE.md (developer instructions for this app). `folder` may name a
 * subfolder (e.g. `u2-3-mcp-in-practice/desk`): the whole top-level lab folder is copied and
 * the session starts in the subfolder. The start command never overwrites an existing copy.
 * Sessions start in an explicit permission mode, because Claude Code's built-in default has changed
 * before and several labs depend on seeing (or not seeing) prompts.
 */
export function labCommands(labsDir: string, folder: string, mode: LabMode = "manual", hidden: string[] = []) {
  if (!/^[\w-]+(\/[\w-]+)*$/.test(folder)) throw new Error(`Lab folder "${folder}" must be a plain relative path`);
  const root = folder.split("/")[0];
  const src = shq(path.join(labsDir, root));
  const copy = `${LABS_HOME}/${root}`;
  const go = `cd ${LABS_HOME}/${folder} && claude --permission-mode ${mode}`;
  const copyOnce = `mkdir -p ${LABS_HOME} && { test -d ${copy} || cp -R ${src} ${LABS_HOME}/; } && cd ${LABS_HOME}/${folder}`;
  const keepOut = hidden.length ? `; echo ${shq(`- Do not open or search ${hidden.join(", ")}. The person doing the lab checks the work with it.`)}` : "";
  return {
    /** Where the copy ends up, to open as a folder in an app. */
    folder: `${LABS_HOME}/${folder}`,
    /** Copies the lab and goes there, without starting an agent. */
    copy: copyOnce,
    /** The same for agents that read AGENTS.md, which don't know the lab's Claude Code rules about files to leave alone. */
    copyForOthers: `${copyOnce} && { cat CLAUDE.md${keepOut}; } > AGENTS.md`,
    start: `mkdir -p ${LABS_HOME} && { test -d ${copy} || cp -R ${src} ${LABS_HOME}/; } && ${go}`,
    reset: `rm -rf ${copy} && mkdir -p ${LABS_HOME} && cp -R ${src} ${LABS_HOME}/ && ${go}`,
  };
}
