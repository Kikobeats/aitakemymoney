import { Bar } from "@/components/bar";
import { CATALOG } from "@/lib/catalog";
import {
  formatAccuracy,
  formatMTok,
  formatMinutes,
  formatRatio,
  planLabel,
  runLabel,
} from "@/lib/format";
import { comparedSetups, isSameSetup, monthlyTasks, planMTok, type Setup } from "@/lib/value";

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

  const describeUnknownUsage = (row: Setup) => {
    if (!showRelativeUsage) return "Work: no reliable estimate";
    if (isSameSetup(row, current)) return "Work: 1x (your setup)";
    const ratio = current.run.costPerTask / row.run.costPerTask;
    return `Work: about ${formatRatio(ratio)} your setup`;
  };

  const renderRows = (group: Setup[]) => (
    <ol className="grid gap-7">
      {group.map((row) => {
        const { badge, color } = highlight(row);
        const tasks = monthlyTasks(row);
        const mtok = planMTok(row.plan, row.model);
        return (
          <li key={`${row.plan.id}-${runLabel(row)}`} data-slot="compared-model">
            <p className="mb-2">
              <span className={badge ? "font-bold" : ""}>{runLabel(row)}</span>
              {badge && <span className="text-sm font-semibold"> ({badge})</span>}
              <span className="block text-sm text-muted-foreground">{planLabel(row.plan)}</span>
              <span className="block text-sm text-muted-foreground">
                {mtok !== undefined && `${formatMTok(mtok)}, `}
                {formatMinutes(row.run.minutesPerTask)}
              </span>
            </p>
            <div className="grid gap-1.5">
              {tasks === undefined ? (
                <p className="text-sm text-muted-foreground">{describeUnknownUsage(row)}</p>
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

  return (
    <div className="grid gap-10">
      <div>
        <h3 className="mb-5 font-semibold">
          {ownRows.length > 1 ? "On your plan" : "Your setup"}
        </h3>
        {renderRows(ownRows)}
      </div>
      {otherRows.length > 0 && (
        <div>
          <h3 className="mb-5 font-semibold">
            On other plans (we can&apos;t compare their usage directly with yours)
          </h3>
          {renderRows(otherRows)}
        </div>
      )}
    </div>
  );
}
