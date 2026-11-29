import { Disclosure } from "@/components/disclosure";
import { Explorer } from "@/components/explorer";
import { PageShell } from "@/components/page-shell";
import { Plans, RunsTable } from "@/components/reference-tables";
import { SourceLink } from "@/components/source-link";
import { SAME_SPEED_PERCENT, planLabel } from "@/lib/format";
import { SNAPSHOT } from "@/lib/models";
import { PLANS } from "@/lib/plans";
import { MIN_USAGE_GAIN_PERCENT } from "@/lib/value";

const ESTIMATE_LABEL = { main: "used for the pick", low: "low", high: "high" };

function Method() {
  return (
    <div className="grid max-w-2xl gap-4 text-muted-foreground">
      <p>
        We compare plans that cost the same as yours or less. We look for models with an overall
        score and coding accuracy at least as high as yours, then pick the option with the most
        estimated usage. If nothing gives you at least {MIN_USAGE_GAIN_PERCENT}% more usage, you
        stay. That minimum is our choice. Speed doesn&apos;t affect the pick. A speed difference of up to{" "}
        {SAME_SPEED_PERCENT}% is &quot;about the same speed&quot;. Percentages are rounded.
      </p>
      <p>
        Plans limit usage, but providers don&apos;t publish limits we can compare. We use third-party
        estimates of what a month of each plan would cost at API prices, then divide by the
        model&apos;s API cost per task. This assumes every model uses up the limit in line with its
        API price, which may not be true. Wokey found that Fable uses up its limit faster than
        that, so we treat its usage as unknown and don&apos;t pick it for usage. The task cost and speed cover the whole benchmark, not
        just coding. Treat usage as a rough guide.
      </p>
      <ul className="grid gap-3">
        {PLANS.map(
          ({ id, usage, ...plan }) =>
            usage && (
              <li key={id}>
                <strong className="text-foreground">{planLabel({ id, ...plan })}</strong>
                <ul className="mt-1 list-disc pl-5">
                  {(["main", "low", "high"] as const)
                    .filter((key) => key === "main" || usage[key] !== usage.main)
                    .map((key) => (
                      <li key={key}>
                        ${usage[key].monthlyApiValue.toLocaleString("en-US")} a month (
                        {ESTIMATE_LABEL[key]}):{" "}
                        <SourceLink href={usage[key].source.url}>
                          {usage[key].source.label}
                        </SourceLink>
                      </li>
                    ))}
                </ul>
              </li>
            ),
        )}
      </ul>
      <p>
        If a pick on another plan has a lowest estimate that doesn&apos;t beat your plan&apos;s
        highest, we call the recommendation uncertain. If we say to keep your plan and its limit is
        known, it&apos;s a close call when another plan&apos;s highest estimate would give you at
        least {MIN_USAGE_GAIN_PERCENT}% more usage than the lowest estimate for the model we
        suggest. That option must still match or beat your current score and accuracy. Smaller plans from your
        own company don&apos;t count. If there are several, we show the one with the most usage on
        the main estimates. The low, main and high figures can come from
        different models, dates and methods, so they&apos;re a rough check, not one measured range.
        Some cover only one model, and one covers a former plan.
      </p>
      <p>
        Wokey&apos;s site didn&apos;t load when we checked again on {SNAPSHOT.date}, so its figures
        come from a copy we saved earlier that day. Wokey sells pay-as-you-go access, so it may not
        be neutral. BenchLeader&apos;s figures come from{" "}
        <SourceLink href="https://github.com/Fei-Craft/real-api-pricing">
          Real API Pricing
        </SourceLink>
        , an open dataset by Fei-Craft (MIT license) that partly draws on Awesome Coding Plan (CC BY
        4.0). It uses company statements, measured usage and some calculated values. BenchLeader
        converts its tokens to dollars, and says to treat the results as upper limits.
      </p>
      <p>
        Wokey measures real accounts: 134 for Claude Pro, 14 for Claude Max, 56 for Claude Ultra, 5
        for ChatGPT Plus and 14 for ChatGPT Pro ($200). It says its dollar figures compare only
        roughly because each company has its own API prices and model mix. It also adjusts Claude to
        one fixed mix of usage. Its ChatGPT Pro ($200) figure went from $736 to $1,095 a week between
        November 16 and 23, which it says is within sampling error. We use $736 for the low estimate.
        We left out its earlier $581 figure, dated November 2, because the limit seems to have gone
        up on October 29, partway through that week. We inferred that date from BenchLeader and
        OpenAI.
        We left out SemiAnalysis&apos;s October 5 figure for that plan because OpenAI later canceled
        the lower limit. We convert Wokey&apos;s weekly low figures to months by multiplying by 52 and dividing by 12. BenchLeader has no
        lower estimate for either Google AI Ultra plan, so the check can miss uncertainty there.
      </p>
      <p>
        We found no reliable current estimate for ChatGPT Pro ($100) or the Grok plans, so we
        can&apos;t pick them. Each company&apos;s cheaper plans give less usage than its bigger ones.
        If your plan&apos;s limit is unknown, we first look for the model on your plan with the
        lowest API cost per task and a score and coding accuracy at least as high as yours. We
        suggest it if it gives you at least {MIN_USAGE_GAIN_PERCENT}% more usage. Otherwise, we may
        show an option on another plan, but not a cheaper one from the same company. Your plan
        gives more than its smaller plans, so we don&apos;t show that option if, on the main
        estimates, it can&apos;t give you at least {MIN_USAGE_GAIN_PERCENT}% more usage. We list a plan
        as not compared only if it could become our pick: one of its models must be at least as good
        as yours and able to beat the best option we can compare and give you at least{" "}
        {MIN_USAGE_GAIN_PERCENT}% more usage than your known or minimum usage, if there is one. The
        plan must give less than any bigger plan from the same company with a known estimate, even
        one over your budget. We leave it out if a bigger plan within your budget has the same
        model, or if it&apos;s a smaller plan from your own company. Google&apos;s plan prices are rounded.
      </p>
      <p>
        Scores, coding accuracy, costs, times, release dates and token prices come from the{" "}
        <SourceLink href={SNAPSHOT.url}>{SNAPSHOT.index}</SourceLink>, checked {SNAPSHOT.date},
        except for the price details below. We include current Anthropic, Google, OpenAI and xAI
        models that score at least 35 at their highest measured effort. Claude runs marked
        &quot;Default Fallback&quot; in the source include its fallback setup.
      </p>
      <p>
        Gemini 4 Carbon and Argon are shown at $4 / $20 per 1M input / output tokens, which starts
        on December 1, 2026. Until then, Google charges $2 / $10 (
        <SourceLink href="https://ai.google.dev/gemini-api/docs/pricing">
          Google API pricing
        </SourceLink>
        , checked {SNAPSHOT.date}). Their
        cost per task uses the $20 output price, based on the costs and token counts on the{" "}
        <SourceLink href="https://artificialanalysis.ai/models/gemini-4-carbon">Carbon</SourceLink>{" "}
        and{" "}
        <SourceLink href="https://artificialanalysis.ai/models/gemini-4-argon">Argon</SourceLink>{" "}
        pages. Until December 1, their usage could be higher than we show, which could change some
        Carbon results. BenchLeader&apos;s $17 Argon estimate seems to use the lower prices.
      </p>
      <p>
        Claude Haiku 5.5 is shown at its price for prompts up to 100,000 tokens. Longer prompts cost
        $0.50 / $2.50 (
        <SourceLink href="https://platform.claude.com/docs/en/about-claude/pricing">
          Anthropic API pricing
        </SourceLink>
        , checked {SNAPSHOT.date}).
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <PageShell current="/">
      <Explorer />
      <Disclosure title="Check subscription limits">
        <p className="mb-6 max-w-2xl text-muted-foreground">
          Where published, allowances are multiples of that company&apos;s own cheaper plan. Those
          base plans aren&apos;t comparable, so compare limits within a company only. Plans checked
          on {SNAPSHOT.date}.
        </p>
        <Plans />
      </Disclosure>
      <Disclosure title="See how we choose and our sources">
        <Method />
      </Disclosure>
      <Disclosure title="See every number">
        <RunsTable />
      </Disclosure>
    </PageShell>
  );
}
