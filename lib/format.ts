import type { Run } from "./models.ts";
import type { Plan } from "./plans.ts";
import type { Recommendation, Setup } from "./value.ts";

export const SAME_SPEED_PERCENT = 5;

const FLOATING_POINT_TOLERANCE = 1e-9;

export const usd = (value: number) => `$${value.toFixed(2)}`;

export const formatTaskCost = (value: number) => `$${value.toFixed(4)}`;

export const formatScore = (score: number) => score.toFixed(2);

export const formatAccuracy = (accuracy: number) => `${Math.round(accuracy)}%`;

export const formatExactAccuracy = (accuracy: number) => `${accuracy.toFixed(2)}%`;

export const formatMTok = (mtok: number) =>
  `~${new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 }).format(mtok)}\u00a0MTok/mo`;

export const formatMinutes = (minutes: number) => `${minutes}\u00a0min per task`;

const SMALLEST_SHOWN_RATIO = 0.01;

export const formatRatio = (ratio: number) => {
  if (ratio === 1) return "1x";
  if (ratio < SMALLEST_SHOWN_RATIO) return `<${SMALLEST_SHOWN_RATIO}x`;
  return `${ratio < 1.1 ? ratio.toFixed(2) : ratio.toFixed(1)}x`;
};

export const planLabel = ({ name, price }: Plan) => `${name} ($${price})`;

export const listPlans = (plans: Plan[]) => plans.map(planLabel).join(", ");

export const describeUnknownPlans = (plans: Plan[], mustWin: Plan[]) => {
  const uncertain = plans.filter((plan) => !mustWin.includes(plan));
  if (mustWin.length === 0) {
    return `${plans.length === 1 ? "It" : "They"} could be better or worse.`;
  }
  const better = `${listPlans(mustWin)} would do more work than anything we can compare, but we don’t know how much.`;
  return uncertain.length > 0
    ? `${better} ${listPlans(uncertain)} could be better or worse.`
    : better;
};

export const runLabel = ({ model, run }: Pick<Setup, "model" | "run">) => `${model.name} at ${run.effort}`;

const getPercentLessTime = (current: Run, next: Run) =>
  (1 - next.minutesPerTask / current.minutesPerTask) * 100;

export const isClearlyFaster = (current: Run, next: Run) =>
  getPercentLessTime(current, next) > SAME_SPEED_PERCENT + FLOATING_POINT_TOLERANCE;

export const describeLessTime = (current: Run, next: Run) =>
  `takes ${Math.round(getPercentLessTime(current, next))}% less time per task`;

export const describeSpeed = (current: Run, next: Run) =>
  isClearlyFaster(current, next)
    ? `It ${describeLessTime(current, next)}`
    : "It’s about the same speed";

export const describeSwitch = (
  current: Setup,
  { pick, usageRatio }: Pick<Extract<Recommendation, { kind: "switch" }>, "pick" | "usageRatio">,
) => {
  const savings = current.plan.price - pick.plan.price;
  const price = savings > 0 ? `, costs $${savings} less a month` : "";
  return `${describeSpeed(current.run, pick.run)}${price} and does about ${formatRatio(usageRatio)} the work.`;
};

export const describeAccuracy = (current: Run, next: Run) => {
  const [before, after] = [current, next].map((run) => formatAccuracy(run.codingAccuracy));
  return before === after
    ? `Coding accuracy stays at about ${after}.`
    : `Coding accuracy goes from ${before} to ${after}.`;
};
