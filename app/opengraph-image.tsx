import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { CATALOG } from "@/lib/catalog";
import { planLabel, runLabel } from "@/lib/format";
import { DEFAULT_SETUP } from "@/lib/setup-url";
import {
  renderSocialImage,
  SetupCards,
  SOCIAL_IMAGE_SIZE,
  SOCIAL_IMAGE_TYPE,
  SocialSubtitle,
  SocialTitle,
} from "@/lib/social-image";
import { comparedSetups, monthlyTasks } from "@/lib/value";

const TITLE = "Compare AI coding plans";
const SUBTITLE = "See what you get for your money.";
const CHARACTER = await readFile(join(process.cwd(), "assets/take-my-money.png"), "base64");
const CHARACTER_SIZE = { width: 400, height: 225 };
const HIDDEN_EDGE = 12;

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
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        height: 246,
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 660 }}>
        <div style={{ display: "flex", width: 480 }}>
          <SocialTitle>{TITLE}</SocialTitle>
        </div>
        <SocialSubtitle>{SUBTITLE}</SocialSubtitle>
      </div>
      <img
        alt=""
        src={`data:image/png;base64,${CHARACTER}`}
        {...CHARACTER_SIZE}
        style={{
          position: "absolute",
          right: 28,
          bottom: -HIDDEN_EDGE,
          transform: "scaleX(-1)",
        }}
      />
    </div>
    <SetupCards cards={SETUPS.map((setup) => ({ setup }))} />
  </>,
);

export default function Image() {
  return new Response(IMAGE);
}
