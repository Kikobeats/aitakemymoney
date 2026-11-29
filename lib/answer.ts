import { planLabel, runLabel } from "./format.ts";
import type { Plan } from "./plans.ts";
import { givesLessUsage, type Recommendation, type Setup } from "./value.ts";

type Answer = { headline: string; action: string | undefined };

const PICK_LABELS = {
  stay: "You now, keep this",
  switch: "Best pick",
  "same-plan": "Best on your plan",
  unknown: "Option to consider",
};

const isUncertainSwitch = (recommendation: Recommendation) =>
  recommendation.kind === "switch" && recommendation.isUncertain;

export const hasNoAlternative = (recommendation: Recommendation) =>
  recommendation.kind === "unknown" && !recommendation.pick && !recommendation.minimum;

export const getPickLabel = (recommendation: Recommendation) =>
  isUncertainSwitch(recommendation) ? PICK_LABELS.unknown : PICK_LABELS[recommendation.kind];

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
      headline: current.plan.usage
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
