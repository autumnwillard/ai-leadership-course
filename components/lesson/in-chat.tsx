import type { ReactNode } from "react";

/** The chat version of a lab. Placeholder: the real one comes from another branch and replaces this file. */
export function InChat({ children }: { files?: string[]; children: ReactNode }) {
  return (
    <div className="mt-6 space-y-3">
      <h4 className="lab-sec-h mb-2">In a chat instead</h4>
      {children}
    </div>
  );
}
