import type { Run } from "./models.ts";
import type { Plan } from "./plans.ts";
import type { Recommendation, Setup } from "./value.ts";

export const SAME_SPEED_PERCENT = 5;

const FLOATING_POINT_TOLERANCE = 1e-9;

export const usd = (value: number) => `$${value.toFixed(2)}`;

export const formatTaskCost = (value: number) => `$${value.toFixed(4)}`;

export const formatScore = (score: number) => score.toFixed(2);

export const formatAccuracy = (accuracy: number) => `${accuracy.toFixed(2)}%`;

export const formatTasks = (tasks: number) =>
  new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 }).format(tasks);

export const formatRatio = (ratio: number) =>
  `${ratio < 1.1 ? ratio.toFixed(2) : ratio.toFixed(1)}x`;

export const planLabel = ({ name, price }: Plan) => `${name} ($${price})`;

export const couldBeBetter = (plans: Plan[]) =>
  `${plans.length === 1 ? "It" : "They"} could be better or worse.`;

export const runLabel = ({ model, run }: Pick<Setup, "model" | "run">) => `${model.name} at ${run.effort}`;

const compareSpeed = (current: Run, next: Run) => {
  const timeRatio = next.minutesPerTask / current.minutesPerTask;
  const percent = (timeRatio - 1) * 100;
  const limit = SAME_SPEED_PERCENT + FLOATING_POINT_TOLERANCE;
  const isSlower = percent > limit;

  if (Math.abs(percent) <= limit) {
    return { text: "It's about the same speed", isSlower };
  }
  if (timeRatio >= 2) return { text: `It takes ${timeRatio.toFixed(1)}x as long`, isSlower };
  return {
    text: `It's ${Math.round(Math.abs(percent))}% ${isSlower ? "slower" : "faster"}`,
    isSlower,
  };
};

export const describeSpeed = (current: Run, next: Run) => compareSpeed(current, next).text;

export const describeSwitch = (
  current: Setup,
  { pick, usageRatio }: Pick<
    Extract<Recommendation, { kind: "switch" }>,
    "pick" | "usageRatio"
  >,
) => {
  const { text, isSlower } = compareSpeed(current.run, pick.run);
  const savings = current.plan.price - pick.plan.price;
  const price = savings > 0 ? ` costs $${savings} less a month and` : "";
  return `${text} ${isSlower ? "but" : "and"}${price} gives you about ${formatRatio(usageRatio)} the usage.`;
};

export const describeAccuracy = (current: Run, next: Run) =>
  next.codingAccuracy === current.codingAccuracy
    ? `Coding accuracy stays at ${formatAccuracy(next.codingAccuracy)}.`
    : `Coding accuracy goes from ${formatAccuracy(current.codingAccuracy)} to ${formatAccuracy(next.codingAccuracy)}.`;
