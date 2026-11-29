import { Disclosure } from "@/components/disclosure";
import { SourceLink } from "@/components/source-link";
import { SNAPSHOT } from "@/lib/models";
import { PLANS } from "@/lib/plans";
import { REAL_API_PRICING } from "@/lib/usage";

const PLAN_SOURCES = [
  ...new Map(
    PLANS.flatMap(({ lab, sources }) =>
      sources.map((source) => [source.url, { ...source, lab }] as const),
    ),
  ).values(),
];

export function DataSources() {
  return (
    <Disclosure title="Where does the data come from?">
      <p className="mb-6 max-w-2xl text-muted-foreground">
        This page uses saved copies of the data, so it doesn&apos;t update automatically. Plan
        usage, some token prices and the token mixes come from an open dataset. Artificial Analysis
        data isn&apos;t open.
      </p>
      <dl className="grid max-w-2xl gap-5 [&_dd]:mt-1 [&_dd]:text-muted-foreground [&_dt]:font-semibold">
        <div>
          <dt>Plan usage</dt>
          <dd>
            <SourceLink href={REAL_API_PRICING.url}>{REAL_API_PRICING.label}</SourceLink>, an
            open dataset from {REAL_API_PRICING.date}. We copy its usage numbers from{" "}
            <SourceLink href={REAL_API_PRICING.dataUrl}>points.json</SourceLink>. They&apos;re
            rough third-party estimates, not a promise from the provider. We use them to calculate
            MTok/mo.
          </dd>
        </div>
        <div>
          <dt>Coding accuracy, overall score, speed and cost per task</dt>
          <dd>
            <SourceLink href={SNAPSHOT.url}>Artificial Analysis</SourceLink>, checked{" "}
            {SNAPSHOT.date}. Coding accuracy is the FrontierCode 2.0 score, which checks if
            code changes are good enough to merge. It isn&apos;t the share of changes ready to merge.
            Faster means less time per benchmark task, and speed covers the whole benchmark, not
            just coding. Costs for Gemini 4 Carbon and Argon use the prices that start on December 1,
            2026.
          </dd>
        </div>
        <div>
          <dt>Work and recommendations</dt>
          <dd>
            Our own calculations. Work is the estimated value of a plan&apos;s usage at API
            prices, divided by the model&apos;s API cost per task.
          </dd>
        </div>
        <div>
          <dt>Token prices</dt>
          <dd>
            Artificial Analysis, Real API Pricing, and the{" "}
            <SourceLink href="https://platform.claude.com/docs/en/about-claude/pricing">
              Anthropic
            </SourceLink>
            ,{" "}
            <SourceLink href="https://ai.google.dev/gemini-api/docs/pricing">Google</SourceLink>{" "}
            and{" "}
            <SourceLink href="https://developers.openai.com/api/docs/pricing">OpenAI</SourceLink>{" "}
            pricing pages, checked {SNAPSHOT.date}.
          </dd>
        </div>
        <div>
          <dt>Plan prices and limits</dt>
          <dd>
            Checked {SNAPSHOT.date}. Grok plan details come from LimitDex, which isn&apos;t
            official or open data. The rest come from the providers.
            <ul className="mt-2 list-disc pl-5">
              {PLAN_SOURCES.map(({ lab, label, url }) => (
                <li key={url}>
                  {lab}: <SourceLink href={url}>{label}</SourceLink>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </Disclosure>
  );
}
