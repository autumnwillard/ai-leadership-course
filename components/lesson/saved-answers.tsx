"use client";

import { createContext, useContext, type ReactNode } from "react";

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
