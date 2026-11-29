"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { pickSetupParams } from "@/lib/setup-url";

const PAGES = [
  { href: "/", label: "Check my plan" },
  { href: "/top", label: "Top picks" },
] as const;

export type PageHref = (typeof PAGES)[number]["href"];

type NavLinksProps = { current: PageHref; search: string };

function NavLinks({ current, search }: NavLinksProps) {
  return PAGES.map(({ href, label }) => (
    <Link
      key={href}
      href={`${href}${search}`}
      aria-current={href === current ? "page" : undefined}
      className="rounded-md px-1.5 py-1 sm:px-2.5 text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground"
    >
      {label}
    </Link>
  ));
}

function NavLinksWithSetup({ current }: { current: PageHref }) {
  return <NavLinks current={current} search={pickSetupParams(useSearchParams())} />;
}

export function MainNav({ current }: { current: PageHref }) {
  return (
    <nav aria-label="Main" className="-mr-1.5 ml-auto flex text-caption whitespace-nowrap sm:-mr-2.5 sm:gap-1">
      <Suspense fallback={<NavLinks current={current} search="" />}>
        <NavLinksWithSetup current={current} />
      </Suspense>
    </nav>
  );
}
