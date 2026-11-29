"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";

import takeMyMoney from "@/assets/take-my-money.png";
import { BrandText } from "@/components/brand-text";
import { PlanComparison } from "@/components/plan-comparison";
import { SetupForm } from "@/components/setup-form";
import { CATALOG } from "@/lib/catalog";
import {
  describeAccuracy,
  describeSpeed,
  describeSwitch,
  describeUnknownPlans,
  formatAccuracy,
  formatMTok,
  listPlans,
  planLabel,
  runLabel,
} from "@/lib/format";
import { modelLevel } from "@/lib/models";
import { DEFAULT_SETUP, readSetup, resolveSetup, writeSetup } from "@/lib/setup-url";
import {
  MIN_USAGE_GAIN_PERCENT,
  comparedSetups,
  monthlyTasks,
  planMTok,
  plansNotCompared,
  recommend,
  type Recommendation,
  type Setup,
} from "@/lib/value";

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
    : `If you’re open to switching, look at ${runLabel(pick)} with ${planLabel(pick.plan)}.`;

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
    <p>
      <strong>Close call:</strong> with other usage estimates, <BrandText>{planLabel(rival.plan)}</BrandText> with{" "}
      <BrandText>{runLabel(rival)}</BrandText> could do at least {MIN_USAGE_GAIN_PERCENT}% more work than this.
    </p>
  );
}

