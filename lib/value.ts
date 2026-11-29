import { EFFORTS, type Effort, type Model, type Run } from "./models.ts";
import { MODELS_WITH_UNKNOWN_USAGE, type Plan, type Usage } from "./plans.ts";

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
  return plan.usage[estimate].monthlyApiValue / run.costPerTask;
};

export const givesLessUsage = (plan: Plan, than: Plan) =>
  plan.lab === than.lab && plan.price < than.price;

const byMostTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

const minimumMonthlyTasks = ({ plans }: Catalog, { plan, model, run }: Setup) => {
  if (MODELS_WITH_UNKNOWN_USAGE.has(model.id)) return 0;
  const smallerPlanValues = plans.flatMap((smaller) =>
    smaller.usage && givesLessUsage(smaller, plan) ? [smaller.usage.main.monthlyApiValue] : [],
  );
  return Math.max(0, ...smallerPlanValues) / run.costPerTask;
};

const isAtLeastAsGood = (run: Run, current: Run) =>
  run.score >= current.score && run.codingAccuracy >= current.codingAccuracy;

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

const cheapestMatchOnUnknownPlan = (
  { models }: Catalog,
  { plan, model: currentModel, run: current }: Setup,
): Setup | undefined => {
  if (plan.usage || MODELS_WITH_UNKNOWN_USAGE.has(currentModel.id)) return undefined;
  return modelsInPlan(models, plan)
    .filter(({ id }) => !MODELS_WITH_UNKNOWN_USAGE.has(id))
    .flatMap((model) => model.runs.map((run) => ({ plan, model, run })))
    .filter(({ run }) => isAtLeastAsGood(run, current))
    .sort((a, b) => a.run.costPerTask - b.run.costPerTask)[0];
};

const findCloseRival = (matches: Setup[], current: Setup) => {
  const currentLow = monthlyTasks(current, "low")!;
  return matches.find(
    (match) =>
      match.plan !== current.plan &&
      !givesLessUsage(match.plan, current.plan) &&
      monthlyTasks(match, "high")! / currentLow >= MIN_USAGE_RATIO,
  );
};

export type Recommendation =
  | { kind: "stay"; pick: Setup; closeRival: Setup | undefined }
  | { kind: "switch"; pick: Setup; usageRatio: number; isUncertain: boolean }
  | { kind: "same-plan"; pick: Setup; usageRatio: number }
  | { kind: "unknown"; pick: Setup | undefined; isRuledOut: boolean };

export const recommend = (catalog: Catalog, current: Setup): Recommendation => {
  const currentTasks = monthlyTasks(current);
  const matches = affordableMatches(catalog, current);
  const [best] = matches;

  if (currentTasks === undefined) {
    const samePlan = cheapestMatchOnUnknownPlan(catalog, current);
    const samePlanRatio = samePlan ? current.run.costPerTask / samePlan.run.costPerTask : 0;
    if (samePlan && samePlanRatio >= MIN_USAGE_RATIO) {
      return { kind: "same-plan", pick: samePlan, usageRatio: samePlanRatio };
    }

    const minimumTasks = minimumMonthlyTasks(catalog, current);
    const isRuledOut = best !== undefined && monthlyTasks(best)! / minimumTasks <= MIN_USAGE_RATIO;
    return { kind: "unknown", pick: isRuledOut ? undefined : best, isRuledOut };
  }

  const usageRatio = monthlyTasks(best)! / currentTasks;
  if (usageRatio < MIN_USAGE_RATIO) {
    return { kind: "stay", pick: current, closeRival: findCloseRival(matches, current) };
  }

  return {
    kind: "switch",
    pick: best,
    usageRatio,
    isUncertain:
      best.plan !== current.plan && monthlyTasks(best, "low")! <= monthlyTasks(current, "high")!,
  };
};

export const comparedSetups = (catalog: Catalog, current: Setup, pick: Setup | undefined) => {
  const shown = affordableMatches(catalog, current)
    .filter(
      (setup, index, all) => all.findIndex(({ model }) => model === setup.model) === index,
    )
    .slice(0, MAX_COMPARED_MODELS);
  for (const required of [pick, current]) {
    if (required && !shown.some((setup) => isSameSetup(setup, required))) shown.push(required);
  }
  const hasUsage = (setup: Setup) => Number(monthlyTasks(setup) !== undefined);
  return shown.sort((a, b) => hasUsage(a) - hasUsage(b) || byMostTasks(a, b));
};

const monthlyApiValueLimit = (plans: Plan[], plan: Plan) =>
  Math.min(
    ...plans.flatMap((bigger) =>
      bigger.usage && givesLessUsage(plan, bigger) ? [bigger.usage.main.monthlyApiValue] : [],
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

export const plansNotCompared = (catalog: Catalog, current: Setup) => {
  const [best] = affordableMatches(catalog, current);
  const bestTasks = best ? monthlyTasks(best)! : 0;
  const currentTasks = monthlyTasks(current) ?? minimumMonthlyTasks(catalog, current);
  const minTasksToSwitch = currentTasks * MIN_USAGE_RATIO;

  return unknownPlansThatCouldWin(catalog, {
    maxPrice: current.plan.price,
    tasksToBeat: Math.max(bestTasks, minTasksToSwitch),
    qualifies: (run) => isAtLeastAsGood(run, current.run),
  }).filter((plan) => plan !== current.plan && !givesLessUsage(plan, current.plan));
};
