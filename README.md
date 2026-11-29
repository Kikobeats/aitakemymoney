# AI take my money

A small visualization site that answers one question: is there a better AI plan and model for coding, for what you pay now or less?

Choose your plan, model and effort level. The page:

1. Looks at plans that cost the same as yours or less.
2. Keeps options that are at least as fast as yours, with an overall score and coding accuracy at least as high.
3. Picks the one that can do the most estimated work a month. If nothing does at least 10% more, it tells you to keep your setup. The 10% minimum (`MIN_USAGE_GAIN_PERCENT` in `lib/value.ts`) is our choice.

It then compares the top options by work, MTok/mo, speed and coding accuracy. MTok/mo is millions of tokens a month, including cached ones. It's shown, but doesn't affect the pick, because models use different amounts of tokens per task.

- **Uncertain:** the pick is on another plan, and its low usage estimate doesn't beat your plan's high estimate.
- **Rough estimate:** your plan, the pick, or the smaller plan that sets your minimum usage relies on especially weak usage data.
- **Not compared:** a plan in your price range has no reliable usage estimate. It could be better or worse. If its smaller plans already give enough usage for it to beat everything the page can compare, the page says it would do more work. It's listed only if it could become the pick. One of its models must meet your score, accuracy and speed minimums (or the coding cutoff on `/top`) and be able to beat the known options. On `/`, it must also be able to give you at least 10% more usage if yours is known or has a known minimum. Its usage must stay below any bigger plan from the same company with a known main estimate, even one over budget. It isn't listed if a bigger plan within budget has the same model. On `/`, smaller plans from your own company aren't listed.
- **Close call:** the page says to keep a plan with a known limit, but another plan's high estimate would give you at least 10% more usage than the low estimate for the suggested model. This includes results that only change the model. The other option must still match or beat your current score, accuracy and speed. Smaller plans from your own company don't count. If there are several, it shows the one with the most usage on the main estimates.
- **Usage unknown:** your own plan or model has no reliable usage estimate, so the page can't tell if another plan would give you more. It still compares speed and coding accuracy. If the plan's limit is unknown, it can still compare models on that plan by API cost per task. It suggests the cheapest one that meets your minimums and gives at least 10% more usage. Otherwise, it may show an option on another plan, but not a cheaper one from the same company. A plan gives more than its smaller plans, so the page doesn't show an option that can't give at least 10% more usage on the main estimates. It names the smaller plan that sets this minimum and says that other estimates could change the result.

## Top picks

`/top` summarizes the best options without asking about your plan:

- **Best for your budget:** for each plan price, the option with the most estimated usage among models that are strong at coding. Strong means at least 80% of the top coding accuracy (`STRONG_CODING_PERCENT` in `lib/top.ts`). That cutoff is our choice. With this data, any whole-number cutoff from 77% to 84% gives the same budget picks (`STABLE_CUTOFFS`, checked by a test). `/` uses your own score, accuracy and speed as minimums, while `/top` uses one coding cutoff for everyone. Overall score and speed don't affect its budget picks. The 10% minimum and the rule for plans with unknown limits also apply only to `/`, so the two pages can give different answers.
- **Close call:** an option on another plan could match or beat the pick if its high estimate and the pick's low estimate are right. Smaller plans from the pick's company don't count. If there are several, the page names the one with the most usage on the main estimates.
- **Best at one thing:** the most accurate model at coding, and the fastest one that's strong at coding. These don't depend on usage, so models on plans with unknown limits can win.

If a top pick changes, update the expected results in `test/top.test.ts` and `e2e/page.spec.ts`.

Both pages end with a "Where does the data come from?" dialog. Only plan usage comes from an open dataset. Scores, coding accuracy, speed and task costs come from Artificial Analysis, which isn't open data.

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

Providers don't publish limits that can be compared. Every usage estimate comes from [Real API Pricing](https://github.com/Fei-Craft/real-api-pricing), an open dataset that estimates how many tokens a plan gives with a given model:

```
API value = measured MTok/mo x that model's average API price per MTok
MTok/mo   = API value / this model's average API price per MTok
work      = API value / this model's API cost per task
```

Work is shown relative to your setup (or to the best option, if your usage is unknown). On `/top`, it's relative to the cheapest budget's pick.

