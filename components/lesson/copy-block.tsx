"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import "./blocks.css";

/** Console island (DESIGN §2.2): a dark HUD panel in both themes, labelled, one-click copy. */
export function CopyBlock({ label, text, shell = false }: { label: string; text: string; shell?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <figure className="console copyblock">
      <figcaption>
        <span className="cb-label">{label}</span>
        <button
          type="button"
          onClick={copy}
          className={`btn btn-quiet btn-sm ${copied ? "text-teal" : ""}`}
          aria-label={copied ? `${label} copied` : `Copy ${label}`}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      {shell ? (
        <pre
          tabIndex={0}
          role="region"
          aria-label={label}
          className="scroll-region whitespace-pre p-4"
        >
          <span aria-hidden className="select-none text-dim">
            ${" "}
          </span>
          {text}
        </pre>
      ) : (
        <pre className="max-w-[80ch] whitespace-pre-wrap p-4">
          {text}
        </pre>
      )}
      <span role="status" className="sr-only">
        {copied ? `${label} copied to clipboard` : ""}
      </span>
    </figure>
  );
}
