import { LabMark } from "@/components/lab-mark";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatExactAccuracy,
  formatScore,
  formatTaskCost,
  planLabel,
  usd,
} from "@/lib/format";
import { MODELS } from "@/lib/models";
import { PLANS, type Plan } from "@/lib/plans";
import { monthlyApiValue } from "@/lib/usage";
import { modelsInPlan, usageGroups, type UsageGroup } from "@/lib/value";

const ESTIMATES = [
  ["main", "Main"],
  ["low", "Low"],
  ["high", "High"],
] as const;

const formatCount = (value: number) => Math.round(value).toLocaleString("en-US");


function PlanName({ plan }: { plan: Plan }) {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <LabMark lab={plan.lab} />
      {plan.name}
    </span>
  );
}

function PlanSources({ plan }: { plan: Plan }) {
  return (
    <ul className="grid gap-1">
      {plan.sources.map(({ label, url }) => (
        <li key={url}>
          <a href={url} className="underline underline-offset-4">
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Plans() {
  return (
    <>
      <ul className="border-t md:hidden">
        {PLANS.map((plan) => (
          <li key={plan.id} className="border-b py-4 text-caption">
            <div className="flex justify-between">
              <PlanName plan={plan} />
              <span className="tabular-nums">${plan.price} per month</span>
            </div>
            <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-y-1 [&_dt]:text-muted-foreground">
              <dt>Allowance</dt>
              <dd>{plan.allowance}</dd>
              <dt>Short limit</dt>
              <dd>{plan.shortWindow}</dd>
              <dt>Weekly limit</dt>
              <dd>{plan.weeklyLimit}</dd>
              <dt>Source</dt>
              <dd>
                <PlanSources plan={plan} />
              </dd>
            </dl>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <PlansTable />
      </div>
    </>
  );
}

function PlansTable() {
  return (
    <Table label="Subscription plans">
      <TableHeader>
        <TableRow>
          <TableHead>Plan</TableHead>
          <TableHead className="text-right">Per month</TableHead>
          <TableHead>Allowance</TableHead>
          <TableHead>Short limit</TableHead>
          <TableHead>Weekly limit</TableHead>
          <TableHead>Source</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {PLANS.map((plan) => (
          <TableRow key={plan.id}>
            <TableCell>
              <PlanName plan={plan} />
            </TableCell>
            <TableCell className="text-right tabular-nums">${plan.price}</TableCell>
            <TableCell className="whitespace-normal">{plan.allowance}</TableCell>
            <TableCell className="whitespace-normal">{plan.shortWindow}</TableCell>
            <TableCell className="whitespace-normal">{plan.weeklyLimit}</TableCell>
            <TableCell className="whitespace-normal">
              <PlanSources plan={plan} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RunsTable() {
  return (
    <Table label="Every model run">
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          <TableHead>Effort</TableHead>
          <TableHead className="text-right">Score</TableHead>
          <TableHead className="text-right">API cost per task</TableHead>
          <TableHead className="text-right">Coding accuracy</TableHead>
                    <TableHead className="text-right">Minutes per task</TableHead>
          <TableHead className="text-right">Input / output per 1M tokens</TableHead>
          <TableHead>Released</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {MODELS.flatMap((model) => model.runs.map((run) => ({ model, run }))).map(({ model, run }) => (
          <TableRow key={`${model.id}-${run.effort}`}>
            <TableCell>
              <span className="flex items-center gap-2">
                <LabMark lab={model.lab} />
                {model.name}
              </span>
            </TableCell>
            <TableCell>{run.effort}</TableCell>
            <TableCell className="text-right">{formatScore(run.score)}</TableCell>
            <TableCell className="text-right">{formatTaskCost(run.costPerTask)}</TableCell>
            <TableCell className="text-right">{formatExactAccuracy(run.codingAccuracy)}</TableCell>
            <TableCell className="text-right">{run.minutesPerTask.toFixed(1)}</TableCell>
            <TableCell className="text-right">
              {usd(model.inputPrice)} / {usd(model.outputPrice)}
            </TableCell>
            <TableCell>{model.released}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const describeModels = (plan: Plan, groups: UsageGroup[], { models }: UsageGroup) => {
  if (groups.length > 1) return models.map(({ name }) => name).join(", ");
  const missing = modelsInPlan(MODELS, plan).filter((model) => !models.includes(model));
  return missing.length === 0
    ? "All models"
    : `All except ${missing.map(({ name }) => name).join(", ")}`;
};

export function UsageTable() {
  return (
    <Table label="Plan usage estimates">
      <TableHeader>
        <TableRow>
          <TableHead>Plan</TableHead>
          <TableHead>Models</TableHead>
          <TableHead>Estimate</TableHead>
          <TableHead className="text-right">MTok/mo</TableHead>
          <TableHead className="text-right">Average API price per MTok</TableHead>
          <TableHead className="text-right">Monthly value at API prices</TableHead>
          <TableHead>Source</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {PLANS.flatMap((plan) => {
          const groups = usageGroups(MODELS, plan);
          return groups.flatMap((group) => {
            const { models, usage } = group;
            return ESTIMATES.filter(([key]) => key === "main" || usage[key] !== usage.main).map(
              ([key, label]) => {
                const estimate = usage[key];
                const groupId = models.map(({ id }) => id).join("+");
                return (
                  <TableRow key={`${plan.id}-${groupId}-${key}`}>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <LabMark lab={plan.lab} />
                        {planLabel(plan)}
                      </span>
                    </TableCell>
                    <TableCell>{describeModels(plan, groups, group)}</TableCell>
                    <TableCell>{label}</TableCell>
                    <TableCell className="text-right">{formatCount(estimate.monthlyMTok)}</TableCell>
                    <TableCell className="text-right">${estimate.pricePerMTok}</TableCell>
                    <TableCell className="text-right">
                      ${formatCount(monthlyApiValue(estimate))}
                    </TableCell>
                    <TableCell>
                      <a href={estimate.source.url} className="underline underline-offset-4">
                        {estimate.source.label}
                      </a>
                    </TableCell>
                  </TableRow>
                );
              },
            );
          });
        })}
      </TableBody>
    </Table>
  );
}
