import { EFFORTS, type Effort, type Model, type Run } from "./models.ts";
import { MODELS_WITH_UNKNOWN_USAGE, type Plan } from "./plans.ts";
import { monthlyApiValue, type Usage } from "./usage.ts";

export type Setup = { plan: Plan; model: Model; run: Run };

export type Catalog = { plans: Plan[]; models: Model[] };

export const MAX_COMPARED_MODELS = 5;
export const MIN_USAGE_GAIN_PERCENT = 10;

const MIN_USAGE_RATIO = 1 + MIN_USAGE_GAIN_PERCENT / 100;

export const modelsInPlan = (models: Model[], { lab, excludedModels = [] }: Plan) =>
  models.filter((model) => model.lab === lab && !excludedModels.includes(model.id));

export const allSetups = ({ plans, models }: Catalog): Setup[] =>
  plans.flatMap((plan) =>
    modelsInPlan(models, plan).flatMap((model) => model.runs.map((run) => ({ plan, model, run }))),
  );

export const closestRun = (model: Model, effort: Effort): Run => {
  const target = EFFORTS.indexOf(effort);
  const distance = (run: Run) => Math.abs(EFFORTS.indexOf(run.effort) - target);
  return model.runs.reduce((closest, run) => (distance(run) <= distance(closest) ? run : closest));
};

export const isSameSetup = (a: Setup, b: Setup) => a.plan === b.plan && a.run === b.run;

export const monthlyTasks = (
  { plan, model, run }: Setup,
  estimate: Exclude<keyof Usage, "warning"> = "main",
) => {
  if (!plan.usage || MODELS_WITH_UNKNOWN_USAGE.has(model.id)) return undefined;
  return monthlyApiValue(plan.usage[estimate]) / run.costPerTask;
};

export const planMTok = ({ usage }: Plan, model: Model) =>
  usage && !MODELS_WITH_UNKNOWN_USAGE.has(model.id)
    ? monthlyApiValue(usage.main) / model.pricePerMTok
    : undefined;

export const givesLessUsage = (plan: Plan, than: Plan) =>
  plan.lab === than.lab && plan.price < than.price;

const byMostTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

type MinimumUsage = { plan: Plan; tasks: number };

const findMinimumUsage = (
  { plans }: Catalog,
  { plan, model, run }: Setup,
): MinimumUsage | undefined => {
  if (MODELS_WITH_UNKNOWN_USAGE.has(model.id)) return undefined;
  return plans
    .flatMap((smaller) =>
      smaller.usage && givesLessUsage(smaller, plan)
        ? [{ plan: smaller, tasks: monthlyApiValue(smaller.usage.main) / run.costPerTask }]
        : [],
    )
    .sort((a, b) => b.tasks - a.tasks)[0];
};

const isAtLeastAsGood = (run: Run, current: Run) =>
  run.score >= current.score &&
  run.codingAccuracy >= current.codingAccuracy &&
  run.minutesPerTask <= current.minutesPerTask;

const affordableMatches = (catalog: Catalog, { plan, run: current }: Setup) =>
  allSetups(catalog)
    .filter(
      (setup) =>
        monthlyTasks(setup) !== undefined &&
        setup.plan.price <= plan.price &&
        (plan.usage || !givesLessUsage(setup.plan, plan)) &&
        isAtLeastAsGood(setup.run, current),
    )
    .sort(byMostTasks);

const matchesOnUnknownPlan = (
  { models }: Catalog,
  { plan, model: currentModel, run: current }: Setup,
): Setup[] => {
  if (plan.usage || MODELS_WITH_UNKNOWN_USAGE.has(currentModel.id)) return [];
  return modelsInPlan(models, plan)
    .filter(({ id }) => !MODELS_WITH_UNKNOWN_USAGE.has(id))
    .flatMap((model) => model.runs.map((run) => ({ plan, model, run })))
    .filter(({ run }) => isAtLeastAsGood(run, current))
    .sort((a, b) => a.run.costPerTask - b.run.costPerTask);
};

export const comparableMatches = (catalog: Catalog, current: Setup) =>
  [...matchesOnUnknownPlan(catalog, current), ...affordableMatches(catalog, current)].filter(
    (match) => !isSameSetup(match, current),
  );

const findCloseRival = (matches: Setup[], kept: Setup) => {
  const keptLow = monthlyTasks(kept, "low")!;
  return matches.find(
    (match) =>
      match.plan !== kept.plan &&
      !givesLessUsage(match.plan, kept.plan) &&
      monthlyTasks(match, "high")! / keptLow >= MIN_USAGE_RATIO,
  );
};

export type Recommendation =
  | { kind: "stay"; pick: Setup; closeRival: Setup | undefined }
  | {
      kind: "switch";
      pick: Setup;
      usageRatio: number;
      isUncertain: boolean;
      closeRival: Setup | undefined;
    }
  | { kind: "same-plan"; pick: Setup; usageRatio: number }
  | { kind: "unknown"; pick: Setup; minimum?: undefined }
  | { kind: "unknown"; pick: undefined; minimum: MinimumUsage | undefined };

