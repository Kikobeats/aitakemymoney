import { Disclosure } from "@/components/disclosure";
import { Explorer } from "@/components/explorer";
import { PageShell } from "@/components/page-shell";
import { Plans, RunsTable } from "@/components/reference-tables";
import { SourceLink } from "@/components/source-link";
import { SAME_SPEED_PERCENT, planLabel } from "@/lib/format";
import { SNAPSHOT } from "@/lib/models";
import { PLANS, REAL_API_PRICING, monthlyApiValue } from "@/lib/plans";
import { MIN_USAGE_GAIN_PERCENT } from "@/lib/value";

const ESTIMATE_LABEL = { main: "used for the pick", low: "low", high: "high" };

function Method() {
  return (
    <div className="grid max-w-2xl gap-4 text-muted-foreground">
      <p>
        We compare plans that cost the same as yours or less. We look for options with an overall
        score and coding accuracy at least as high as yours, that take no longer per task. Then we
        pick the one that can do the most work. If nothing does at least{" "}
        {MIN_USAGE_GAIN_PERCENT}% more work, you stay. That minimum is our choice. A speed gain of
        up to {SAME_SPEED_PERCENT}% is &quot;about the same speed&quot;. Percentages are rounded.
      </p>
      <p>
        Providers don&apos;t publish limits we can compare, so every usage estimate comes from{" "}
        <SourceLink href={REAL_API_PRICING.url}>{REAL_API_PRICING.label}</SourceLink>, an open
        dataset by Fei-Craft (MIT license), as of {REAL_API_PRICING.date}. Its sources include
        Awesome Coding Plan (CC BY 4.0), and some of its other sources aren&apos;t open data. It
        counts a month as four weeks. Many of its results come from one or a few accounts.
      </p>
      <p>
        For each plan, the main estimate is the newest measured result it has adopted and rates medium
        or high confidence, leaving out Fable and Argon. We multiply its tokens by that model&apos;s average API price
        per MTok (1 million tokens). Dividing by another model&apos;s average price gives its
        MTok/mo. Dividing by its API cost per task gives its work. This assumes every model uses up
        the limit in line with its API price, which may not be true. Task cost and speed cover the
        whole benchmark, not just coding. Treat MTok and work as rough guides.
      </p>
      <p>
        Average prices use the dataset&apos;s token mix: 97% cached, 2.5% new input and 0.5% output.
        For Claude, the 2.5% is priced as cache writes. For Gemini, it&apos;s 90% cached, 9.5% new
        input and 0.5% output. Haiku&apos;s average counts 10% of tokens at its price for longer
        prompts. GPT-6 Astra, GPT-6 Sol, GPT-6 Luna and GPT-6.1 Terra prices come from{" "}
        <SourceLink href="https://developers.openai.com/api/docs/pricing">
          OpenAI API pricing
        </SourceLink>
        .
      </p>
      <p>
        The dataset says Fable uses 4 to 6.5 times as much of the limit as Opus, which is more than
        its price suggests. Gemini 4 Argon has its own limit on Google AI Pro. We treat usage as
        unknown for both and don&apos;t pick them for work. The dataset also says GPT-6 Astra used
        up the ChatGPT Pro ($200) limit about 1.9 times faster than its price suggests, compared
        with an older Sol. If that&apos;s still true, our ChatGPT Pro ($200) estimates for Sol are
        too low.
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
                        {usage[key].monthlyMTok.toLocaleString("en-US")} MTok x $
                        {usage[key].pricePerMTok} = $
                        {Math.round(monthlyApiValue(usage[key])).toLocaleString("en-US")} a month
                        at API prices ({ESTIMATE_LABEL[key]}):{" "}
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
        known, it&apos;s a close call when another plan&apos;s highest estimate would do at least{" "}
        {MIN_USAGE_GAIN_PERCENT}% more work than the lowest estimate for the model we suggest. That
        option must still match or beat your current score, accuracy and speed. Smaller plans from
        your own company don&apos;t count. If there are several, we show the one that does the most
        work on the main estimates.
      </p>
      <p>
        Low and high estimates are the lowest and highest dollar values from adopted measured
        results that started in September 2026 or later, and from separate measurements in
        the notes for that plan&apos;s measured results, used or reported since then. We leave out
        Fable and Argon. Those measurements count even if a newer one replaced them or
        the dataset didn&apos;t use them in its average. They need a token count. Raw token counts
        only count if the adopted result for that model also uses them, or if converting them
        changes it by 5% or less. We leave out other calculations or parts of the same measurement, rounding
        ranges, readings the dataset discarded, readings taken under larger temporary limits, values
        calculated from another plan, and monthly totals based on an assumed number of usage windows
        a week. Claude Ultra&apos;s high estimate uses 5.5 windows a week, because the dataset ties
        that number to usage screenshots. They have no dates, so the number may have changed. Weekly
        readings are multiplied by four. The Claude Ultra main estimate is the
        exception, because the dataset&apos;s adopted result includes one. The estimates cover
        different models and dates, so they&apos;re a rough check, not one measured range. Claude Max
        and Google AI Ultra ($100) have only one estimate, so the check can miss uncertainty there.
        The dataset also has research it hasn&apos;t adopted, and those results can be very
        different.
      </p>
      <p>
        The dataset hasn&apos;t adopted a measured estimate for ChatGPT Pro ($100) or the Grok plans we list, so
        we can&apos;t pick them. Each company&apos;s cheaper plans give less usage than its bigger ones.
        If your plan&apos;s limit is unknown, we first look for the model on your plan with the
        lowest API cost per task that matches or beats your score, accuracy and speed. We
        suggest it if it does at least {MIN_USAGE_GAIN_PERCENT}% more work. Otherwise, we may
        show an option on another plan, but not a cheaper one from the same company. Your plan
        gives more than its smaller plans, so we don&apos;t show that option if, on the main
        estimates, it can&apos;t do at least {MIN_USAGE_GAIN_PERCENT}% more work. We list a plan
        as not compared only if it could become our pick: one of its models must be at least as good
        and as fast as yours, beat the best option we can compare, and do at least{" "}
        {MIN_USAGE_GAIN_PERCENT}% more work than your known or minimum amount, if there is one. The
        plan must give less than any bigger plan from the same company with a known estimate, even
        one over your budget. If its smaller plans already give enough usage for it to beat
        everything we can compare, we say it would do more work. We leave it out if a bigger plan within your budget has the same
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
        pages. Until December 1, Carbon could do more work than we show, which could change some
        results.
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
