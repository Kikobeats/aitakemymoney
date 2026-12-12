import type { ReactNode } from "react";

import { Disclosure } from "@/components/disclosure";
import { SourceLink } from "@/components/source-link";
import { SNAPSHOT } from "@/lib/models";
import { OPENCODE_GO_CHECKED, PLANS } from "@/lib/plans";
import { REAL_API_PRICING } from "@/lib/usage";

const PLAN_SOURCES = [
  ...new Map(
    PLANS.flatMap(({ lab, sources }) =>
      sources.map((source) => [source.url, { ...source, lab }] as const),
    ),
  ).values(),
];

export function DetailGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-subheading">{title}</h3>
      {children}
    </section>
  );
}

export function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <strong className="text-foreground">{title}:</strong> {children}
    </li>
  );
}

export const DETAIL_LIST = "grid list-disc gap-2 pl-5 text-(--text-soft)";

export function DataSourcesContent() {
  return (
    <div className="grid max-w-lg gap-6">
      <DetailGroup title="What the numbers mean">
        <ul className={DETAIL_LIST}>
          <Detail title="Work">
            how many benchmark tasks you could do in a month. We divide the plan’s usage,
            valued at API prices, by the model’s API cost per task.
          </Detail>
          <Detail title="MTok/mo">millions of tokens a month, including cached ones.</Detail>
          <Detail title="Accuracy">
            the FrontierCode 2.0 score, which checks if code changes are good enough to merge. It
            isn’t the share of changes ready to merge.
          </Detail>
          <Detail title="Speed">average time per benchmark task.</Detail>
        </ul>
      </DetailGroup>

      <DetailGroup title="Keep in mind">
        <ul className={DETAIL_LIST}>
          <li>
            Usage numbers are rough third-party estimates, not a promise from the provider. We
            assume models use up a plan’s limit in line with their API prices.
          </li>
          <li>
            When a plan has its own estimate for a model, we use it for that model. Other models
            on the plan use the plan’s newest estimate.
          </li>
          <li>
            Claude Max, Claude Ultra, ChatGPT Pro ($200), both Google AI Ultra plans, both OpenCode
            Go plans, and Opus 5.5, Sonnet 5.5 and Neon on their $20 plans have only one estimate we
            can use, so we can’t show how much it might vary.
          </li>
          <li>
            We have no usable estimate for ChatGPT Pro ($100), the Grok plans, Fable or Argon, so
            we can’t compare their work with other plans.
          </li>
          <li>
            OpenCode Go and Go Plus each have one monthly allowance shared by every model. Its size depends on the
            model, so we use the dollar limit OpenCode publishes for using only that model.
          </li>
          <li>Task cost and speed cover the whole benchmark, not just coding.</li>
          <li>
            Carbon and Argon use Google’s December 1, 2026 prices. Until then, Carbon could do
            more work than shown.
          </li>
        </ul>
      </DetailGroup>

      <DetailGroup title="Sources">
        <p className="mb-3 text-(--text-soft)">
          These are saved copies, so they don’t update automatically.
        </p>
        <ul className={DETAIL_LIST}>
          <Detail title="Plan usage">
            <SourceLink href={REAL_API_PRICING.dataUrl}>points.json</SourceLink> from{" "}
            <SourceLink href={REAL_API_PRICING.url}>{REAL_API_PRICING.label}</SourceLink>,{" "}
            {REAL_API_PRICING.date}. It’s an open dataset that includes data from Awesome
            Coding Plan (CC BY 4.0).
          </Detail>
          <Detail title="Scores, accuracy, speed and task costs">
            <SourceLink href={SNAPSHOT.url}>{SNAPSHOT.index}</SourceLink>, checked {SNAPSHOT.date}.
            This isn’t open data.
          </Detail>
          <Detail title="API prices">
            Artificial Analysis, Real API Pricing, and the{" "}
            <SourceLink href="https://platform.claude.com/docs/en/about-claude/pricing">
              Anthropic
            </SourceLink>
            ,{" "}
            <SourceLink href="https://ai.google.dev/gemini-api/docs/pricing">Google</SourceLink>{" "}
            and{" "}
            <SourceLink href="https://developers.openai.com/api/docs/pricing">OpenAI</SourceLink>{" "}
            price pages, checked {SNAPSHOT.date}.
          </Detail>
          <Detail title="Plan prices and limits">
            {PLAN_SOURCES.map(({ lab, label, url }, index) => (
              <span key={url}>
                {index > 0 && ", "}
                {lab}: <SourceLink href={url}>{label}</SourceLink>
              </span>
            ))}
            . Checked {SNAPSHOT.date}, except OpenCode Go, checked {OPENCODE_GO_CHECKED}. LimitDex isn’t official.
          </Detail>
        </ul>
      </DetailGroup>
    </div>
  );
}

export function DataSources() {
  return (
    <Disclosure title="Where does the data come from?">
      <DataSourcesContent />
    </Disclosure>
  );
}