export const recommend = (catalog: Catalog, current: Setup): Recommendation => {
  const currentTasks = monthlyTasks(current);
  const matches = affordableMatches(catalog, current);
  const [best] = matches;

  if (currentTasks === undefined) {
    const [samePlan] = matchesOnUnknownPlan(catalog, current);
    const samePlanRatio = samePlan ? current.run.costPerTask / samePlan.run.costPerTask : 0;
    if (samePlan && samePlanRatio >= MIN_USAGE_RATIO) {
      return { kind: "same-plan", pick: samePlan, usageRatio: samePlanRatio };
    }

    if (!best) return { kind: "unknown", pick: undefined, minimum: undefined };
    const minimum = findMinimumUsage(catalog, current);
    const isRuledOut = minimum && monthlyTasks(best)! / minimum.tasks <= MIN_USAGE_RATIO;
    return isRuledOut
      ? { kind: "unknown", pick: undefined, minimum }
      : { kind: "unknown", pick: best };
  }

  const usageRatio = monthlyTasks(best)! / currentTasks;
  if (usageRatio < MIN_USAGE_RATIO) {
    return { kind: "stay", pick: current, closeRival: findCloseRival(matches, current) };
  }

  const changesPlan = best.plan !== current.plan;
  return {
    kind: "switch",
    pick: best,
    usageRatio,
    isUncertain: changesPlan && monthlyTasks(best, "low")! <= monthlyTasks(current, "high")!,
    closeRival: changesPlan ? undefined : findCloseRival(matches, best),
  };
};

export const comparedSetups = (catalog: Catalog, current: Setup, pick: Setup | undefined) => {
  const matches = [
    ...matchesOnUnknownPlan(catalog, current),
    ...affordableMatches(catalog, current),
  ];
  const shown = matches
    .filter(
      (setup, index, all) => all.findIndex(({ model }) => model === setup.model) === index,
    )
    .slice(0, MAX_COMPARED_MODELS);
  for (const required of [pick, current]) {
    if (required && !shown.some((setup) => isSameSetup(setup, required))) shown.push(required);
  }
  if (monthlyTasks(current) !== undefined) return shown.sort(byMostTasks);

  const isOtherPlan = (setup: Setup) => Number(setup.plan !== current.plan);
  const hasUsage = (setup: Setup) => Number(monthlyTasks(setup) !== undefined);
  return shown.sort(
    (a, b) =>
      isOtherPlan(a) - isOtherPlan(b) ||
      hasUsage(a) - hasUsage(b) ||
      byMostTasks(a, b) ||
      a.run.costPerTask - b.run.costPerTask,
  );
};

const monthlyApiValueLimit = (plans: Plan[], plan: Plan) =>
  Math.min(
    ...plans.flatMap((bigger) =>
      bigger.usage && givesLessUsage(plan, bigger) ? [monthlyApiValue(bigger.usage.main)] : [],
    ),
  );

const monthlyApiValueMinimum = (plans: Plan[], plan: Plan) =>
  Math.max(
    0,
    ...plans.flatMap((smaller) =>
      smaller.usage && givesLessUsage(smaller, plan) ? [monthlyApiValue(smaller.usage.main)] : [],
    ),
  );

type UnknownPlanOptions = {
  maxPrice: number;
  tasksToBeat: number;
  qualifies: (run: Run) => boolean;
};

export const unknownPlansThatCouldWin = (
  { plans, models }: Catalog,
  { maxPrice, tasksToBeat, qualifies }: UnknownPlanOptions,
) =>
  plans.filter((plan) => {
    if (plan.usage || plan.price > maxPrice) return false;
    const valueLimit = monthlyApiValueLimit(plans, plan);
    const biggerPlans = plans.filter(
      (bigger) => bigger.price <= maxPrice && givesLessUsage(plan, bigger),
    );
    const isOnBiggerPlan = (model: Model) =>
      biggerPlans.some((bigger) => modelsInPlan(models, bigger).includes(model));
    return modelsInPlan(models, plan).some(
      (model) =>
        !isOnBiggerPlan(model) &&
        model.runs.some((run) => qualifies(run) && valueLimit / run.costPerTask > tasksToBeat),
    );
  });

export const plansThatMustWin = (
  { plans, models }: Catalog,
  candidates: Plan[],
  { tasksToBeat, qualifies }: Pick<UnknownPlanOptions, "tasksToBeat" | "qualifies">,
) =>
  candidates.filter((plan) => {
    const minimum = monthlyApiValueMinimum(plans, plan);
    return (
      minimum > 0 &&
      modelsInPlan(models, plan).some(
        ({ id, runs }) =>
          !MODELS_WITH_UNKNOWN_USAGE.has(id) &&
          runs.some((run) => qualifies(run) && minimum / run.costPerTask >= tasksToBeat),
      )
    );
  });

export const plansNotCompared = (catalog: Catalog, current: Setup) => {
  const [best] = affordableMatches(catalog, current);
  const bestTasks = best ? monthlyTasks(best)! : 0;
  const currentTasks = monthlyTasks(current) ?? findMinimumUsage(catalog, current)?.tasks ?? 0;
  const minTasksToSwitch = currentTasks * MIN_USAGE_RATIO;

  const options = {
    maxPrice: current.plan.price,
    tasksToBeat: Math.max(bestTasks, minTasksToSwitch),
    qualifies: (run: Run) => isAtLeastAsGood(run, current.run),
  };
  const plans = unknownPlansThatCouldWin(catalog, options).filter(
    (plan) => plan !== current.plan && !givesLessUsage(plan, current.plan),
  );
  return { plans, mustWin: plansThatMustWin(catalog, plans, options) };
};