function Reason({ current, recommendation }: VerdictProps) {
  if (recommendation.kind === "same-plan") {
    return (
      <>
        <p>{describeSwitch(current, recommendation)}</p>
        <p>{describeAccuracy(current.run, recommendation.pick.run)}</p>
        <p>
          The gain in work is estimated from what each task costs through the API.
        </p>
        <p>
          <strong>Usage limit unknown for <BrandText>{planLabel(current.plan)}</BrandText>:</strong> we can compare models
          on your plan, but we can’t tell if another plan would do more work.
        </p>
      </>
    );
  }

  if (recommendation.kind === "switch") {
    const { pick } = recommendation;
    const givesLessMTok = planMTok(pick.plan, pick.model)! < planMTok(current.plan, current.model)!;
    return (
      <>
        <p>{describeSwitch(current, recommendation)}</p>
        <p>{describeAccuracy(current.run, pick.run)}</p>
        {givesLessMTok && (
          <p>
            You get fewer tokens, but we estimate it uses fewer tokens per task.
          </p>
        )}
        {recommendation.isUncertain && (
          <p>
            <strong>This one is uncertain.</strong> With other usage estimates, it could do the
            same work or less.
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
          No {modelLevel(current.model).toLowerCase()} model we can compare for the same price or
          less is at least as good, at least as fast and does at least {MIN_USAGE_GAIN_PERCENT}% more work. Your coding accuracy is{" "}
          {formatAccuracy(current.run.codingAccuracy)}.
        </p>
        <CloseCall rival={recommendation.closeRival} />
      </>
    );
  }

  if (recommendation.minimum) {
    const { plan } = recommendation.minimum;
    return (
      <>
        <p>
          On the main estimates, no option we can compare does at least{" "}
          {MIN_USAGE_GAIN_PERCENT}% more work.
        </p>
        <p>
          <BrandText>{planLabel(plan)}</BrandText> gives {formatMTok(planMTok(plan, current.model)!)} with{" "}
          <BrandText>{current.model.name}</BrandText>, and your plan gives more than that. This could change with other{" "}
          <BrandText>{plan.name}</BrandText> estimates, and we found no reliable estimate for your plan.
        </p>
      </>
    );
  }

  return (
    <>
      <p>
        <BrandText>
        {recommendation.pick?.plan === current.plan
          ? `We can’t compare its usage with ${current.model.name}, because we found no reliable estimate for ${current.model.name}.`
          : "We can’t tell if another plan would do more work, because we found no reliable estimate for your setup."}
        </BrandText>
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
  const { plans: notCompared, mustWin } = plansNotCompared(CATALOG, current);
  const { headline, action } = getAnswer(current, recommendation);

  return (
    <div aria-live="polite">
      <h1 className="text-display text-balance">
        <BrandText>{headline}</BrandText>
      </h1>
      {action && <p className="mt-4 text-subheading text-balance"><BrandText>{action}</BrandText></p>}
      <div className="mt-2 grid gap-2 text-(--text-soft)">
        <Reason current={current} recommendation={recommendation} />
      </div>
      {notCompared.length > 0 && (
        <p className="mt-4 text-muted-foreground">
          <strong className="text-foreground">Not compared:</strong>{" "}
          <BrandText>{listPlans(notCompared)}</BrandText>. We found no reliable usage estimate.{" "}
          <BrandText>{describeUnknownPlans(notCompared, mustWin)}</BrandText>
        </p>
      )}
    </div>
  );
}

const saveSetupInUrl = (setup: Setup) =>
  window.history.replaceState(null, "", writeSetup(window.location.search, setup));

export function Explorer() {
  return <SetupExplorer current={readSetup(useSearchParams())} />;
}

export function DefaultExplorer() {
  return <SetupExplorer current={DEFAULT_SETUP} />;
}

function SetupExplorer({ current }: { current: Setup }) {
  const { plan, model, run } = current;
  const recommendation = recommend(CATALOG, current);
  const rows = comparedSetups(CATALOG, current, recommendation.pick);
  const hasOtherOptions = rows.length > 1;
  const hasWorkBars = rows.some((row) => monthlyTasks(row) !== undefined);
  const isCurrentKnown = monthlyTasks(current) !== undefined;
  const level = modelLevel(model).toLowerCase();

  return (
    <>
      <section>
        <SetupForm
          current={current}
          onPlanChange={(next) => saveSetupInUrl(resolveSetup(next, model, run.effort))}
          onModelChange={(next) => saveSetupInUrl(resolveSetup(plan, next, run.effort))}
          onEffortChange={(next) => saveSetupInUrl(resolveSetup(plan, model, next))}
        />
        <div className="grid items-end gap-6 border-b md:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="md:self-center md:pb-6">
            <Verdict current={current} recommendation={recommendation} />
          </div>
          <div className="group ml-auto w-full max-w-96 overflow-x-clip [clip-path:inset(-2rem_0_0_0)]">
            <div className="motion-safe:animate-shake-once">
            <Image
              src={takeMyMoney}
              alt="Cartoon man frowning and holding out a handful of cash"
              sizes="(min-width: 416px) 384px, 100vw"
              loading="eager"
              className="h-auto w-full translate-x-3.5 translate-y-3.5 -scale-x-100 motion-safe:group-hover:animate-shake"
            />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="plans-title">
        <h2 id="plans-title" className="text-title text-balance">
          What ${plan.price} a month or less gives you
        </h2>
        <div className="mt-2 mb-6 grid gap-2 text-muted-foreground">
        <p>
          <BrandText>
          {hasOtherOptions
            ? `These are the ${level} models on plans for $${plan.price} a month or less. If one falls short of ${runLabel(current)}, its card says why.`
            : `We found no other ${level} models on plans for $${plan.price} a month or less.`}
          </BrandText>
        </p>
        {hasWorkBars && (
        <p>
          Work is how much each option can do in a month
          {isCurrentKnown && " compared with your setup (1x)"}. MTok/mo is millions of tokens a month, including cached ones. Both are estimates for
          using your whole limit on one model. Models use different amounts of tokens per task, so
          more MTok doesn’t always mean more work.
        </p>
        )}
        </div>
        <PlanComparison
          current={current}
          pick={recommendation.pick}
          pickLabel={PICK_LABELS[recommendation.kind]}
          showRelativeUsage={!plan.usage}
        />
      </section>
    </>
  );
}
