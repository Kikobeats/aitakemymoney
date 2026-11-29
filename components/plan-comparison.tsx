import { Bar } from "@/components/bar";
import { CATALOG } from "@/lib/catalog";
import { formatAccuracy, formatTasks, planLabel, runLabel } from "@/lib/format";
import { comparedSetups, isSameSetup, monthlyTasks, type Setup } from "@/lib/value";

type PlanComparisonProps = {
  current: Setup;
  pick: Setup | undefined;
  pickLabel: string;
};

export function PlanComparison({ current, pick, pickLabel }: PlanComparisonProps) {
  const rows = comparedSetups(CATALOG, current, pick);
  const mostTasks = Math.max(...rows.map((row) => monthlyTasks(row) ?? 0));

  const highlight = (setup: Setup) => {
    const isCurrent = isSameSetup(setup, current);
    if (pick && isSameSetup(setup, pick)) {
      return { badge: isCurrent ? "You now, keep this" : pickLabel, color: "bg-(--pick)" };
    }
    if (isCurrent) return { badge: "You now", color: "bg-foreground" };
    return { badge: undefined, color: "bg-muted-foreground/40" };
  };

  return (
    <ol className="grid gap-7">
      {rows.map((row) => {
        const { badge, color } = highlight(row);
        const tasks = monthlyTasks(row);
        return (
          <li key={`${row.plan.id}-${runLabel(row)}`} data-slot="compared-model">
            <p className="mb-2">
              <span className={badge ? "font-bold" : ""}>{runLabel(row)}</span>
              {badge && <span className="text-sm font-semibold"> ({badge})</span>}
              <span className="block text-sm text-muted-foreground">{planLabel(row.plan)}</span>
            </p>
            <div className="grid gap-1.5">
              {tasks === undefined ? (
                <p className="text-sm text-muted-foreground">Usage: no reliable estimate</p>
              ) : (
                <Bar
                  label="Tasks/mo"
                  value={`~${formatTasks(tasks)}`}
                  fraction={tasks / mostTasks}
                  color={color}
                  slot="usage-bar"
                />
              )}
              <Bar
                label="Accuracy"
                value={formatAccuracy(row.run.codingAccuracy)}
                fraction={row.run.codingAccuracy / 100}
                color={color}
                slot="accuracy-bar"
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
