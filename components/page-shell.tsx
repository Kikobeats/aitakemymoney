import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import icon from "@/app/icon.png";
import { MainNav, type PageHref } from "@/components/main-nav";

type PageShellProps = { current: PageHref; children: ReactNode };

export function PageShell({ current, children }: PageShellProps) {
  return (
    <>
      <header className="flex min-h-12 flex-wrap items-center gap-x-2 px-3.5 py-2 sm:px-4">
        <Link
          href="/"
          className="flex items-center gap-1 text-caption font-semibold whitespace-nowrap text-(--pick) sm:gap-1.5 sm:text-subheading"
        >
          <Image src={icon} alt="" width={28} height={28} loading="eager" className="size-6 sm:size-7" />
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
