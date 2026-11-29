"use client";

import { useState } from "react";

import { PlanComparison } from "@/components/plan-comparison";
import { SetupForm } from "@/components/setup-form";
import { CATALOG } from "@/lib/catalog";
import {
  couldBeBetter,
  describeAccuracy,
  describeSpeed,
  describeSwitch,
  formatAccuracy,
  formatTasks,
  planLabel,
  runLabel,
} from "@/lib/format";
import { MODELS, SNAPSHOT, type Effort } from "@/lib/models";
import { PLANS } from "@/lib/plans";
import {
  MIN_USAGE_GAIN_PERCENT,
  closestRun,
  comparedSetups,
  modelsInPlan,
  plansNotCompared,
  recommend,
  type Recommendation,
  type Setup,
} from "@/lib/value";

const DEFAULT_PLAN = PLANS.find(({ id }) => id === "claude-ultra")!;
const DEFAULT_MODEL = MODELS.find(({ id }) => id === "claude-opus-5-5")!;
const DEFAULT_EFFORT: Effort = "medium";

type VerdictProps = { current: Setup; recommendation: Recommendation };

const PICK_LABELS = {
  stay: "You now, keep this",
  switch: "Best pick",
  "same-plan": "Best on your plan",
  unknown: "Option to consider",
};

const describeOption = (current: Setup, pick: Setup) =>
  pick.plan === current.plan
    ? `Consider ${runLabel(pick)} on your plan.`
    : `If you're open to switching, look at ${runLabel(pick)} with ${planLabel(pick.plan)}.`;

const getAnswer = (current: Setup, { kind, pick }: Recommendation) => {
  if (kind === "same-plan") {
    return { headline: `Use ${runLabel(pick)} on your plan.`, action: undefined };
  }
  if (kind === "unknown") {
    return {
      headline: current.plan.usage
        ? `Usage unknown for ${current.model.name}.`
        : `Usage limit unknown for ${planLabel(current.plan)}.`,
      action: pick && describeOption(current, pick),
    };
  }
  if (kind === "stay") {
    return {
      headline: `Keep ${planLabel(current.plan)}.`,
      action: `Keep using ${runLabel(current)}.`,
    };
  }
  return {
    headline:
      pick.plan === current.plan
        ? `Keep ${planLabel(current.plan)}.`
        : `Switch to ${planLabel(pick.plan)}.`,
    action: `Use ${runLabel(pick)}.`,
  };
};

function CloseCall({ rival }: { rival: Setup | undefined }) {
  if (!rival) return null;
  return (
    <p className="text-base">
      <strong>Close call:</strong> with other usage estimates, {planLabel(rival.plan)} with{" "}
      {runLabel(rival)} could give you at least {MIN_USAGE_GAIN_PERCENT}% more usage than this.
    </p>
  );
}

function Reason({ current, recommendation }: VerdictProps) {
  if (recommendation.kind === "same-plan") {
    return (
      <>
        <p>{describeSwitch(current, recommendation)}</p>
        <p>{describeAccuracy(current.run, recommendation.pick.run)}</p>
        <p className="text-base">
          The usage gain is estimated from what each task costs through the API.
        </p>
        <p className="text-base">
          <strong>Usage limit unknown for {planLabel(current.plan)}:</strong> we can compare models
          on your plan, but we can&apos;t tell if another plan would give you more usage.
        </p>
      </>
    );
  }

  if (recommendation.kind === "switch") {
    return (
      <>
        <p>{describeSwitch(current, recommendation)}</p>
        <p>{describeAccuracy(current.run, recommendation.pick.run)}</p>
        {recommendation.isUncertain && (
          <p className="text-base">
            <strong>This one is uncertain.</strong> With other usage estimates, you could get the
            same usage or less.
          </p>
        )}
        <CloseCall rival={recommendation.closeRival} />
      </>
    );
  }

  if (recommendation.kind === "stay") {
    return (
      <>
        <p>
          Nothing we can compare for the same price or less is at least as good and gives you at
          least {MIN_USAGE_GAIN_PERCENT}% more usage. Your coding accuracy is{" "}
          {formatAccuracy(current.run.codingAccuracy)}.
        </p>
        <CloseCall rival={recommendation.closeRival} />
      </>
    );
  }

  if (recommendation.minimum) {
    const { plan, tasks } = recommendation.minimum;
    return (
      <>
        <p>
          On the main estimates, no option we can compare gives you at least{" "}
          {MIN_USAGE_GAIN_PERCENT}% more usage.
        </p>
        <p className="text-base">
          {planLabel(plan)} gives about {formatTasks(tasks)} tasks a month with{" "}
          {runLabel(current)}, and your plan gives more than that. This could change with other{" "}
          {plan.name} estimates, and we found no reliable estimate for your plan.
        </p>
      </>
    );
  }

  return (
    <>
      <p>
        {recommendation.pick?.plan === current.plan
          ? `We can't compare its usage with ${current.model.name}, because we found no reliable estimate for ${current.model.name}.`
          : "We can't tell if another plan would give you more usage, because we found no reliable estimate for your setup."}
      </p>
      {recommendation.pick && (
        <p>
          {describeSpeed(current.run, recommendation.pick.run)}.{" "}
          {describeAccuracy(current.run, recommendation.pick.run)}
        </p>
      )}
    </>
  );
}

