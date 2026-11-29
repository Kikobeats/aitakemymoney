import type { Plan } from "./plans.ts";
import {
  allSetups,
  monthlyTasks,
  plansWithoutEstimate,
  type Catalog,
  type Setup,
} from "./value.ts";

export const STRONG_CODING_PERCENT = 80;

export const strongAccuracy = ({ models }: Catalog) => {
  const best = Math.max(
    ...models.flatMap(({ runs }) => runs.map(({ codingAccuracy }) => codingAccuracy)),
  );
  return (best * STRONG_CODING_PERCENT) / 100;
};

const strongSetups = (catalog: Catalog) => {
  const minimum = strongAccuracy(catalog);
  return allSetups(catalog).filter(({ run }) => run.codingAccuracy >= minimum);
};

const compareTasks = (a: Setup, b: Setup) => (monthlyTasks(b) ?? 0) - (monthlyTasks(a) ?? 0);

export type BudgetPick = {
  budget: number;
  pick: Setup;
  closeRival: Setup | undefined;
  notCompared: Plan[];
};

export const budgetPicks = (catalog: Catalog): BudgetPick[] => {
  const budgets = [...new Set(catalog.plans.map(({ price }) => price))].sort((a, b) => a - b);

  return budgets.flatMap((budget) => {
    const [pick, ...others] = strongSetups(catalog)
      .filter((setup) => monthlyTasks(setup) !== undefined && setup.plan.price <= budget)
      .sort(compareTasks);
    if (!pick) return [];

    const pickLow = monthlyTasks(pick, "low")!;
    return [
      {
        budget,
        pick,
        closeRival: others.find(
          (other) => other.plan !== pick.plan && monthlyTasks(other, "high")! >= pickLow,
        ),
        notCompared: plansWithoutEstimate(catalog, budget, [pick.plan]),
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
