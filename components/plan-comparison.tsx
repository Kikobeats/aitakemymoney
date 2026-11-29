import { Bar } from "@/components/bar";
import { CATALOG } from "@/lib/catalog";
import {
  formatAccuracy,
  formatRatio,
  formatTasks,
  planLabel,
  runLabel,
} from "@/lib/format";
import { comparedSetups, isSameSetup, monthlyTasks, type Setup } from "@/lib/value";

type PlanComparisonProps = {
  current: Setup;
  pick: Setup | undefined;
  pickLabel: string;
  showRelativeUsage: boolean;
};

export function PlanComparison({
  current,
  pick,
  pickLabel,
  showRelativeUsage,
}: PlanComparisonProps) {
  const rows = comparedSetups(CATALOG, current, pick);
  const mostTasks = Math.max(...rows.map((row) => monthlyTasks(row) ?? 0));

  const highlight = (setup: Setup) => {
    const isCurrent = isSameSetup(setup, current);
    if (pick && isSameSetup(setup, pick)) {
      return { badge: pickLabel, color: "bg-(--pick)" };
    }
    if (isCurrent) return { badge: "You now", color: "bg-foreground" };
    return { badge: undefined, color: "bg-muted-foreground/40" };
  };

  const hasUsage = (row: Setup) => monthlyTasks(row) !== undefined;
  const rowsWithoutUsage = rows.filter((row) => !hasUsage(row));
  const rowsWithUsage = rows.filter(hasUsage);

  const describeUnknownUsage = (row: Setup) => {
    if (!showRelativeUsage) return "Usage: no reliable estimate";
    if (isSameSetup(row, current)) return "Usage: your usage now";
    const ratio = current.run.costPerTask / row.run.costPerTask;
    return `Usage: about ${formatRatio(ratio)} your usage now`;
  };

  const renderRows = (group: Setup[]) => (
    <ol className="grid gap-7">
      {group.map((row) => {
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
                <p className="text-sm text-muted-foreground">{describeUnknownUsage(row)}</p>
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

  if (rowsWithoutUsage.length === 0) return renderRows(rows);

  return (
    <div className="grid gap-10">
      <div>
        <h3 className="mb-5 font-semibold">
          {showRelativeUsage ? "On your plan" : "Your setup"}
        </h3>
        {renderRows(rowsWithoutUsage)}
      </div>
      {rowsWithUsage.length > 0 && (
        <div>
          <h3 className="mb-5 font-semibold">
            Other options (we can&apos;t compare their usage directly with yours)
          </h3>
          {renderRows(rowsWithUsage)}
        </div>
      )}
    </div>
  );
}
