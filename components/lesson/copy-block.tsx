"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Console island (DESIGN §5.13): dark in both themes, labeled, one-click copy. */
export function CopyBlock({ label, text, shell = false }: { label: string; text: string; shell?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <figure
      className="console chamfer chamfer-tr my-3 [--chamfer-edge:var(--border)] [--chamfer-fill:var(--console-bg)]"
      // .console paints a rectangular background; the chamfer pseudo-elements draw the shape instead.
      style={{ backgroundColor: "transparent" }}
    >
      <figcaption className="flex min-h-9 items-center justify-between gap-4 border-b border-border pl-4 pr-1">
        <span className="text-hud text-fg-secondary">{label}</span>
        <button
          type="button"
          onClick={copy}
          className={`flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-ui hover:bg-surface-3 ${copied ? "text-success" : "text-fg-secondary"}`}
          aria-label={copied ? `${label} copied` : `Copy ${label}`}
        >
          {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      {shell ? (
        <pre
          tabIndex={0}
          role="region"
          aria-label={label}
          className="scroll-region whitespace-pre p-4 font-mono text-sm leading-relaxed text-foreground"
        >
          <span aria-hidden className="select-none text-fg-muted">
            ${" "}
          </span>
          {text}
        </pre>
      ) : (
        <pre className="max-w-[80ch] whitespace-pre-wrap p-4 font-mono text-sm leading-relaxed text-foreground">
          {text}
        </pre>
      )}
      <span role="status" className="sr-only">
        {copied ? `${label} copied to clipboard` : ""}
      </span>
    </figure>
  );
}
