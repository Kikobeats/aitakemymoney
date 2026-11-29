import { CATALOG } from "@/lib/catalog";
import { planLabel, runLabel } from "@/lib/format";
import { LEVELS } from "@/lib/models";
import {
  createImageResponse,
  renderSocialImage,
  SetupCards,
  SocialSubtitle,
  SocialTitle,
} from "@/lib/social-image";
import { SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "@/lib/social-image-format";
import { budgetPicks } from "@/lib/top";

const TITLE = "The best AI plans for coding";
const [{ name: LEVEL }] = LEVELS;
const SUBTITLE = `${LEVEL} picks for each budget`;
const PICKS = budgetPicks(CATALOG).filter(({ level }) => level === LEVEL);

export const alt = `${TITLE}. ${SUBTITLE}: ${PICKS.map(
  ({ budget, pick }) => `${planLabel(pick.plan)} with ${runLabel(pick)} for up to $${budget} a month`,
).join(", ")}.`;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = SOCIAL_IMAGE_TYPE;

const IMAGE = await renderSocialImage(
  <>
    <SocialTitle>{TITLE}</SocialTitle>
    <SocialSubtitle>{SUBTITLE}</SocialSubtitle>
    <div style={{ display: "flex", flexDirection: "column", marginTop: 32 }}>
      <SetupCards
        cards={PICKS.map(({ budget, pick }) => ({
          caption: `Up to $${budget} a month`,
          setup: pick,
        }))}
      />
    </div>
  </>,
);

export default function Image() {
  return createImageResponse(IMAGE);
}
