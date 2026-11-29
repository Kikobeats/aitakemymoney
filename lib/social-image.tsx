import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { render } from "takumi-js";

import { THEME_COLOR } from "./metadata";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };
export const SOCIAL_IMAGE_TYPE = "image/png";

export const COLORS = {
  background: THEME_COLOR,
  card: "#0e0f11",
  border: "#202327",
  input: "#2a2e34",
  control: "#181b20",
  foreground: "#ffffff",
  soft: "#c4c9d4",
  muted: "#8b94a7",
  pick: "#199af5",
  pickActive: "#0c77c9",
  halo: "rgb(25 154 245 / 0.2)",
};

const INTER = {
  name: "Inter",
  data: await readFile(
    join(
      process.cwd(),
      "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    ),
  ),
};

const LOGO_STYLES = `
  .logo-small { width: 28px; height: 28px; }
  .logo-large { width: 34px; height: 34px; }
`;

function SocialImage({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "56px 56px 0",
        background: COLORS.background,
        color: COLORS.foreground,
        fontFamily: "Inter",
      }}
    >
      {children}
    </div>
  );
}

export const renderSocialImage = async (content: ReactNode) => {
  const png = await render(<SocialImage>{content}</SocialImage>, {
    ...SOCIAL_IMAGE_SIZE,
    format: "png",
    fonts: [INTER],
    css: LOGO_STYLES,
  });
  return new Blob([new Uint8Array(png)], { type: SOCIAL_IMAGE_TYPE });
};
