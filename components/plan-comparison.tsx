import { Bar } from "@/components/bar";
import { LabMark } from "@/components/lab-mark";
import { CATALOG } from "@/lib/catalog";
import {
  formatAccuracy,
  formatMTok,
  formatMinutes,
  formatRatio,
  planLabel,
  runLabel,
} from "@/lib/format";
import {
  comparedSetups,
  findShortfalls,
  isSameSetup,
  monthlyTasks,
  planMTok,
  type Setup,
} from "@/lib/value";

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

  const baselineTasks = monthlyTasks(current) ?? mostTasks;

  const highlight = (setup: Setup) => {
    const isCurrent = isSameSetup(setup, current);
    if (pick && isSameSetup(setup, pick)) {
      return { badge: pickLabel, color: "bg-(--pick)" };
    }
    if (isCurrent) return { badge: "You now", color: "bg-foreground" };
    return { badge: undefined, color: "bg-muted-foreground/40" };
  };

  const ownRows = rows.filter(({ plan }) => plan === current.plan);
  const otherRows = rows.filter(({ plan }) => plan !== current.plan);

  const showsRelativeWork = showRelativeUsage && ownRows.length > 1;

  const describeUnknownUsage = (row: Setup) => {
    if (!showsRelativeWork || row.plan !== current.plan) return "Work: no reliable estimate";
    if (isSameSetup(row, current)) return "Work: 1x (your setup)";
    const ratio = current.run.costPerTask / row.run.costPerTask;
    return `Work: about ${formatRatio(ratio)} your setup`;
  };

  const renderRows = (group: Setup[]) => (
    <ol className="grid gap-3">
      {group.map((row) => {
        const { badge, color } = highlight(row);
        const tasks = monthlyTasks(row);
        const mtok = planMTok(row.plan, row.model);
        const shortfalls = findShortfalls(row, current);
        return (
          <li key={`${row.plan.id}-${runLabel(row)}`} data-slot="compared-model" className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4">
            <p>
              <span className="mb-1 flex items-center gap-2.5">
                <LabMark lab={row.model.lab} className="size-5" />
                <span>
                  <span className="text-subheading">{runLabel(row)}</span>
                  {badge && <span className="text-caption"> ({badge})</span>}
                </span>
              </span>
              <span className="block text-caption text-muted-foreground">{planLabel(row.plan)}</span>
              <span className="block text-caption text-muted-foreground tabular-nums">
                {mtok !== undefined && `${formatMTok(mtok)}, `}
                {formatMinutes(row.run.minutesPerTask)}
              </span>
              {shortfalls.length > 0 && (
                <span className="mt-1 block text-caption">
                  Compared with yours: {shortfalls.join(", ")}
                </span>
              )}
            </p>
            <div className="grid gap-1.5">
              {tasks === undefined ? (
                <p className="text-caption text-muted-foreground">{describeUnknownUsage(row)}</p>
              ) : (
                <Bar
                  label="Work"
                  value={formatRatio(tasks / baselineTasks)}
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

  if (monthlyTasks(current) !== undefined) return renderRows(rows);

  const explainWork = (group: Setup[]) => {
    if (group === ownRows && showsRelativeWork) {
      return "Work here is compared with your setup (1x), using API cost per task.";
    }
    return group.some((row) => monthlyTasks(row) !== undefined)
      ? "Work here is compared with the option that does the most, out of those with a work bar (1x)."
      : undefined;
  };

  const renderGroup = (title: string, group: Setup[]) => {
    const explanation = explainWork(group);
    return (
      <div>
        <h3 className="text-heading">{title}</h3>
        {explanation && <p className="mt-1 text-caption text-muted-foreground">{explanation}</p>}
        <div className="mt-3">{renderRows(group)}</div>
      </div>
    );
  };

  return (
    <div className="grid gap-6">
      {renderGroup(ownRows.length > 1 ? "On your plan" : "Your setup", ownRows)}
      {otherRows.length > 0 &&
        renderGroup(
          "On other plans (we can’t compare their usage directly with yours)",
          otherRows,
        )}
    </div>
  );
}
