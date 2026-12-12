import { formatAccuracy, isClearlyFaster } from "./format.ts";
import { EFFORTS, modelLevel, type Effort, type Model, type Run } from "./models.ts";
import { MODELS_WITH_UNKNOWN_USAGE, type Plan } from "./plans.ts";
import { monthlyApiValue, type Usage, type UsageEstimate } from "./usage.ts";

export type Setup = { plan: Plan; model: Model; run: Run };

export type Catalog = { plans: Plan[]; models: Model[] };

export const MIN_USAGE_GAIN_PERCENT = 10;

const MIN_USAGE_RATIO = 1 + MIN_USAGE_GAIN_PERCENT / 100;

export const MIN_TRADE_OFF_QUALITY_PERCENT = 80;

export const modelsInPlan = (
  models: Model[],
  { lab, models: modelIds, excludedModels = [] }: Plan,
) =>
  models.filter(
    (model) =>
      (modelIds ? modelIds.includes(model.id) : model.lab === lab) &&
      !excludedModels.includes(model.id),
  );

export const hasUsageEstimate = ({ usage, modelUsage = {} }: Plan) =>
  usage !== undefined || Object.keys(modelUsage).length > 0;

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

export const usageOf = (plan: Plan, model: Model): Usage | undefined =>
  MODELS_WITH_UNKNOWN_USAGE.has(model.id) ? undefined : (plan.modelUsage?.[model.id] ?? plan.usage);

const estimateKey = ({ monthlyMTok, pricePerMTok, source }: UsageEstimate) =>
  `${source.label}:${monthlyMTok}:${pricePerMTok}`;

const usageKey = ({ low, main, high }: Usage) => [low, main, high].map(estimateKey).join("|");

export type UsageGroup = { models: Model[]; usage: Usage };

export const usageGroups = (models: Model[], plan: Plan): UsageGroup[] => {
  const groups = new Map<string, UsageGroup>();
  for (const model of modelsInPlan(models, plan)) {
    const usage = usageOf(plan, model);
    if (!usage) continue;
    const key = usageKey(usage);
    const group = groups.get(key) ?? { models: [], usage };
    group.models.push(model);
    groups.set(key, group);
  }
  return [...groups.values()];
};

export const monthlyTasks = (
  { plan, model, run }: Setup,
  estimate: keyof Usage = "main",
) => {
  const usage = usageOf(plan, model);
  return usage && monthlyApiValue(usage[estimate]) / run.costPerTask;
};

export const planMTok = (plan: Plan, model: Model) => {
  const usage = usageOf(plan, model);
  return usage && monthlyApiValue(usage.main) / model.pricePerMTok;
};

export const givesLessUsage = (plan: Plan, than: Plan) =>
  plan.lab === than.lab && plan.price < than.price;

const byMostTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

type MinimumUsage = { plan: Plan; tasks: number };

const findMinimumUsage = (
  { plans }: Catalog,
  { plan, model, run }: Setup,
): MinimumUsage | undefined =>
  plans
    .flatMap((smaller) => {
      const usage = usageOf(smaller, model);
      return usage && givesLessUsage(smaller, plan)
        ? [{ plan: smaller, tasks: monthlyApiValue(usage.main) / run.costPerTask }]
        : [];
    })
    .sort((a, b) => b.tasks - a.tasks)[0];

type ModelRun = Pick<Setup, "model" | "run">;

const isComparable = ({ model, run }: ModelRun, current: ModelRun) =>
  modelLevel(model) === modelLevel(current.model) &&
  run.score >= current.run.score &&
  run.codingAccuracy >= current.run.codingAccuracy &&
  run.minutesPerTask <= current.run.minutesPerTask;

