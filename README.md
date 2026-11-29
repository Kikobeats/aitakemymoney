# AI take my money

A small visualization site that answers one question: is there a better AI plan and model for coding, for what you pay now or less?

Choose your plan, model and effort level. The page:

1. Looks at plans that cost the same as yours or less.
2. Keeps options with an overall score and coding accuracy at least as high as yours.
3. Picks the one with the most estimated monthly usage. If nothing gives you at least 10% more, it tells you to keep your setup. The 10% minimum (`MIN_USAGE_GAIN_PERCENT` in `lib/value.ts`) is our choice.

It then compares the top options by usage and coding accuracy. Speed is shown, but doesn't affect the pick.

- **Uncertain:** the pick is on another plan, and its low usage estimate doesn't beat your plan's high estimate.
- **Rough estimate:** your plan, the pick, or the smaller plan that sets your minimum usage relies on especially weak usage data.
- **Not compared:** a plan in your price range has no reliable usage estimate. It could be better or worse. It's listed only if it could become the pick. One of its models must meet your score and accuracy minimums (or the coding cutoff on `/top`) and be able to beat the known options. On `/`, it must also be able to give you at least 10% more usage if yours is known or has a known minimum. Its usage must stay below any bigger plan from the same company with a known main estimate, even one over budget. It isn't listed if a bigger plan within budget has the same model. On `/`, smaller plans from your own company aren't listed.
- **Close call:** the page says to keep a plan with a known limit, but another plan's high estimate would give you at least 10% more usage than the low estimate for the suggested model. This includes results that only change the model. The other option must still match or beat your current score and accuracy. Smaller plans from your own company don't count. If there are several, it shows the one with the most usage on the main estimates.
- **Usage unknown:** your own plan or model has no reliable usage estimate, so the page can't tell if another plan would give you more. It still compares speed and coding accuracy. If the plan's limit is unknown, it can still compare models on that plan by API cost per task. It suggests the cheapest one that meets your minimums and gives at least 10% more usage. Otherwise, it may show an option on another plan, but not a cheaper one from the same company. A plan gives more than its smaller plans, so the page doesn't show an option that can't give at least 10% more usage on the main estimates. It names the smaller plan that sets this minimum and says that other estimates could change the result.

## Top picks

`/top` summarizes the best options without asking about your plan:

- **Best for your budget:** for each plan price, the option with the most estimated usage among models that are strong at coding. Strong means at least 80% of the top coding accuracy (`STRONG_CODING_PERCENT` in `lib/top.ts`). That cutoff is our choice. With this data, any whole-number cutoff from 77% to 84% gives the same budget picks (`STABLE_CUTOFFS`, checked by a test). `/` uses your own score and accuracy as minimums, while `/top` uses one coding cutoff for everyone and ignores overall score. The 10% minimum and the rule for plans with unknown limits also apply only to `/`, so the two pages can give different answers.
- **Close call:** an option on another plan could match or beat the pick if its high estimate and the pick's low estimate are right. Smaller plans from the pick's company don't count. If there are several, the page names the one with the most usage on the main estimates.
- **Best at one thing:** the most accurate model at coding, and the fastest one that's strong at coding. These don't depend on usage, so models on plans with unknown limits can win.

If a top pick changes, update the expected results in `test/top.test.ts` and `e2e/page.spec.ts`.

Both pages are static. They have no backend, API keys or runtime data fetching.

## Run it

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Check it

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e
```

`pnpm test:e2e` tests the production build in Google Chrome, so run `pnpm build` first. It checks every plan, model and effort combination and takes a few minutes.

The unit tests need a Node.js version that runs TypeScript files directly (22.18 or later).

## How usage is estimated

Providers don't publish limits that can be compared. Third parties estimate what a month of each plan would cost at API prices. The page divides that by the model's average API cost per task:

```
monthly tasks = plan's estimated monthly API value / API cost per task
```

- **Main estimate:** [Wokey](https://wokey.ai/coding-plan-comparison) for Claude and ChatGPT, because it measures real accounts on both. Wokey says its figures compare only roughly because each company has its own API prices and model mix. It also adjusts Claude to one fixed mix of usage. Wokey sells pay-as-you-go access, so it may not be neutral. Its site didn't load when checked again on November 29, 2026, so the figures come from a copy saved earlier that day. Google uses [BenchLeader](https://www.benchleader.com/coding-plans)'s Gemini 4 Neon estimates.
- **BenchLeader's source:** its figures come from [Real API Pricing](https://github.com/Fei-Craft/real-api-pricing), an open dataset by Fei-Craft (MIT license) that partly draws on Awesome Coding Plan (CC BY 4.0). It uses company statements, measured usage and some calculated values. BenchLeader converts its tokens to dollars, and says to treat the results as upper limits.
- **Low and high estimates:** used only to mark a result as uncertain or a close call. They include Wokey's middle 50% of accounts, its previous week for ChatGPT Pro ($200), and estimates for other models, so they aren't one measured range. SemiAnalysis's October 5 figure for ChatGPT Pro ($200) is left out because OpenAI later canceled the lower limit. Wokey's weekly low figures are multiplied by 52 and divided by 12.
- **Fable:** has unknown usage and is never picked for usage. It can use up to half of the weekly limit on Claude Max and Ultra, but Wokey found it uses up its limit faster than its API price suggests.
- **Plan order:** each company's cheaper plans are treated as giving less usage than its bigger ones, based on the limits or plan descriptions they publish. Grok's order comes from LimitDex.

## Update the data

1. **Models:** update `lib/models.ts` from [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models). Each run needs its overall score, [FrontierCode 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0) score, cost and time. If the index version changes, replace every model's numbers, because different versions use different scales. Then update `SNAPSHOT`.
2. **Plans:** check prices, limits, included models and usage estimates in `lib/plans.ts`. If there's no reliable estimate, leave out `usage`. Also check the account counts and notes in `app/page.tsx`.
3. Run every check above. The snapshot test fails if any recommendation changes. Check each change, then update `test/expected-recommendations.ts`.

New plans and models appear in the dropdowns automatically. To change the starting setup, edit `DEFAULT_PLAN`, `DEFAULT_MODEL` and `DEFAULT_EFFORT` in `components/explorer.tsx`.

## What the numbers can't tell you

- Usage is a rough guide. It assumes each model uses up its plan's limit in line with its API price, which may not be true. Estimates for the same plan can differ widely. ChatGPT Plus's range is from $65 to $323, and its main estimate comes from only 5 accounts. Wokey's ChatGPT Pro ($200) figure rose from $736 to $1,095 a week between November 16 and 23, which it says is within sampling error. Its November 2 figure ($581) is left out because the limit seems to have gone up on October 29, partway through that week. That date is inferred from BenchLeader and OpenAI.
- Task cost and speed cover the whole benchmark, not just coding. Only coding accuracy comes from FrontierCode, because coding-only token counts weren't available for every effort level.
- Coding accuracy is the average FrontierCode 2.0 score. It checks if a change is good enough to merge. It isn't the share of changes ready to merge, or of your own tasks a model will get right.
- The match is strict, so an option that's 0.01 points lower on either measure is left out.
- Some estimates are old or cover former versions of a plan. Neither Google AI Ultra plan has a lower estimate, so the uncertainty check can miss problems there.
- ChatGPT Pro $100 and the Grok plans have no reliable current estimate, so they're never picked. The Grok plan details come from LimitDex because x.ai blocked the automated check.
- Carbon and Argon's cost per task uses the $20 output price that starts on December 1, 2026, based on the costs and token counts on their Artificial Analysis pages. Until then, their usage could be higher than shown, which could change some Carbon results.
