import type { ReactNode } from "react";

export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mb-3 rounded-xl border bg-card px-4 py-3">
      <summary className="cursor-pointer text-heading">{title}</summary>
      <div className="pt-4 pb-1">{children}</div>
    </details>
  );
}
