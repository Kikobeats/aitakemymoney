import {
  describeLessTime,
  formatAccuracy,
  formatRatio,
  isClearlyFaster,
  planLabel,
  runLabel,
} from "./format.ts";
import type { Plan } from "./plans.ts";
import {
  givesLessUsage,
  hasPlanUsage,
  monthlyTasks,
  type Recommendation,
  type Setup,
} from "./value.ts";

type Answer = { headline: string; action: string | undefined };

const PICK_LABELS = {
  stay: "You now, keep this",
  hold: "You now, hold",
  switch: "Best pick",
  "same-plan": "Best on your plan",
  unknown: "Option to consider",
};

const isHold = (recommendation: Recommendation) =>
  recommendation.kind === "stay" && recommendation.tradeOff !== undefined;

const isUncertainSwitch = (recommendation: Recommendation) =>
  recommendation.kind === "switch" && recommendation.isUncertain;

export const hasNoAlternative = (recommendation: Recommendation) =>
  recommendation.kind === "unknown" && !recommendation.pick && !recommendation.minimum;

export const getPickLabel = (recommendation: Recommendation) => {
  if (isHold(recommendation)) return PICK_LABELS.hold;
  return isUncertainSwitch(recommendation)
    ? PICK_LABELS.unknown
    : PICK_LABELS[recommendation.kind];
};

const LIST = new Intl.ListFormat("en", { type: "conjunction" });

const compareAccuracy = (current: Setup, next: Setup) => {
  const [before, after] = [current, next].map(({ run }) => formatAccuracy(run.codingAccuracy));
  const direction = next.run.codingAccuracy > current.run.codingAccuracy ? "higher" : "lower";
  return before === after
    ? `slightly ${direction} coding accuracy`
    : `${direction} coding accuracy (${after} instead of ${before})`;
};

export const describeTradeOff = (current: Setup, next: Setup) => {
  const [before, after] = [current.run, next.run];
  const work = formatRatio(monthlyTasks(next)! / monthlyTasks(current)!);
  const accuracy = compareAccuracy(current, next);
  const gains = [
    `does about ${work} the work`,
    ...(isClearlyFaster(before, after) ? [describeLessTime(before, after)] : []),
    ...(after.score > before.score ? ["has a higher overall score"] : []),
    ...(after.codingAccuracy > before.codingAccuracy ? [`has ${accuracy}`] : []),
  ];
  const losses = [
    ...(after.score < before.score ? ["has a lower overall score"] : []),
    ...(after.codingAccuracy < before.codingAccuracy ? [`has ${accuracy}`] : []),
    ...(after.minutesPerTask > before.minutesPerTask
      ? [`is slower (${after.minutesPerTask} instead of ${before.minutesPerTask} minutes per task)`]
      : []),
  ];
  return `${planLabel(next.plan)} with ${runLabel(next)} ${LIST.format(gains)}. But it ${LIST.format(losses)}.`;
};

const keep = (current: Setup): Answer => ({
  headline: `Keep ${planLabel(current.plan)}.`,
  action: `Keep using ${runLabel(current)}.`,
});

const describeOption = (pick: Setup, mustWin: Plan[]) => {
  const biggerPlan = mustWin.find((plan) => givesLessUsage(pick.plan, plan));
  const moreUsage = biggerPlan ? `, or ${planLabel(biggerPlan)} for more usage` : "";
  return `If you’re open to switching, look at ${runLabel(pick)} with ${planLabel(pick.plan)}${moreUsage}.`;
};

export const getAnswer = (
  current: Setup,
  recommendation: Recommendation,
  mustWin: Plan[],
): Answer => {
  const { kind, pick } = recommendation;
  if (isHold(recommendation)) {
    return {
      headline: `Hold ${planLabel(current.plan)}.`,
      action: `Stay on ${runLabel(current)} for now.`,
    };
  }
  if (kind === "stay" || hasNoAlternative(recommendation)) return keep(current);
  if (kind === "same-plan") {
    return { headline: `Use ${runLabel(pick)} on your plan.`, action: undefined };
  }
  if (kind === "unknown" && pick?.plan === current.plan) {
    return {
      headline: `Try ${runLabel(pick)}.`,
      action: "It’s on your plan, so you don’t need to switch plans.",
    };
  }
  if (kind === "unknown") {
    return {
      headline: hasPlanUsage(current.plan, current.model)
        ? `Usage unknown for ${current.model.name}.`
        : `Usage limit unknown for ${planLabel(current.plan)}.`,
      action: pick && describeOption(pick, mustWin),
    };
  }
  if (pick.plan === current.plan) {
    return { headline: `Keep ${planLabel(current.plan)}.`, action: `Use ${runLabel(pick)}.` };
  }
  return isUncertainSwitch(recommendation)
    ? {
        headline: `Consider switching to ${planLabel(pick.plan)}.`,
        action: `If you switch, use ${runLabel(pick)}.`,
      }
    : { headline: `Switch to ${planLabel(pick.plan)}.`, action: `Use ${runLabel(pick)}.` };
};
