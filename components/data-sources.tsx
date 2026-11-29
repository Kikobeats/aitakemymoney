import { SourceLink } from "@/components/source-link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SNAPSHOT } from "@/lib/models";
import { PLANS, REAL_API_PRICING } from "@/lib/plans";

const PLAN_SOURCES = [
  ...new Map(
    PLANS.flatMap(({ lab, sources }) =>
      sources.map((source) => [source.url, { ...source, lab }] as const),
    ),
  ).values(),
];

export function DataSources() {
  return (
    <Dialog>
      <DialogTrigger className="cursor-pointer rounded-sm py-1 text-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        Where does the data come from?
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-6 p-6 text-base sm:max-w-lg">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-bold">Where the data comes from</DialogTitle>
          <DialogDescription className="text-base">
            We save this data by hand, so it doesn&apos;t update automatically. Only plan usage
            comes from an open dataset.
          </DialogDescription>
        </DialogHeader>
        <dl className="-mx-6 grid gap-5 overflow-y-auto px-6 [&_dd]:mt-1 [&_dd]:text-muted-foreground [&_dt]:font-semibold">
          <div>
            <dt>Plan usage</dt>
            <dd>
              <SourceLink href={REAL_API_PRICING.url}>{REAL_API_PRICING.label}</SourceLink>, an
              open dataset from {REAL_API_PRICING.date}. Some of its own sources aren&apos;t open.
              Its estimates are rough, and we use them to estimate MTok/mo.
            </dd>
          </div>
          <div>
            <dt>Coding accuracy, overall score, speed and cost per task</dt>
            <dd>
              <SourceLink href={SNAPSHOT.url}>Artificial Analysis</SourceLink>, checked{" "}
              {SNAPSHOT.date}. This isn&apos;t open data. Coding accuracy is the FrontierCode 2.0
              score. Costs for Gemini 4 Carbon and Argon use the prices that start on December 1,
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
              pricing pages.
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
      </DialogContent>
    </Dialog>
  );
}
