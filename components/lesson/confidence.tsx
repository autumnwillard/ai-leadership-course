"use client";

export type Confidence = "guess" | "unsure" | "sure";

export const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guess", label: "Guess" },
  { value: "unsure", label: "Unsure" },
  { value: "sure", label: "Sure" },
];

/** "How confident are you?" toggle used by checks and quizzes (DESIGN §5.5). */
export function ConfidencePicker({
  name,
  value,
  onChange,
}: {
  name: string;
  value: Confidence | null;
  onChange: (c: Confidence) => void;
}) {
  return (
    <div role="radiogroup" aria-label="How confident are you?" className="flex flex-wrap items-center gap-2">
      <span aria-hidden className="text-hud text-fg-secondary">
        Confidence
      </span>
      {CONFIDENCE.map((c) => (
        <label
          key={c.value}
          className={`flex min-h-8 cursor-pointer items-center rounded-md border px-3 text-ui has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
            value === c.value ? "border-signal bg-signal-soft font-semibold" : "border-input bg-surface-2"
          }`}
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={value === c.value}
            onChange={() => onChange(c.value)}
          />
          {c.label}
        </label>
      ))}
    </div>
  );
}

export const confidenceLabel = (c: Confidence | null | undefined) =>
  CONFIDENCE.find((x) => x.value === c)?.label;
