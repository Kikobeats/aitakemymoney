import type { Metadata } from "next";

import { Bar } from "@/components/bar";
import { PageShell } from "@/components/page-shell";
import { SourceLink } from "@/components/source-link";
import { CATALOG } from "@/lib/catalog";
import { couldBeBetter, formatAccuracy, formatTasks, planLabel, runLabel } from "@/lib/format";
import { SNAPSHOT } from "@/lib/models";
import {
  STABLE_CUTOFFS,
  STRONG_CODING_PERCENT,
  budgetPicks,
  fastestStrong,
  mostAccurate,
  strongAccuracy,
  type BudgetPick,
} from "@/lib/top";
import { monthlyTasks, type Setup } from "@/lib/value";

export const metadata: Metadata = {
  title: "Top AI plans and models for coding",
  description:
    "The AI plan and model with the most estimated usage for $20, $100 and $200 a month, plus the most accurate and fastest models for coding.",
};

const PICKS = budgetPicks(CATALOG);
const MOST_TASKS = Math.max(...PICKS.map(({ pick }) => monthlyTasks(pick)!));
const PICK_COLOR = "bg-(--pick)";

function BudgetResult({ budget, pick, closeRival, notCompared }: BudgetPick) {
  const tasks = monthlyTasks(pick)!;

  return (
    <li data-slot="budget-pick">
      <p className="text-muted-foreground">Up to ${budget} a month</p>
      <h3 className="mt-1 text-2xl font-bold tracking-tight">{planLabel(pick.plan)}</h3>
      <p className="mt-1 mb-4 text-lg">Use {runLabel(pick)}.</p>
      <div className="grid gap-1.5">
        <Bar
          label="Tasks/mo"
          value={`~${formatTasks(tasks)}`}
          fraction={tasks / MOST_TASKS}
          color={PICK_COLOR}
          slot="usage-bar"
        />
        <Bar
          label="Accuracy"
          value={formatAccuracy(pick.run.codingAccuracy)}
          fraction={pick.run.codingAccuracy / 100}
          color={PICK_COLOR}
          slot="accuracy-bar"
        />
      </div>
      <div className="mt-4 grid max-w-2xl gap-2 text-sm text-pretty">
        {pick.plan.usage!.warning && (
          <p>
            <strong>Rough estimate:</strong> {pick.plan.usage!.warning}
          </p>
        )}
        {closeRival && (
          <p>
            <strong>Close call:</strong> with other usage estimates, {planLabel(closeRival.plan)}{" "}
            with {runLabel(closeRival)} could give you the same usage or more.
          </p>
        )}
        {notCompared.length > 0 && (
          <p className="text-muted-foreground">
            <strong className="text-foreground">Usage limit unknown:</strong>{" "}
            {notCompared.map(planLabel).join(", ")}. {couldBeBetter(notCompared)}
          </p>
        )}
        <p className="text-muted-foreground">
          Usage source:{" "}
          <SourceLink href={pick.plan.usage!.main.source.url}>
            {pick.plan.usage!.main.source.label}
          </SourceLink>
        </p>
      </div>
    </li>
  );
}

type AwardProps = { title: string; result: string; setup: Setup };

function Award({ title, result, setup }: AwardProps) {
  return (
    <li data-slot="award">
      <p className="text-muted-foreground">{title}</p>
      <h3 className="mt-1 text-2xl font-bold tracking-tight">{runLabel(setup)}</h3>
      <p className="mt-1 text-lg">{result}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Cheapest plan here that includes it: {planLabel(setup.plan)}
      </p>
    </li>
  );
}

export default function TopPage() {
  const accurate = mostAccurate(CATALOG);
  const fastest = fastestStrong(CATALOG);

  return (
    <PageShell current="/top">
      <section>
        <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl">
          The best AI plans for coding
        </h1>
        <p className="mt-5 max-w-2xl text-xl text-pretty">
          For each budget, we pick the model that&apos;s strong at coding and gives you the most
          estimated usage.
        </p>
        <p className="mt-4 max-w-2xl text-pretty text-muted-foreground">
          Check my plan looks for options at least as good as your setup. This page uses one
          coding cutoff for everyone and ignores overall score, so the answers can differ.
        </p>
      </section>

      <section aria-labelledby="budget-title">
        <h2 id="budget-title" className="mb-8 text-2xl font-bold tracking-tight">
          Best we can compare for your budget
        </h2>
        <ol className="grid gap-12">
          {PICKS.map((pick) => (
            <BudgetResult key={pick.budget} {...pick} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="awards-title">
        <h2 id="awards-title" className="mb-8 text-2xl font-bold tracking-tight">
          Best at one thing
        </h2>
        <ul className="grid gap-10 sm:grid-cols-2">
          <Award
            title="Most accurate at coding"
            result={`${formatAccuracy(accurate.run.codingAccuracy)} coding accuracy`}
            setup={accurate}
          />
          <Award
            title="Fastest model that's strong at coding"
            result={`${fastest.run.minutesPerTask} minutes per task`}
            setup={fastest}
          />
        </ul>
      </section>

      <p className="max-w-2xl text-sm text-pretty text-muted-foreground">
        Strong at coding means at least {STRONG_CODING_PERCENT}% of the top accuracy, or{" "}
        {formatAccuracy(strongAccuracy(CATALOG))}. That cutoff is our choice. With this
        data, any whole-number cutoff from {STABLE_CUTOFFS.from}% to {STABLE_CUTOFFS.to}% gives the
        same budget picks. Accuracy is the FrontierCode 2.0 score, which checks if code changes are
        good enough to merge. It isn&apos;t the share of changes ready to merge. Usage is a
        rough third-party estimate of tasks a month if you use your whole limit on one model, not a
        promise from the provider. Grok 4.7 doesn&apos;t reach the coding cutoff, so its plans
        aren&apos;t listed. Fable&apos;s usage is unknown, so it can&apos;t be a budget
        pick. Speed covers the whole benchmark, not just coding. Accuracy and
        speed: <SourceLink href={SNAPSHOT.url}>Artificial Analysis</SourceLink>, {SNAPSHOT.date}. See
        &quot;See how we choose and our sources&quot; under Check my plan for how usage is estimated.
      </p>
    </PageShell>
  );
}
