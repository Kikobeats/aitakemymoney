import { createSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/social-image";

const TITLE = "Is there a better AI plan for your money?";

export const alt = `${TITLE} A cartoon man holds out a handful of cash.`;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return createSocialImage(TITLE);
}
