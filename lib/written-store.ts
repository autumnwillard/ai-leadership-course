import { useSyncExternalStore } from "react";
import { deleteWrittenAnswer, saveWrittenAnswer } from "@/app/actions";
import { MAX_ANSWER } from "./written";

/**
 * Saves what the learner writes as they type. It lives outside the components on purpose: a save
 * that's waiting or running carries on when they go to another page in the app, and the lesson
 * they come back to can show text that's newer than what its page was rendered with.
 */

const PAUSE_MS = 500; // after the last keystroke
const RETRY_MS = 5000; // after the server couldn't be reached

export type Draft = {
  text: string;
  /** When the server saved exactly this text. Missing until it has. */
  savedAt?: number;
  /** The last try failed. Stays set while they type, until a save works. */
  failed?: boolean;
};

const drafts = new Map<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const saving = new Set<string>();
const listeners = new Set<() => void>();
let lastSaved = 0;

const tooLong = (d: Draft) => d.text.length > MAX_ANSWER;
const unsaved = () => [...drafts].filter(([, d]) => d.savedAt === undefined);

function put(id: string, draft: Draft) {
  drafts.set(id, draft);
  listeners.forEach((l) => l());
}

function cancel(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
}

function schedule(id: string, ms: number) {
  cancel(id);
  timers.set(id, setTimeout(() => saveDraft(id), ms));
}

export function editDraft(id: string, text: string) {
  watchPage();
  put(id, { text, failed: drafts.get(id)?.failed });
  schedule(id, PAUSE_MS);
}

/** Saves now instead of after the pause. Does nothing when there's nothing new to save. */
export async function saveDraft(id: string) {
  cancel(id);
  if (saving.has(id)) return; // the running save picks up the newer text when it's done
  saving.add(id);
  try {
    for (;;) {
      const draft = drafts.get(id);
      if (!draft || draft.savedAt !== undefined || tooLong(draft)) return;
      let result: Awaited<ReturnType<typeof saveWrittenAnswer>> | undefined;
      try {
        result = await saveWrittenAnswer({ id, text: draft.text });
      } catch {
        // The course isn't running, or it was restarted. Keep the text and keep trying.
      }
      if (result?.ok) lastSaved = Math.max(lastSaved, result.at);
      const now = drafts.get(id);
      if (now === draft) {
        put(id, result?.ok ? { text: draft.text, savedAt: result.at } : { text: draft.text, failed: true });
        if (!result) schedule(id, RETRY_MS);
        return;
      }
      // They typed more meanwhile. Save that after their next pause, or now if that has passed.
      if (timers.has(id)) return;
    }
  } finally {
    saving.delete(id);
  }
}

/** Deletes a saved answer. Rejects if it couldn't, and then nothing has changed. */
export async function deleteAnswer(id: string) {
  const { at } = await deleteWrittenAnswer(id);
  cancel(id);
  put(id, { text: "", savedAt: at });
}

const saveAll = () => unsaved().forEach(([id]) => saveDraft(id));

let watching = false;
function watchPage() {
  if (watching || typeof window === "undefined") return;
  watching = true;
  document.addEventListener("visibilitychange", () => document.hidden && saveAll());
  // A save takes a moment, so the browser asks before it closes the page on unsaved text.
  window.addEventListener("beforeunload", (e) => {
    if (!unsaved().length) return;
    saveAll();
    e.preventDefault();
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** What this tab knows about an exercise's text, if it has changed it. */
export const useDraft = (id: string) => useSyncExternalStore(subscribe, () => drafts.get(id), () => undefined);

/** When this tab last saved any answer (server time), or 0. */
export const useLastSaved = () => useSyncExternalStore(subscribe, () => lastSaved, () => 0);
