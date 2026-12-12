import { Bar } from "@/components/bar";
import { BrandText } from "@/components/brand-text";
import { DataSources } from "@/components/data-sources";
import { LabMark } from "@/components/lab-mark";
import { PageShell } from "@/components/page-shell";
import { SourceLink } from "@/components/source-link";
import { CATALOG } from "@/lib/catalog";
import { createMetadata, SITE_NAME } from "@/lib/metadata";
import { LEVELS } from "@/lib/models";
import {
  describeUnknownPlans,
  formatAccuracy,
  formatMTok,
  formatMinutes,
  formatRatio,
  listPlans,
  planLabel,
  runLabel,
} from "@/lib/format";
import {
  STABLE_CUTOFFS,
  STRONG_CODING_PERCENT,
  budgetPicks,
  fastestStrong,
  mostAccurate,
  strongAccuracy,
  type BudgetPick,
} from "@/lib/top";
import { monthlyTasks, planMTok, usageOf, type Setup } from "@/lib/value";

export const metadata = createMetadata({
  title: `Top AI plans and models for coding | ${SITE_NAME}`,
  description:
    "The AI plan and model that can do the most estimated work for $20, $100 and $200 a month, plus the most accurate and fastest models for coding.",
  path: "/top",
});

const PICKS = budgetPicks(CATALOG);
const PICKS_BY_LEVEL = LEVELS.map(({ name }) => {
  const picks = PICKS.filter(({ level }) => level === name);
  return {
    name,
    picks,
    mostTasks: Math.max(...picks.map(({ pick }) => monthlyTasks(pick)!)),
    baselineTasks: picks.length > 0 ? monthlyTasks(picks[0].pick)! : 0,
  };
}).filter(({ picks }) => picks.length > 0);
const PICK_COLOR = "bg-(--pick)";

type BudgetResultProps = BudgetPick & { mostTasks: number; baselineTasks: number };

function BudgetResult({
  budget,
  pick,
  closeRival,
  notCompared,
  mustWin,
  mostTasks,
  baselineTasks,
}: BudgetResultProps) {
  const tasks = monthlyTasks(pick)!;

  return (
    <li data-slot="budget-pick" className="rounded-xl border bg-card p-4">
      <p className="text-caption text-muted-foreground">Up to ${budget} a month</p>
      <h4 className="mt-1 flex items-center gap-2.5 text-subheading">
        <LabMark lab={pick.plan.lab} className="size-5" />
        {planLabel(pick.plan)}
      </h4>
      <p className="mt-1">Use {runLabel(pick)}.</p>
      <p className="mb-4 text-caption text-muted-foreground tabular-nums">
        {formatMTok(planMTok(pick.plan, pick.model)!)}, {formatMinutes(pick.run.minutesPerTask)}
      </p>
      <div className="grid gap-1.5">
        <Bar
          label="Work"
          value={formatRatio(tasks / baselineTasks)}
          fraction={tasks / mostTasks}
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
      <div className="mt-4 grid gap-2 text-caption">
        {closeRival && (
          <p>
            <strong>Close call:</strong> with other usage estimates, <BrandText>{planLabel(closeRival.plan)}</BrandText>{" "}
            with <BrandText>{runLabel(closeRival)}</BrandText> could do the same work or more.
          </p>
        )}
        {notCompared.length > 0 && (
          <p className="text-muted-foreground">
            <strong className="text-foreground">Usage limit unknown:</strong>{" "}
            <BrandText>{listPlans(notCompared)}</BrandText>.{" "}
            <BrandText>{describeUnknownPlans(notCompared, mustWin)}</BrandText>
          </p>
        )}
        <p className="text-muted-foreground">
          Usage source:{" "}
          <SourceLink href={usageOf(pick.plan, pick.model)!.main.source.url}>
            {usageOf(pick.plan, pick.model)!.main.source.label}
          </SourceLink>
        </p>
      </div>
    </li>
  );
}

type AwardProps = { title: string; result: string; setup: Setup };

function Award({ title, result, setup }: AwardProps) {
  return (
    <li data-slot="award" className="rounded-xl border bg-card p-4">
      <p className="text-caption text-muted-foreground">{title}</p>
      <h3 className="mt-1 flex items-center gap-2.5 text-subheading">
        <LabMark lab={setup.plan.lab} className="size-5" />
        {runLabel(setup)}
      </h3>
      <p className="mt-1">{result}</p>
      <p className="mt-1 text-caption text-muted-foreground">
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
        <h1 className="text-display text-balance">
          The best AI plans for coding
        </h1>
        <p className="mt-4 text-(--text-soft)">
          For each level and budget, we pick the model that’s strong at coding and can do the
          most estimated work.
        </p>
        <p className="mt-2 text-muted-foreground">
          Check my plan looks for options at least as good and as fast as your setup. This page
          uses one coding cutoff for everyone. Overall score and speed don’t affect the
          budget picks, so the answers can differ.
        </p>
      </section>

      <section aria-labelledby="budget-title">
        <h2 id="budget-title" className="mb-2 text-title text-balance">
          Best we can compare for your budget
        </h2>
        <p className="mb-6 text-muted-foreground">
          We compare models at the same level, based on API price. The levels are our choice. Work
          compares each pick with the lowest-budget one at its level (1x). MTok/mo is millions of
          tokens a month, including cached ones. Both are estimates for using your whole limit on
          one model. Models use different amounts of tokens per task,
          so more MTok doesn’t always mean more work.
        </p>
        <div className="grid gap-6">
          {PICKS_BY_LEVEL.map(({ name, picks, mostTasks, baselineTasks }) => (
            <div key={name}>
              <h3 className="mb-3 text-heading">{name} models</h3>
              <ol className="grid gap-3">
                {picks.map((pick) => (
                  <BudgetResult
                    key={pick.budget}
                    {...pick}
                    mostTasks={mostTasks}
                    baselineTasks={baselineTasks}
                  />
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="awards-title">
        <h2 id="awards-title" className="mb-6 text-title text-balance">
          Best at one thing
        </h2>
        <ul className="grid gap-3">
          <Award
            title="Most accurate at coding"
            result={`${formatAccuracy(accurate.run.codingAccuracy)} coding accuracy`}
            setup={accurate}
          />
          <Award
            title="Fastest model that’s strong at coding"
            result={`${fastest.run.minutesPerTask} minutes per task`}
            setup={fastest}
          />
        </ul>
      </section>

      <p className="text-caption text-muted-foreground">
        Strong at coding means at least {STRONG_CODING_PERCENT}% of the top accuracy, or about{" "}
        {formatAccuracy(strongAccuracy(CATALOG))}. That cutoff is our choice, and we use its exact value. With this
        data, any whole-number cutoff from {STABLE_CUTOFFS.from}% to {STABLE_CUTOFFS.to}% gives the
        same budget picks. Grok 4.7 doesn’t reach the coding cutoff, so its plans
        aren’t listed. Usage is unknown for Fable and Gemini 4 Argon, so they can’t be
        budget picks. See
        “How we choose and where the data comes from” under Check my plan for how usage is estimated.
      </p>
      <div className="mt-6">
        <DataSources />
      </div>
    </PageShell>
  );
}