- **Main estimate:** the newest measured result that the dataset has adopted and rates medium or high confidence, leaving out Fable and Argon. Results calculated from another plan don't count, so ChatGPT Pro ($100) and the Grok plans stay unknown. The exception is Claude Ultra, because its adopted result combines a post on X with a value calculated from Claude Pro. All links go to commit `cce3f28` (November 25, 2026).
- **License:** the dataset is by Fei-Craft (MIT license). Its sources include Awesome Coding Plan (CC BY 4.0), and some of its other sources aren't open data. It counts a month as four weeks. Many of its results come from one or a few accounts.
- **Average price per MTok:** uses the dataset's token mix: 97% cached, 2.5% new input and 0.5% output. For Claude, the 2.5% is priced as cache writes. For Gemini, it's 90%, 9.5% and 0.5%. Haiku's average counts 10% of tokens at its price for longer prompts. GPT-6 Astra, GPT-6 Sol, GPT-6 Luna and GPT-6.1 Terra prices come from [OpenAI](https://developers.openai.com/api/docs/pricing).
- **Low and high estimates:** used only to mark a result as uncertain or a close call. They're the lowest and highest dollar values from adopted measured results that started in September 2026 or later, and from separate measurements in the notes for that plan's measured results, used or reported since then. Fable and Argon are left out. Those measurements count even if a newer one replaced them or the dataset didn't use them in its average. They need a token count. Raw token counts only count if the adopted result for that model also uses them, or if converting them changes it by 5% or less. These don't count: other calculations or parts of the same measurement, rounding ranges, readings the dataset discarded, readings taken under larger temporary limits, values calculated from another plan, and monthly totals based on an assumed number of usage windows a week. Claude Ultra's high estimate uses 5.5 windows a week, because the dataset ties that number to usage screenshots. They have no dates, so the number may have changed. Weekly readings are multiplied by four. The estimates cover different models and dates, so they aren't one measured range.
- **Fable and Gemini 4 Argon:** usage is unknown, so they're never picked for work. The dataset says Fable uses 4 to 6.5 times as much of the limit as Opus, which is more than its price suggests. Argon has its own limit on Google AI Pro.
- **Astra and Sol:** the dataset says GPT-6 Astra used up the ChatGPT Pro ($200) limit about 1.9 times faster than its price suggests, compared with an older Sol. If that's still true, the ChatGPT Pro ($200) estimates for Sol are too low.
- **Plan order:** each company's cheaper plans are treated as giving less usage than its bigger ones, based on the limits or plan descriptions they publish. Grok's order comes from LimitDex.

## Update the data

1. **Models:** update `lib/models.ts` from [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models). Each run needs its overall score, [FrontierCode 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0) score, cost and time. If the index version changes, replace every model's numbers, because different versions use different scales. Then update `SNAPSHOT`.
2. **Plans:** check prices, limits, included models and usage estimates in `lib/plans.ts`. If there's no reliable estimate, leave out `usage`. For usage, update `test/real-api-pricing.json` first, with the adopted results, the other measurements in their notes, and the reason for leaving any out. For each measurement used, save its original amount, whether it covers a week or a month, and proof: a quote that states the period, or the numbers to recalculate it. Don't guess the period from the note. Check the original evidence. A test calculates every estimate from that file using the rules above and compares it with `lib/plans.ts`. It can't tell if the file itself is missing a measurement, so read the notes in full. Link to the dataset commit you used, and check the warnings, the notes in `app/page.tsx` and the dialog in `components/data-sources.tsx`. Also update `pricePerMTok` in `lib/models.ts`.
3. Run every check above. The snapshot test fails if any recommendation changes. Check each change, then update `test/expected-recommendations.ts`.

New plans and models appear in the dropdowns automatically. To change the starting setup, edit `DEFAULT_PLAN`, `DEFAULT_MODEL` and `DEFAULT_EFFORT` in `components/explorer.tsx`.

## What the numbers can't tell you

- MTok and work are rough guides. They assume each model uses up its plan's limit in line with its API price, which may not be true. Claude Max's estimate comes from one unconfirmed screenshot. Claude Ultra's combines one post on X with Claude Pro measurements. ChatGPT Pro ($200)'s is for GPT-6 Astra in September, and its measurements differ by up to 3.4x. ChatGPT Plus's averages two small readings from one person and is about 10% above the source's own dollar figure. Its other measurements differ by up to 6.8x. The dataset also has research it hasn't adopted, and those results can be very different.
- Task cost and speed cover the whole benchmark, not just coding. Only coding accuracy comes from FrontierCode, because coding-only token counts weren't available for every effort level.
- Coding accuracy is the average FrontierCode 2.0 score. It checks if a change is good enough to merge. It isn't the share of changes ready to merge, or of your own tasks a model will get right.
- The match is strict, so an option that's 0.01 points lower on either measure is left out.
- Some estimates are old. Claude Max and Google AI Ultra ($100) have only one estimate, so the uncertainty check can miss problems there.
- ChatGPT Pro $100 and the Grok plans listed here have no adopted measured estimate, so they're never picked. The Grok plan details come from LimitDex because x.ai blocked the automated check.
- Carbon and Argon's cost per task uses the $20 output price that starts on December 1, 2026, based on the costs and token counts on their Artificial Analysis pages. Until then, Carbon could do more work than shown, which could change some results.
