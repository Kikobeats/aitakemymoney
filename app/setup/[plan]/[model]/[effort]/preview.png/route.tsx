import { cacheLife } from "next/cache";

import { SETUP_IDS, findSetup } from "@/lib/setup-pages";
import { getSetupPreview } from "@/lib/setup-preview";
import type { SetupIds } from "@/lib/setup-url";
import {
  CharacterHeader,
  createImageResponse,
  renderSocialImage,
  SetupCards,
  SocialSubtitle,
  SocialTitle,
} from "@/lib/social-image";

const LONG_ACTION_LENGTH = 100;

const getActionFontSize = (action: string) => (action.length > LONG_ACTION_LENGTH ? 22 : 26);

export const generateStaticParams = () => SETUP_IDS;

async function renderSetupImage(ids: SetupIds) {
  "use cache";
  cacheLife("max");

  const setup = findSetup(ids);
  if (!setup) return undefined;

  const { headline, action, cards } = getSetupPreview(setup);
  return renderSocialImage(
    <>
      <CharacterHeader height={236}>
        <SocialTitle fontSize={56}>{headline}</SocialTitle>
        {action && (
          <SocialSubtitle fontSize={getActionFontSize(action)}>{action}</SocialSubtitle>
        )}
      </CharacterHeader>
      <SetupCards cards={cards} />
    </>,
  );
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/setup/[plan]/[model]/[effort]/preview.png">,
) {
  const png = await renderSetupImage(await params);
  return png ? createImageResponse(png) : new Response("Not found", { status: 404 });
}
