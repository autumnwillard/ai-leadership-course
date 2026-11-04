import type { ReactNode } from "react";
import { Info, Lightbulb, TriangleExclamationPoint } from "lucide-react";

const KINDS = {
  note: { bar: "border-info", fill: "bg-info-soft", Icon: Info, icon: "text-info" },
  warn: { bar: "border-warning", fill: "bg-warning-soft", Icon: TriangleExclamationPoint, icon: "text-warning" },
  key: { bar: "border-signal", fill: "bg-signal-soft", Icon: Lightbulb, icon: "text-signal" },
};

export function Callout({
  title,
  kind = "note",
  children,
}: {
  title?: string;
  kind?: keyof typeof KINDS;
  children: ReactNode;
}) {
  const k = KINDS[kind];
  return (
    <aside className={`not-prose my-6 rounded-r-md border-l-[3px] p-4 ${k.bar} ${k.fill}`}>
      {title && (
        <p className="mb-2 flex items-center gap-2 font-semibold">
          <k.Icon aria-hidden className={`size-4 ${k.icon}`} /> {title}
        </p>
      )}
      <div className="text-body leading-relaxed [&_code]:rounded-sm [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em] [&_li]:ml-5 [&_li]:list-disc [&_li+li]:mt-1 [&>p+p]:mt-2">
        {children}
      </div>
    </aside>
  );
}
