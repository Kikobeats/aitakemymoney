import Link from "next/link";
import type { ReactNode } from "react";

import { DataSources } from "@/components/data-sources";

const PAGES = [
  { href: "/", label: "Check my plan" },
  { href: "/top", label: "Top picks" },
] as const;

type PageShellProps = { current: (typeof PAGES)[number]["href"]; children: ReactNode };

export function PageShell({ current, children }: PageShellProps) {
  return (
    <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-14 px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
        <span className="font-bold">AI take my money</span>
        <nav aria-label="Main" className="flex gap-5">
          {PAGES.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current ? "page" : undefined}
              className="py-1 text-muted-foreground underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] [&>section]:mb-16">{children}</main>
      <footer>
        <DataSources />
      </footer>
    </div>
  );
}
