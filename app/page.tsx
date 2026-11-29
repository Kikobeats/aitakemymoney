import { Suspense } from "react";

import { Explorer, StaticExplorer } from "@/components/explorer";
import { HomePage } from "@/components/home-page";
import { createMetadata, SITE_NAME } from "@/lib/metadata";
import { SETUP_PARAMS } from "@/lib/setup-url";

export const metadata = createMetadata({
  title: `Compare AI coding plans | ${SITE_NAME}`,
  description:
    "Compare AI coding plans by work, coding accuracy and speed. Choose yours to see if there’s a better option for the same price or less.",
  path: "/",
});

const HIDE_DEFAULT_FOR_SHARED_LINKS = `
const params = new URLSearchParams(location.search);
if (${JSON.stringify(SETUP_PARAMS)}.some((name) => params.has(name))) {
  let element = document.currentScript;
  while ((element = element.previousElementSibling)) element.style.visibility = "hidden";
}`;

function DefaultSetup() {
  return (
    <>
      <StaticExplorer />
      <script dangerouslySetInnerHTML={{ __html: `{${HIDE_DEFAULT_FOR_SHARED_LINKS}}` }} />
    </>
  );
}

export default function Home() {
  return (
    <HomePage>
      <Suspense fallback={<DefaultSetup />}>
        <Explorer />
      </Suspense>
    </HomePage>
  );
}