const affordableMatches = (catalog: Catalog, current: Setup) => {
  const { plan } = current;
  return allSetups(catalog)
    .filter(
      (setup) =>
        monthlyTasks(setup) !== undefined &&
        setup.plan.price <= plan.price &&
        (hasUsageEstimate(plan) || !givesLessUsage(setup.plan, plan)) &&
        isComparable(setup, current),
    )
    .sort(byMostTasks);
};

const findOwnPlanAlternative = (matches: Setup[], current: Setup) =>
  monthlyTasks(current) === undefined
    ? matches.find(({ plan }) => plan === current.plan)
    : undefined;

const matchesOnUnknownPlan = (
  { models }: Catalog,
  current: Setup,
): Setup[] => {
  const { plan } = current;
  if (hasUsageEstimate(plan) || MODELS_WITH_UNKNOWN_USAGE.has(current.model.id)) return [];
  return modelsInPlan(models, plan)
    .filter(({ id }) => !MODELS_WITH_UNKNOWN_USAGE.has(id))
    .flatMap((model) => model.runs.map((run) => ({ plan, model, run })))
    .filter((setup) => isComparable(setup, current))
    .sort((a, b) => a.run.costPerTask - b.run.costPerTask);
};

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
  | {
      kind: "stay";
      pick: Setup;
      closeRival: Setup | undefined;
      tradeOff: Setup | undefined;
    }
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
      : { kind: "unknown", pick: findOwnPlanAlternative(matches, current) ?? best };
  }

  const usageRatio = monthlyTasks(best)! / currentTasks;
  if (usageRatio < MIN_USAGE_RATIO) {
    return {
      kind: "stay",
      pick: current,
      closeRival: findCloseRival(matches, current),
      tradeOff: findTradeOff(catalog, current),
    };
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

const describeLowerAccuracy = (run: Run, current: Run) =>
  formatAccuracy(run.codingAccuracy) === formatAccuracy(current.codingAccuracy)
    ? "slightly lower coding accuracy"
    : "lower coding accuracy";

const isSmallGain = (setup: Setup, current: Setup) => {
  const [tasks, currentTasks] = [monthlyTasks(setup), monthlyTasks(current)];
  if (tasks === undefined || currentTasks === undefined) return false;
  return tasks > currentTasks && tasks / currentTasks < MIN_USAGE_RATIO;
};

export const findShortfalls = (setup: Setup, current: Setup) => {
  const { run } = setup;
  return [
    ...(run.score < current.run.score ? ["lower overall score"] : []),
    ...(run.codingAccuracy < current.run.codingAccuracy
      ? [describeLowerAccuracy(run, current.run)]
      : []),
    ...(run.minutesPerTask > current.run.minutesPerTask ? ["slower"] : []),
    ...(isSmallGain(setup, current) ? [`less than ${MIN_USAGE_GAIN_PERCENT}% more work`] : []),
  ];
};

const findBestPlan = ({ plans, models }: Catalog, model: Model, { plan: currentPlan }: Setup) => {
  const includesModel = (plan: Plan) => modelsInPlan(models, plan).includes(model);
  if (includesModel(currentPlan)) return currentPlan;

  const apiValue = (plan: Plan) => {
    const usage = usageOf(plan, model);
    return usage ? monthlyApiValue(usage.main) : 0;
  };
  return plans
    .filter((plan) => plan.price <= currentPlan.price && includesModel(plan))
    .sort((a, b) => apiValue(b) - apiValue(a) || b.price - a.price)[0];
};

export const comparedSetups = (catalog: Catalog, current: Setup, pick: Setup | undefined) => {
  const matches = [
    ...matchesOnUnknownPlan(catalog, current),
    ...affordableMatches(catalog, current),
  ];
  const findSetup = (model: Model): Setup | undefined => {
    if (model === current.model) return current;
    const match = matches.find((setup) => setup.model === model);
    if (match) return match;
    const plan = findBestPlan(catalog, model, current);
    return plan && { plan, model, run: closestRun(model, current.run.effort) };
  };

  const shown = catalog.models
    .filter((model) => modelLevel(model) === modelLevel(current.model))
    .flatMap((model) => findSetup(model) ?? []);
  if (pick && !shown.some((setup) => isSameSetup(setup, pick))) shown.push(pick);
  if (monthlyTasks(current) !== undefined) return shown.sort(byMostTasks);

  const isOtherPlan = (setup: Setup) => Number(setup.plan !== current.plan);
  const isKnownOnOwnPlan = (setup: Setup) =>
    Number(setup.plan === current.plan && monthlyTasks(setup) !== undefined);
  return shown.sort(
    (a, b) =>
      isOtherPlan(a) - isOtherPlan(b) ||
      isKnownOnOwnPlan(a) - isKnownOnOwnPlan(b) ||
      byMostTasks(a, b) ||
      a.run.costPerTask - b.run.costPerTask,
  );
};

const keepsEnoughQuality = (run: Run, current: Run) => {
  const minimum = MIN_TRADE_OFF_QUALITY_PERCENT / 100;
  return (
    run.score >= current.score * minimum && run.codingAccuracy >= current.codingAccuracy * minimum
  );
};

const hasClearGain = (run: Run, current: Run) =>
  run.score > current.score ||
  run.codingAccuracy > current.codingAccuracy ||
  isClearlyFaster(current, run);

const findTradeOff = (catalog: Catalog, current: Setup) =>
  comparedSetups(catalog, current, current).find(
    (setup) =>
      setup.plan !== current.plan &&
      (monthlyTasks(setup) ?? 0) / monthlyTasks(current)! >= MIN_USAGE_RATIO &&
      keepsEnoughQuality(setup.run, current.run) &&
      hasClearGain(setup.run, current.run),
  );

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
  qualifies: (candidate: ModelRun) => boolean;
};

