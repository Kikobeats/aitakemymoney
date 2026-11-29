import { Suspense } from "react";

import {
  DETAIL_LIST,
  DataSourcesContent,
  Detail,
  DetailGroup,
} from "@/components/data-sources";
import { Disclosure } from "@/components/disclosure";
import { DefaultExplorer, Explorer } from "@/components/explorer";
import { PageShell } from "@/components/page-shell";
import { Plans, RunsTable, UsageTable } from "@/components/reference-tables";
import { createMetadata, SITE_NAME } from "@/lib/metadata";
import { SNAPSHOT } from "@/lib/models";
import { SETUP_PARAMS } from "@/lib/setup-url";
import { MIN_TRADE_OFF_QUALITY_PERCENT, MIN_USAGE_GAIN_PERCENT } from "@/lib/value";

export const metadata = createMetadata({
  title: `Find the best AI plan for your money | ${SITE_NAME}`,
  description:
    "Choose your AI coding plan and model to see if there’s a better option for the same price or less. Compare work, coding accuracy and speed.",
  path: "/",
});

const HIDE_DEFAULT_FOR_SHARED_LINKS = `
const params = new URLSearchParams(location.search);
if (${JSON.stringify(SETUP_PARAMS)}.some((name) => params.has(name))) {
  let element = document.currentScript;
  while ((element = element.previousElementSibling)) element.style.visibility = "hidden";
}`;

function DefaultSetup() {
  return (
    <>
      <DefaultExplorer />
      <script dangerouslySetInnerHTML={{ __html: `{${HIDE_DEFAULT_FOR_SHARED_LINKS}}` }} />
    </>
  );
}

function HowWeChoose() {
  return (
    <div className="mb-6 grid max-w-lg gap-6">
      <DetailGroup title="How we choose">
        <ol className="grid list-decimal gap-2 pl-5 text-(--text-soft)">
          <Detail title="Same level">
            we group models by API input price per 1M tokens: high-end ($3 or more), mid-range
            ($1.50 to $2.99) and small (less than $1.50). The groups are our choice, and price
            doesn’t prove quality.
          </Detail>
          <Detail title="Your budget">the plan must cost the same as yours or less.</Detail>
          <Detail title="At least as good">
            it must match or beat your overall score, coding accuracy and speed. We round some
            numbers on the page, but compare the exact ones.
          </Detail>
          <Detail title="Most work">
            we pick the option that does the most. If it doesn’t do at least{" "}
            {MIN_USAGE_GAIN_PERCENT}% more than yours, you stay. That minimum is our choice.
          </Detail>
        </ol>
        <p className="mt-3 text-(--text-soft)">
          If your plan’s limit is unknown, we first compare the models on your plan by API cost
          per task.
        </p>
      </DetailGroup>

      <DetailGroup title="What the labels mean">
        <ul className={DETAIL_LIST}>
          <Detail title="Hold">
            no option passes every check, but a model shown on another plan does at least{" "}
            {MIN_USAGE_GAIN_PERCENT}% more work. It also has a higher score or accuracy, or is
            clearly faster. Its score and accuracy must be at least{" "}
            {MIN_TRADE_OFF_QUALITY_PERCENT}% of yours. That limit is our choice.
          </Detail>
          <Detail title="Uncertain">
            with other usage estimates, the new plan might not do more work than yours.
          </Detail>
          <Detail title="Close call">
            we say to keep or hold your plan, but with other usage estimates, another plan could do at least{" "}
            {MIN_USAGE_GAIN_PERCENT}% more work.
          </Detail>
          <Detail title="Not compared">
            we have no usage estimate for this plan, but it could be the best option.
          </Detail>
        </ul>
      </DetailGroup>
    </div>
  );
}

export default function Home() {
  return (
    <PageShell current="/">
      <Suspense fallback={<DefaultSetup />}>
        <Explorer />
      </Suspense>
      <Disclosure title="Check subscription limits">
        <p className="mb-6 max-w-lg text-muted-foreground">
          Where published, allowances are multiples of that company’s own cheaper plan. Those
          base plans aren’t comparable, so compare limits within a company only. Plans checked
          on {SNAPSHOT.date}.
        </p>
        <Plans />
      </Disclosure>
      <Disclosure title="See every number">
        <h3 className="mb-3 text-subheading">Models</h3>
        <RunsTable />
        <h3 className="mt-6 mb-3 text-subheading">Plan usage estimates</h3>
        <UsageTable />
      </Disclosure>
      <Disclosure title="How we choose and where the data comes from">
        <HowWeChoose />
        <DataSourcesContent />
      </Disclosure>
    </PageShell>
  );
}
