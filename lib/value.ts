import { EFFORTS, type Effort, type Model, type Run } from "./models.ts";
import { MODELS_WITH_UNKNOWN_USAGE, type Plan, type Usage } from "./plans.ts";

export type Setup = { plan: Plan; model: Model; run: Run };

export type Catalog = { plans: Plan[]; models: Model[] };

export const MAX_COMPARED_MODELS = 5;
export const MIN_USAGE_GAIN_PERCENT = 10;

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

const givesLessUsage = (plan: Plan, than: Plan) =>
  plan.lab === than.lab && plan.price < than.price;

const byMostTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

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

export type Recommendation =
  | { kind: "stay"; pick: Setup }
  | { kind: "switch"; pick: Setup; usageRatio: number; isUncertain: boolean }
  | { kind: "unknown"; pick: Setup | undefined };

export const recommend = (catalog: Catalog, current: Setup): Recommendation => {
  const currentTasks = monthlyTasks(current);
  const [best] = affordableMatches(catalog, current);
  if (currentTasks === undefined) return { kind: "unknown", pick: best };

  const usageRatio = monthlyTasks(best)! / currentTasks;
  if (usageRatio < 1 + MIN_USAGE_GAIN_PERCENT / 100) return { kind: "stay", pick: current };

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
  return shown.sort(byMostTasks);
};

type UnknownPlanOptions = {
  maxPrice: number;
  currentPlan?: Plan;
  qualifies: (run: Run) => boolean;
};

export const unknownPlansThatCouldWin = (
  { plans, models }: Catalog,
  { maxPrice, currentPlan, qualifies }: UnknownPlanOptions,
) => {
  const comparedPlans = plans.filter(
    (plan) => plan === currentPlan || (plan.usage && plan.price <= maxPrice),
  );
  return plans.filter(
    (plan) =>
      !plan.usage &&
      plan.price <= maxPrice &&
      !comparedPlans.some((compared) => plan === compared || givesLessUsage(plan, compared)) &&
      modelsInPlan(models, plan).some(({ runs }) => runs.some(qualifies)),
  );
};

export const plansNotCompared = (catalog: Catalog, current: Setup) =>
  unknownPlansThatCouldWin(catalog, {
    maxPrice: current.plan.price,
    currentPlan: current.plan,
    qualifies: (run) => isAtLeastAsGood(run, current.run),
  });
