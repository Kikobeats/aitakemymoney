import { CATALOG } from "@/lib/catalog";
import { planLabel, runLabel } from "@/lib/format";
import { DEFAULT_SETUP } from "@/lib/setup-url";
import {
  CharacterHeader,
  createImageResponse,
  renderSocialImage,
  SetupCards,
  SocialSubtitle,
  SocialTitle,
} from "@/lib/social-image";
import { SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "@/lib/social-image-format";
import { comparedSetups, monthlyTasks } from "@/lib/value";

const TITLE = "Compare AI coding plans";
const SUBTITLE = "See what you get for your money.";

const SETUPS = comparedSetups(CATALOG, DEFAULT_SETUP, DEFAULT_SETUP).filter(
  (setup, index, setups) =>
    monthlyTasks(setup) !== undefined &&
    setups.findIndex(({ plan }) => plan.lab === setup.plan.lab) === index,
);

export const alt = `${TITLE}. ${SUBTITLE} Compares the work, accuracy and time per task of ${SETUPS.map(
  (setup) => `${planLabel(setup.plan)} with ${runLabel(setup)}`,
).join(", ")}.`;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = SOCIAL_IMAGE_TYPE;

const IMAGE = await renderSocialImage(
  <>
    <CharacterHeader height={246}>
      <div style={{ display: "flex", width: 480 }}>
        <SocialTitle>{TITLE}</SocialTitle>
      </div>
      <SocialSubtitle>{SUBTITLE}</SocialSubtitle>
    </CharacterHeader>
    <SetupCards cards={SETUPS.map((setup) => ({ setup }))} />
  </>,
);

export default function Image() {
  return createImageResponse(IMAGE);
}
