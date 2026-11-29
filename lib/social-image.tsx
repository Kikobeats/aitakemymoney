import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { render } from "takumi-js";

import { LabMark } from "@/components/lab-mark";

import { formatAccuracy, formatRatio, formatScore, planLabel, runLabel } from "./format";
import { THEME_COLOR } from "./metadata";
import type { CardTone } from "./setup-preview";
import { SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "./social-image-format";
import { monthlyTasks, type Setup } from "./value";

const COLORS = {
  background: THEME_COLOR,
  card: "#0e0f11",
  border: "#202327",
  foreground: "#ffffff",
  soft: "#c4c9d4",
  muted: "#8b94a7",
  pick: "#199af5",
};

const BAR_COLORS: Record<CardTone, string> = {
  pick: COLORS.pick,
  current: COLORS.foreground,
  other: "#4b5260",
};

const CHARACTER = await readFile(join(process.cwd(), "assets/take-my-money.png"), "base64");
const CHARACTER_SIZE = { width: 400, height: 225 };
const HIDDEN_EDGE = 12;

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

type MetricProps = { label: string; value: string; fraction?: number; color?: string };

function Metric({ label, value, fraction, color }: MetricProps) {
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
            background: color,
          }}
        />
      )}
    </div>
  );
}

type Card = { caption?: string; tone?: CardTone; setup: Setup };
type SetupCardProps = Card & { allTasks: number[] | undefined };

function SetupCard({ caption, tone = "pick", setup, allTasks }: SetupCardProps) {
  const { plan, run } = setup;
  const color = BAR_COLORS[tone];
  const tasks = monthlyTasks(setup);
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
      <div style={{ marginTop: 10, color: COLORS.soft, fontSize: 20 }}>{runLabel(setup)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
        {allTasks && tasks !== undefined ? (
          <Metric
            label="Work"
            value={formatRatio(tasks / allTasks[0])}
            fraction={tasks / Math.max(...allTasks)}
            color={color}
          />
        ) : (
          <Metric
            label="Overall score"
            value={formatScore(run.score)}
            fraction={run.score / 100}
            color={color}
          />
        )}
        <Metric
          label="Accuracy"
          value={formatAccuracy(run.codingAccuracy)}
          fraction={run.codingAccuracy / 100}
          color={color}
        />
        <Metric label="Time per task" value={`${run.minutesPerTask} min`} />
      </div>
    </div>
  );
}

export function SetupCards({ cards }: { cards: Card[] }) {
  const knownTasks = cards.flatMap(({ setup }) => monthlyTasks(setup) ?? []);
  const allTasks = knownTasks.length === cards.length ? knownTasks : undefined;
  return (
    <div style={{ display: "flex", gap: 20 }}>
      {cards.map((card) => (
        <SetupCard
          key={`${planLabel(card.setup.plan)} ${runLabel(card.setup)} ${card.caption}`}
          {...card}
          allTasks={allTasks}
        />
      ))}
    </div>
  );
}

type SocialTitleProps = { fontSize?: number; children: string };

export function SocialTitle({ fontSize = 72, children }: SocialTitleProps) {
  return (
    <div
      style={{
        fontSize,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacing: "-0.02em",
        textWrap: "balance",
      }}
    >
      {children}
    </div>
  );
}

type SocialSubtitleProps = { fontSize?: number; children: string };

export function SocialSubtitle({ fontSize = 30, children }: SocialSubtitleProps) {
  return (
    <div style={{ marginTop: fontSize / 1.5, color: COLORS.soft, fontSize, lineHeight: 1.3 }}>
      {children}
    </div>
  );
}

type CharacterHeaderProps = { height: number; children: ReactNode };

export function CharacterHeader({ height, children }: CharacterHeaderProps) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        height,
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 690 }}>{children}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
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
        padding: "48px 56px 0",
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
  return new Uint8Array(png);
};

export const createImageResponse = (png: Uint8Array<ArrayBuffer>) =>
  new Response(png, { headers: { "Content-Type": SOCIAL_IMAGE_TYPE } });
