import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { SITE_NAME, THEME_COLOR } from "./metadata";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };

const CHARACTER_SIZE = { width: 704, height: 396 };
const CHARACTER = await readFile(join(process.cwd(), "assets/take-my-money.png"), "base64");

export function createSocialImage(title: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: THEME_COLOR,
          color: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "64px 72px",
            width: "100%",
          }}
        >
          <div style={{ fontSize: 36, color: "#199af5" }}>{SITE_NAME}</div>
          <div style={{ marginTop: 20, maxWidth: 960, fontSize: 76, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            {title}
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img
          src={`data:image/png;base64,${CHARACTER}`}
          {...CHARACTER_SIZE}
          style={{ position: "absolute", right: 0, bottom: 0, transform: "scaleX(-1)" }}
        />
      </div>
    ),
    SOCIAL_IMAGE_SIZE,
  );
}
