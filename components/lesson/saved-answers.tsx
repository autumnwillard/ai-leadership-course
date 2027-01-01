"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useDraft } from "@/lib/written-store";

export type SavedAnswer = {
  answer: unknown;
  correct: boolean | null;
  confidence: "guess" | "unsure" | "sure" | null;
};

const SavedAnswers = createContext<Record<string, SavedAnswer>>({});

/** Gives every Check in a lesson its latest saved answer, so a revisit shows it again. */
export function SavedAnswersProvider({ value, children }: { value: Record<string, SavedAnswer>; children: ReactNode }) {
  return <SavedAnswers value={value}>{children}</SavedAnswers>;
}

export function useSavedAnswer(id: string): SavedAnswer | undefined {
  return useContext(SavedAnswers)[id];
}

type Written = { readAt: number; answers: Record<string, string> };

const WrittenAnswers = createContext<Written>({ readAt: 0, answers: {} });

/** Gives every WriteThenCompare in a lesson what the learner wrote there before. */
export function WrittenAnswersProvider({ value, children }: { value: Written; children: ReactNode }) {
  return <WrittenAnswers value={value}>{children}</WrittenAnswers>;
}

/** An exercise's text: what this tab changed since the page was read, else what was saved. */
export function useWrittenAnswer(id: string): { text: string; state: "saving" | "saved" | "failed" } {
  const { readAt, answers } = useContext(WrittenAnswers);
  const draft = useDraft(id);
  if (!draft || (draft.savedAt !== undefined && draft.savedAt <= readAt)) return { text: answers[id] ?? "", state: "saved" };
  return { text: draft.text, state: draft.savedAt !== undefined ? "saved" : draft.failed ? "failed" : "saving" };
}
