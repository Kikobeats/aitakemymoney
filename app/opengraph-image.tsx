import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

import { LabMark } from "@/components/lab-mark";
import { planLabel } from "@/lib/format";
import { DEFAULT_SETUP } from "@/lib/setup-url";
import { COLORS, renderSocialImage, SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "@/lib/social-image";

const TITLE = "Is there a better AI plan for your money?";
const CHARACTER = await readFile(join(process.cwd(), "assets/take-my-money.png"), "base64");
const CHARACTER_SIZE = { width: 640, height: 360 };
const HIDDEN_EDGE = 20;

export const alt = `${TITLE} A cartoon man holds out a handful of cash.`;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = SOCIAL_IMAGE_TYPE;

function Control({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        height: 60,
        padding: "0 18px",
        border: `1px solid ${COLORS.input}`,
        borderRadius: 14,
        background: COLORS.control,
        boxShadow: `0 0 0 6px ${COLORS.halo}`,
        color: COLORS.foreground,
      }}
    >
      {children}
    </div>
  );
}

function SetupControls() {
  const { plan, model, run } = DEFAULT_SETUP;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        color: COLORS.muted,
        fontSize: 26,
      }}
    >
      I pay for
      <Control>
        <LabMark lab={plan.lab} className="logo-small" />
        {planLabel(plan)}
      </Control>
      and use
      <Control>
        <LabMark lab={model.lab} className="logo-small" />
        {model.name}
      </Control>
      at
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: 60,
          padding: "0 22px",
          borderRadius: 14,
          background: COLORS.pickActive,
          boxShadow: `0 0 0 6px ${COLORS.halo}`,
          color: COLORS.foreground,
          fontWeight: 600,
        }}
      >
        {run.effort}
      </div>
    </div>
  );
}

const IMAGE = await renderSocialImage(
  <>
    <SetupControls />
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        flexGrow: 1,
        marginTop: 40,
        marginBottom: 36,
        overflow: "hidden",
        borderBottom: `2px solid ${COLORS.border}`,
      }}
    >
      <div
        style={{
          marginTop: 20,
          width: 600,
          fontSize: 72,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
        }}
      >
        {TITLE}
      </div>
      <div style={{ marginTop: 24, width: 420, color: COLORS.soft, fontSize: 28, lineHeight: 1.4 }}>
        Compare work, coding accuracy and speed.
      </div>
      <img
        alt=""
        src={`data:image/png;base64,${CHARACTER}`}
        {...CHARACTER_SIZE}
        style={{
          position: "absolute",
          right: -HIDDEN_EDGE,
          bottom: -HIDDEN_EDGE,
          transform: "scaleX(-1)",
        }}
      />
    </div>
  </>,
);

export default function Image() {
  return new Response(IMAGE);
}
