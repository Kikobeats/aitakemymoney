import { CoinsIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { MainNav, type PageHref } from "@/components/main-nav";

type PageShellProps = { current: PageHref; children: ReactNode };

export function PageShell({ current, children }: PageShellProps) {
  return (
    <>
      <header className="flex min-h-12 flex-wrap items-center gap-x-2 px-3.5 py-2 sm:px-4">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-caption font-semibold whitespace-nowrap text-(--pick) sm:text-subheading"
        >
          <CoinsIcon className="size-5" aria-hidden="true" />
          AI take my money
        </Link>
        <MainNav current={current} />
      </header>
      <main className="mx-auto grid max-w-[960px] grid-cols-[minmax(0,1fr)] px-4 pt-6 pb-10 sm:px-6 sm:pt-10 [&>section]:mb-10">
        {children}
      </main>
    </>
  );
}