export const unknownPlansThatCouldWin = (
  { plans, models }: Catalog,
  { maxPrice, tasksToBeat, qualifies }: UnknownPlanOptions,
) =>
  plans.filter((plan) => {
    if (hasUsageEstimate(plan) || plan.price > maxPrice) return false;
    const valueLimit = monthlyApiValueLimit(plans, plan);
    const biggerPlans = plans.filter(
      (bigger) => bigger.price <= maxPrice && givesLessUsage(plan, bigger),
    );
    const isOnBiggerPlan = (model: Model) =>
      biggerPlans.some((bigger) => modelsInPlan(models, bigger).includes(model));
    return modelsInPlan(models, plan).some(
      (model) =>
        !isOnBiggerPlan(model) &&
        model.runs.some(
          (run) => qualifies({ model, run }) && valueLimit / run.costPerTask > tasksToBeat,
        ),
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
        (model) =>
          !MODELS_WITH_UNKNOWN_USAGE.has(model.id) &&
          model.runs.some(
            (run) => qualifies({ model, run }) && minimum / run.costPerTask >= tasksToBeat,
          ),
      )
    );
  });

export const plansNotCompared = (catalog: Catalog, current: Setup) => {
  const matches = affordableMatches(catalog, current);
  if (findOwnPlanAlternative(matches, current)) return { plans: [], mustWin: [] };

  const [best] = matches;
  const bestTasks = best ? monthlyTasks(best)! : 0;
  const currentTasks = monthlyTasks(current) ?? findMinimumUsage(catalog, current)?.tasks ?? 0;
  const minTasksToSwitch = currentTasks * MIN_USAGE_RATIO;

  const options = {
    maxPrice: current.plan.price,
    tasksToBeat: Math.max(bestTasks, minTasksToSwitch),
    qualifies: (candidate: ModelRun) => isComparable(candidate, current),
  };
  const plans = unknownPlansThatCouldWin(catalog, options).filter(
    (plan) => plan !== current.plan && !givesLessUsage(plan, current.plan),
  );
  return { plans, mustWin: plansThatMustWin(catalog, plans, options) };
};
