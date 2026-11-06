"use client";

import "./blocks.css";

export type Confidence = "guess" | "unsure" | "sure";

export const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guess", label: "Guess" },
  { value: "unsure", label: "Unsure" },
  { value: "sure", label: "Sure" },
];

/** "How sure are you?" segmented radio group used by checks and quizzes (DESIGN §5.6). */
export function ConfidencePicker({
  name,
  value,
  onChange,
}: {
  name: string;
  value: Confidence | null;
  onChange: (c: Confidence) => void;
}) {
  const labelId = `${name}-label`;
  return (
    <div role="radiogroup" aria-labelledby={labelId} className="seg-wrap">
      <span id={labelId} className="seg-label">
        How sure are you?
      </span>
      <div className="seg">
        {CONFIDENCE.map((c) => (
          <label key={c.value}>
            <input type="radio" name={name} checked={value === c.value} onChange={() => onChange(c.value)} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export const confidenceLabel = (c: Confidence | null | undefined) =>
  CONFIDENCE.find((x) => x.value === c)?.label;
