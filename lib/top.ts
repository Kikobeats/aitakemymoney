import type { Run } from "./models.ts";
import type { Plan } from "./plans.ts";
import {
  allSetups,
  givesLessUsage,
  monthlyTasks,
  plansThatMustWin,
  unknownPlansThatCouldWin,
  type Catalog,
  type Setup,
} from "./value.ts";

export const STRONG_CODING_PERCENT = 80;
export const STABLE_CUTOFFS = { from: 77, to: 84 };

export const strongAccuracy = (
  { models }: Catalog,
  cutoffPercent = STRONG_CODING_PERCENT,
) => {
  const best = Math.max(
    ...models.flatMap(({ runs }) => runs.map(({ codingAccuracy }) => codingAccuracy)),
  );
  return (best * cutoffPercent) / 100;
};

const strongSetups = (catalog: Catalog, cutoffPercent?: number) => {
  const minimum = strongAccuracy(catalog, cutoffPercent);
  return allSetups(catalog).filter(({ run }) => run.codingAccuracy >= minimum);
};

const compareTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

export type BudgetPick = {
  budget: number;
  pick: Setup;
  closeRival: Setup | undefined;
  notCompared: Plan[];
  mustWin: Plan[];
};

export const budgetPicks = (catalog: Catalog, cutoffPercent?: number): BudgetPick[] => {
  const minimum = strongAccuracy(catalog, cutoffPercent);
  const budgets = [...new Set(catalog.plans.map(({ price }) => price))].sort((a, b) => a - b);

  return budgets.flatMap((budget) => {
    const [pick, ...others] = strongSetups(catalog, cutoffPercent)
      .filter((setup) => monthlyTasks(setup) !== undefined && setup.plan.price <= budget)
      .sort(compareTasks);
    if (!pick) return [];

    const pickLow = monthlyTasks(pick, "low")!;
    const options = {
      maxPrice: budget,
      tasksToBeat: monthlyTasks(pick)!,
      qualifies: ({ codingAccuracy }: Run) => codingAccuracy >= minimum,
    };
    const notCompared = unknownPlansThatCouldWin(catalog, options);
    return [
      {
        budget,
        pick,
        closeRival: others.find(
          (other) =>
            other.plan !== pick.plan &&
            !givesLessUsage(other.plan, pick.plan) &&
            monthlyTasks(other, "high")! >= pickLow,
        ),
        notCompared,
        mustWin: plansThatMustWin(catalog, notCompared, options),
      },
    ];
  });
};

const firstBy = (setups: Setup[], compare: (a: Setup, b: Setup) => number) =>
  [...setups].sort((a, b) => compare(a, b) || a.plan.price - b.plan.price)[0];

export const mostAccurate = (catalog: Catalog) =>
  firstBy(allSetups(catalog), (a, b) => b.run.codingAccuracy - a.run.codingAccuracy);

export const fastestStrong = (catalog: Catalog) =>
  firstBy(strongSetups(catalog), (a, b) => a.run.minutesPerTask - b.run.minutesPerTask);
