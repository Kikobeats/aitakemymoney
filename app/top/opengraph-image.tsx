import { LabMark } from "@/components/lab-mark";
import { CATALOG } from "@/lib/catalog";
import { formatAccuracy, formatRatio, planLabel, runLabel } from "@/lib/format";
import { LEVELS } from "@/lib/models";
import { COLORS, renderSocialImage, SOCIAL_IMAGE_SIZE, SOCIAL_IMAGE_TYPE } from "@/lib/social-image";
import { budgetPicks, type BudgetPick } from "@/lib/top";
import { monthlyTasks } from "@/lib/value";

const TITLE = "The best AI plans for coding";
const [{ name: LEVEL }] = LEVELS;
const PICKS = budgetPicks(CATALOG).filter(({ level }) => level === LEVEL);
const TASKS = PICKS.map(({ pick }) => monthlyTasks(pick)!);
const [BASELINE_TASKS] = TASKS;
const MOST_TASKS = Math.max(...TASKS);

export const alt = `${TITLE}. ${LEVEL} picks: ${PICKS.map(
  ({ budget, pick }) => `${planLabel(pick.plan)} with ${runLabel(pick)} for up to $${budget} a month`,
).join(", ")}.`;
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = SOCIAL_IMAGE_TYPE;

type BarProps = { label: string; value: string; fraction: number };

function Bar({ label, value, fraction }: BarProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22 }}>
        <span style={{ color: COLORS.muted }}>{label}</span>
        <span style={{ fontWeight: 600 }}>{value}</span>
      </div>
      <div
        style={{
          width: `${fraction * 100}%`,
          height: 12,
          borderRadius: 6,
          background: COLORS.pick,
        }}
      />
    </div>
  );
}

function PickCard({ budget, pick }: BudgetPick) {
  const tasks = monthlyTasks(pick)!;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flexBasis: 0,
        flexGrow: 1,
        padding: 24,
        border: `2px solid ${COLORS.border}`,
        borderRadius: 20,
        background: COLORS.card,
      }}
    >
      <div style={{ color: COLORS.muted, fontSize: 22 }}>Up to ${budget} a month</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginTop: 10,
          fontSize: 25,
          fontWeight: 600,
        }}
      >
        <LabMark lab={pick.plan.lab} className="logo-large" />
        {planLabel(pick.plan)}
      </div>
      <div style={{ marginTop: 10, color: COLORS.soft, fontSize: 22 }}>{runLabel(pick)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 28 }}>
        <Bar
          label="Work"
          value={formatRatio(tasks / BASELINE_TASKS)}
          fraction={tasks / MOST_TASKS}
        />
        <Bar
          label="Accuracy"
          value={formatAccuracy(pick.run.codingAccuracy)}
          fraction={pick.run.codingAccuracy / 100}
        />
      </div>
    </div>
  );
}

const IMAGE = await renderSocialImage(
  <>
    <div
      style={{
        fontSize: 72,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacing: "-0.02em",
      }}
    >
      {TITLE}
    </div>
    <div style={{ marginTop: 40, fontSize: 32, fontWeight: 600 }}>{LEVEL} models</div>
    <div style={{ display: "flex", gap: 20, marginTop: 18 }}>
      {PICKS.map((pick) => (
        <PickCard key={pick.budget} {...pick} />
      ))}
    </div>
  </>,
);

export default function Image() {
  return new Response(IMAGE);
}
