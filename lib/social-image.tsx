import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { render } from "takumi-js";

import { LabMark } from "@/components/lab-mark";

import { formatAccuracy, formatRatio, planLabel, runLabel } from "./format";
import { THEME_COLOR } from "./metadata";
import { monthlyTasks, type Setup } from "./value";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };
export const SOCIAL_IMAGE_TYPE = "image/png";

const COLORS = {
  background: THEME_COLOR,
  card: "#0e0f11",
  border: "#202327",
  foreground: "#ffffff",
  soft: "#c4c9d4",
  muted: "#8b94a7",
  pick: "#199af5",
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

const LOGO_STYLES = `.logo { width: 30px; height: 30px; }`;

type MetricProps = { label: string; value: string; fraction?: number };

function Metric({ label, value, fraction }: MetricProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22 }}>
        <span style={{ color: COLORS.muted }}>{label}</span>
        <span style={{ fontWeight: 600 }}>{value}</span>
      </div>
      {fraction !== undefined && (
        <div
          style={{
            width: `${fraction * 100}%`,
            height: 12,
            borderRadius: 6,
            background: COLORS.pick,
          }}
        />
      )}
    </div>
  );
}

type SetupCardProps = {
  caption?: string;
  setup: Setup;
  baselineTasks: number;
  mostTasks: number;
};

function SetupCard({ caption, setup, baselineTasks, mostTasks }: SetupCardProps) {
  const { plan, run } = setup;
  const tasks = monthlyTasks(setup)!;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flexBasis: 0,
        flexGrow: 1,
        padding: 22,
        border: `2px solid ${COLORS.border}`,
        borderRadius: 20,
        background: COLORS.card,
      }}
    >
      {caption && (
        <div style={{ marginBottom: 10, color: COLORS.muted, fontSize: 22 }}>{caption}</div>
      )}
      <div
        style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 23, fontWeight: 600 }}
      >
        <LabMark lab={plan.lab} className="logo" />
        {planLabel(plan)}
      </div>
      <div style={{ marginTop: 10, color: COLORS.soft, fontSize: 22 }}>{runLabel(setup)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 24 }}>
        <Metric
          label="Work"
          value={formatRatio(tasks / baselineTasks)}
          fraction={tasks / mostTasks}
        />
        <Metric
          label="Accuracy"
          value={formatAccuracy(run.codingAccuracy)}
          fraction={run.codingAccuracy / 100}
        />
        <Metric label="Time per task" value={`${run.minutesPerTask} min`} />
      </div>
    </div>
  );
}

type SetupCardsProps = { cards: { caption?: string; setup: Setup }[] };

export function SetupCards({ cards }: SetupCardsProps) {
  const tasks = cards.map(({ setup }) => monthlyTasks(setup)!);
  return (
    <div style={{ display: "flex", gap: 20 }}>
      {cards.map((card) => (
        <SetupCard
          key={`${planLabel(card.setup.plan)} ${card.caption}`}
          {...card}
          baselineTasks={tasks[0]}
          mostTasks={Math.max(...tasks)}
        />
      ))}
    </div>
  );
}

export function SocialTitle({ children }: { children: string }) {
  return (
    <div style={{ fontSize: 72, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
      {children}
    </div>
  );
}

export function SocialSubtitle({ children }: { children: string }) {
  return (
    <div style={{ marginTop: 20, color: COLORS.soft, fontSize: 30, lineHeight: 1.3 }}>
      {children}
    </div>
  );
}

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