function Verdict({ current, recommendation }: VerdictProps) {
  const { pick } = recommendation;
  const notCompared = plansNotCompared(CATALOG, current);
  const minimumPlan = recommendation.kind === "unknown" ? recommendation.minimum?.plan : undefined;
  const warnings = new Set(
    [current.plan, pick?.plan, minimumPlan].flatMap((plan) => plan?.usage?.warning ?? []),
  );
  const { headline, action } = getAnswer(current, recommendation);

  return (
    <div aria-live="polite">
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl">
        {headline}
      </h1>
      {action && <p className="mt-4 text-2xl font-semibold text-balance">{action}</p>}
      <div className="mt-5 grid max-w-2xl gap-2 text-xl text-pretty">
        <Reason current={current} recommendation={recommendation} />
      </div>
      {[...warnings].map((warning) => (
        <p key={warning} className="mt-4 max-w-2xl text-pretty text-muted-foreground">
          <strong className="text-foreground">Rough estimate:</strong> {warning}
        </p>
      ))}
      {notCompared.length > 0 && (
        <p className="mt-4 max-w-2xl text-pretty text-muted-foreground">
          <strong className="text-foreground">Not compared:</strong>{" "}
          {notCompared.map(planLabel).join(", ")}. We found no reliable usage estimate.{" "}
          {couldBeBetter(notCompared)}
        </p>
      )}
    </div>
  );
}

export function Explorer() {
  const [plan, setPlan] = useState(DEFAULT_PLAN);
  const [preferredModel, setPreferredModel] = useState(DEFAULT_MODEL);
  const [preferredEffort, setPreferredEffort] = useState(DEFAULT_EFFORT);

  const availableModels = modelsInPlan(MODELS, plan);
  const model = availableModels.includes(preferredModel) ? preferredModel : availableModels[0];
  const current = { plan, model, run: closestRun(model, preferredEffort) };
  const recommendation = recommend(CATALOG, current);
  const hasOtherOptions = comparedSetups(CATALOG, current, recommendation.pick).length > 1;

  return (
    <>
      <section>
        <SetupForm
          current={current}
          onPlanChange={setPlan}
          onModelChange={setPreferredModel}
          onEffortChange={setPreferredEffort}
        />
        <Verdict current={current} recommendation={recommendation} />
      </section>

      <section aria-labelledby="plans-title">
        <h2 id="plans-title" className="text-2xl font-bold tracking-tight">
          What ${plan.price} a month or less gives you
        </h2>
        <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">
          {hasOtherOptions
            ? `The other options match or beat ${runLabel(current)} on overall score and coding accuracy.`
            : `No other model we can compare matches or beats ${runLabel(current)} on overall score and coding accuracy.`}{" "}
          Tasks/mo is the estimated number of tasks a month if you use your whole limit on one
          model.
        </p>
        <PlanComparison
          current={current}
          pick={recommendation.pick}
          pickLabel={PICK_LABELS[recommendation.kind]}
          showRelativeUsage={recommendation.kind === "same-plan"}
        />
        <p className="mt-8 max-w-2xl text-sm text-muted-foreground">
          Accuracy is the FrontierCode 2.0 score, which checks if code changes are good enough to
          merge. It isn&apos;t the share of changes ready to merge. Faster means less time per benchmark task. Usage is a third-party estimate, not a
          promise from the provider. Accuracy and speed:{" "}
          <a href={SNAPSHOT.url} className="text-foreground underline underline-offset-4">
            Artificial Analysis
          </a>
          , {SNAPSHOT.date}. See below for usage sources.
        </p>
      </section>
    </>
  );
}
