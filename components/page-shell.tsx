import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import icon from "@/app/icon.png";
import { GitHubLink } from "@/components/github-link";
import { MainNav, type PageHref } from "@/components/main-nav";

const PAGE_WIDTH = "mx-auto max-w-[960px] px-4 sm:px-6";

type PageShellProps = { current: PageHref; children: ReactNode };

export function PageShell({ current, children }: PageShellProps) {
  return (
    <>
      <header className={`${PAGE_WIDTH} flex min-h-12 flex-wrap items-center gap-x-2 py-2`}>
        <Link
          href="/"
          className="flex items-center gap-1 text-caption font-semibold whitespace-nowrap text-(--pick) sm:gap-1.5 sm:text-subheading"
        >
          <Image src={icon} alt="" width={28} height={28} loading="eager" className="size-6 sm:size-7" />
          <span className="max-[419px]:sr-only">AI take my money</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <MainNav current={current} />
          <GitHubLink />
        </div>
      </header>
      <main
        className={`${PAGE_WIDTH} grid grid-cols-[minmax(0,1fr)] pt-6 pb-10 sm:pt-10 [&>section]:mb-10`}
      >
        {children}
      </main>
    </>
  );
}
