import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Explorer, StaticExplorer } from "@/components/explorer";
import { HomePage } from "@/components/home-page";
import { createMetadata, SITE_NAME } from "@/lib/metadata";
import { SETUP_IDS, findSetup, getSetupPath } from "@/lib/setup-pages";
import { getSetupPreview } from "@/lib/setup-preview";
import { writeSetup } from "@/lib/setup-url";
import { SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "@/lib/social-image-format";

type SetupPageProps = PageProps<"/setup/[plan]/[model]/[effort]">;

export const generateStaticParams = () => SETUP_IDS;

export async function generateMetadata({ params }: SetupPageProps): Promise<Metadata> {
  const setup = findSetup(await params);
  if (!setup) notFound();

  const { headline, action, description } = getSetupPreview(setup);
  return createMetadata({
    title: `${headline.replace(/\.$/, "")} | ${SITE_NAME}`,
    description,
    path: "/",
    sharePath: `/${writeSetup("", setup)}`,
    image: {
      url: `${getSetupPath(setup)}/preview.png`,
      alt: [headline, action].filter(Boolean).join(" "),
      type: SOCIAL_IMAGE_TYPE,
      ...SOCIAL_IMAGE_SIZE,
    },
  });
}

export default async function SetupPage({ params }: SetupPageProps) {
  const setup = findSetup(await params);
  if (!setup) notFound();

  const search = writeSetup("", setup);
  return (
    <HomePage>
      <Suspense fallback={<StaticExplorer defaultSearch={search} />}>
        <Explorer defaultSearch={search} />
      </Suspense>
    </HomePage>
  );
}
