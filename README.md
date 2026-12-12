# AI take my money

A small visualization site that answers one question: is there a better AI plan and model for coding, for what you pay now or less?

Choose your plan, model and effort level. The page:

1. Looks at plans that cost the same as yours or less.
2. Keeps models at the same level as yours. Levels use the API input price per 1M tokens: high-end ($3 or more), mid-range ($1.50 to $2.99) and small (less than $1.50). They're our choice, set in `LEVELS` in `lib/models.ts`. Options must also be at least as fast as yours, with an overall score and coding accuracy at least as high.
3. Picks the one that can do the most estimated work a month. If nothing does at least 10% more, it tells you to keep your setup. The 10% minimum (`MIN_USAGE_GAIN_PERCENT` in `lib/value.ts`) is our choice.

It then shows every model at your level that's within your budget. If one falls short of yours, its card says why. Models are compared by work, MTok/mo, speed and coding accuracy. MTok/mo is millions of tokens a month, including cached ones. It's shown, but doesn't affect the pick, because models use different amounts of tokens per task. Accuracy is rounded on the pages, but picks use the exact values, which are under "See every number".

- **Hold:** the page says "Hold" instead of "Keep" when no option passes every check, but a card on another plan offers a realistic trade-off. That card must do at least 10% more work. It must also have a higher score or accuracy, or take over 5% less time (`SAME_SPEED_PERCENT` in `lib/format.ts`). Its score and accuracy must be at least 80% of yours (`MIN_TRADE_OFF_QUALITY_PERCENT` in `lib/value.ts`). That limit is our choice. If several cards match, the note describes the one that does the most work. This doesn't change the pick. Setups with unknown usage never say "Hold".
- **Uncertain:** the page says "Consider switching" instead of "Switch". The pick is on another plan, and its low usage estimate doesn't beat your plan's high estimate.
- **Not compared:** a plan in your price range has no reliable usage estimate. It could be better or worse. If its smaller plans already give enough usage for it to beat everything the page can compare, the page says it would do more work. It's listed only if it could become the pick. One of its models must meet your score, accuracy and speed minimums (or the coding cutoff on `/top`) and be able to beat the known options. On `/`, it must also be able to give you at least 10% more usage if yours is known or has a known minimum. Its usage must stay below any bigger plan from the same company with a known main estimate, even one over budget. It isn't listed if a bigger plan within budget has the same model. On `/`, smaller plans from your own company aren't listed. No plans are listed if your model's usage is unknown and the page suggests another model on your plan.
- **Close call:** the page says to keep or hold a plan with a known limit, but another plan's high estimate would give you at least 10% more usage than the low estimate for the suggested model. This includes results that only change the model. The other option must still match or beat your current score, accuracy and speed. Smaller plans from your own company don't count. If there are several, it shows the one with the most usage on the main estimates.
- **Usage unknown:** your own plan or model has no reliable usage estimate, so the page can't tell if another plan would give you more. If no model it can compare from another company is as good and as fast within your budget, and it has nothing better to suggest on your plan, it says to keep your setup. It still compares speed and coding accuracy. If only your model's usage is unknown, and another model on your plan is at least as good and as fast, it suggests trying that one before another company's plan. If several match, it picks the one that can do the most work. If the plan's limit is unknown, it can still compare models on that plan by API cost per task. It suggests the cheapest one that meets your minimums and gives at least 10% more usage. Otherwise, it may show an option on another plan, but not a cheaper one from the same company. A plan gives more than its smaller plans, so the page doesn't show an option that can't give at least 10% more usage on the main estimates. It names the smaller plan that sets this minimum and says that other estimates could change the result.

## Share a setup

Your choices are saved in the URL, so you can copy it to share them:

```
/?plan=claude-ultra&model=claude-opus-5-5&effort=medium
```

`plan` and `model` use the IDs in `lib/plans.ts` and `lib/models.ts`, so changing an ID changes what old links show. Missing or unknown values use the default setup. If the model isn't on the plan, the page uses the plan's first model. If the model doesn't have that effort level, it uses the closest one. The code is in `lib/setup-url.ts`.

Changes replace the current URL, so Back doesn't step through them. The menu links keep the setup, while the site name resets it.

The build creates a page and social image for every valid setup in `app/setup/[plan]/[model]/[effort]`. When a homepage link has a valid `plan`, `model` and `effort`, the rules in `next.config.ts` load that setup's page without changing the URL. The HTML already contains the right answer, title, description and image, so link previews don't need JavaScript. The rules come from `SETUP_REWRITES` in `lib/setup-pages.ts`, so new plans and models are included automatically.

Each image shows the answer and up to three options, chosen in `lib/setup-preview.ts`. If the current setup's usage is unknown, it shows the overall score instead of work. Next.js may update an image on request after 30 days, so `outputFileTracingIncludes` adds the font and character files to the deployment.

Other links use the homepage and its default preview. If a link has only some setup values, or they don't match, a small inline script in `app/page.tsx` hides the default answer until the right one loads.

## Top picks

`/top` summarizes the best options without asking about your plan:

- **Best for your budget:** for each model level and plan price, the option with the most estimated usage among models that are strong at coding. Strong means at least 80% of the top coding accuracy (`STRONG_CODING_PERCENT` in `lib/top.ts`). That cutoff is our choice. With this data, any whole-number cutoff from 77% to 84% gives the same budget picks (`STABLE_CUTOFFS`, checked by a test). `/` uses your own score, accuracy and speed as minimums, while `/top` uses one coding cutoff for everyone. Overall score and speed don't affect its budget picks. The 10% minimum and the rule for plans with unknown limits also apply only to `/`, so the two pages can give different answers.
- **Close call:** an option on another plan could match or beat the pick if its high estimate and the pick's low estimate are right. Smaller plans from the pick's company don't count. If there are several, the page names the one with the most usage on the main estimates.
- **Best at one thing:** the most accurate model at coding, and the fastest one that's strong at coding. These don't depend on usage, so models on plans with unknown limits can win.

If a top pick changes, update the expected results in `test/top.test.ts` and `e2e/page.spec.ts`.

The main page ends with "How we choose and where the data comes from", and `/top` ends with "Where does the data come from?". Both open when you select them. Plan usage, some token prices and the token mixes come from an open dataset. Scores, coding accuracy, speed and task costs come from Artificial Analysis, which isn't open data.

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

`pnpm test:e2e` tests the production build in Google Chrome, so run `pnpm build` first. It checks a few example setups on mobile and desktop, and takes a few seconds. The unit tests cover every plan, model and effort combination.

The unit tests need a Node.js version that runs TypeScript files directly (22.18 or later).

## How usage is estimated

Providers don't publish limits that can be compared. Every usage estimate comes from [Real API Pricing](https://github.com/Fei-Craft/real-api-pricing), an open dataset that estimates how many tokens a plan gives with a given model:

```
API value = measured MTok/mo x that model's average API price per MTok
MTok/mo   = API value / this model's average API price per MTok
work      = API value / this model's API cost per task
```

Work is shown relative to your setup (or to the best option, if your usage is unknown). On `/top`, it's relative to the lowest-budget pick at the same level.

- **Main estimate:** the newest result that `points.json` marks as a sample and rates medium or high confidence. Derived results don't count, so ChatGPT Pro ($100) stays unknown. The Grok plans stay unknown because no result matches them.
- **Per-model estimates:** if a plan has a trusted sample for the exact model, that model's main, low and high estimates come only from its own results. Other models on the plan use the plan estimate above. Companies don't count every model against a limit in line with its API price: on Claude Pro, Sonnet 5.5 gets about 0.63 times Opus 5.5's value at API prices. One plan estimate would understate Opus or overstate Sonnet. `usageOf` in `lib/value.ts` picks the estimate. Checks that compare whole plans (smaller plans' minimums and limits for plans with unknown usage) use the plan estimate.
- **Source:** `pnpm update-usage` copies the rows we need from [points.json](https://real-api-pricing.vercel.app/data/points.json) to `lib/real-api-pricing.ts`, and `lib/usage.ts` calculates the estimates. No usage numbers are entered by hand, except for OpenCode Go and Go Plus. OpenCode publishes a dollar limit for each model on its [Go console page](https://opencode.ai/console/go), and the dataset has no Go Plus rows, so `GO_DOLLAR_LIMITS` in `lib/plans.ts` copies those limits and `usageFromDollarLimit` in `lib/usage.ts` turns each into MTok with the model's `pricePerMTok`. The dataset is from an MIT-licensed project by Fei-Craft, and its sources include Awesome Coding Plan (CC BY 4.0). It counts a month as four weeks.
- **Average price per MTok:** uses the dataset's token mix: 97% cached, 2.5% new input and 0.5% output. For Claude, the 2.5% is priced as cache writes. For Gemini, it's 94%, 5.5% and 0.5%, or 85%, 14.5% and 0.5% for Gemini 3.6 Flash. Haiku's average counts 10% of tokens at its price for longer prompts. Prices that aren't in the file come from [OpenAI](https://developers.openai.com/api/docs/pricing) and [Google](https://ai.google.dev/gemini-api/docs/pricing).
- **Low and high estimates:** used only to mark a result as uncertain or a close call. They're the lowest and highest dollar values among the main estimate and sample results that started in September 2026 or later. For a plan estimate, they can cover different models and dates, so they aren't one measured range. For a per-model estimate, they only use that model's results.
- **Fable and Gemini 4 Argon:** usage is unknown, so they're never picked for work or used in the estimates. In `points.json`, both give far fewer tokens than their API prices suggest, and Fable 5.2 has no sample on a plan we list.
- **Plan order:** each company's cheaper plans are treated as giving less usage than its bigger ones, based on the limits or plan descriptions they publish. Grok's order comes from LimitDex.

## Update the data

1. **Models:** update `lib/models.ts` from [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models). Each run needs its overall score, [FrontierCode 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0) score, cost and time. If the index version changes, replace every model's numbers, because different versions use different scales. Then update `SNAPSHOT`.
2. **Plans:** check prices, limits and included models in `lib/plans.ts`, including the OpenCode Go limits in `GO_DOLLAR_LIMITS` against the [Go console page](https://opencode.ai/console/go). To update usage, run `pnpm update-usage`. If it adds a model without an average API price in `lib/usage.ts`, the build stops and tells you which one to add. Prices don't update automatically, so check every price and token mix in `AVERAGE_API_PRICES` each time, even if no model was added. Also check `pricePerMTok` in `lib/models.ts`, the Fable and Argon comparison under "More data details", and the notes and sources in `components/data-sources.tsx`, including the list of plans and models with only one estimate. A test fails when that list changes.
3. Run every check above. The snapshot test fails if any recommendation changes. Check each change, then update `test/expected-recommendations.ts`.

New plans and models appear in the dropdowns automatically. To change the starting setup, edit `DEFAULT_PLAN`, `DEFAULT_MODEL` and `DEFAULT_EFFORT` in `components/explorer.tsx`.

## What the numbers can't tell you

- MTok and work are rough guides. They assume each model uses up its plan's limit in line with its API price, which may not be true.
- Task cost and speed cover the whole benchmark, not just coding. Only coding accuracy comes from FrontierCode, because coding-only token counts weren't available for every effort level.
- Coding accuracy is the average FrontierCode 2.0 score. It checks if a change is good enough to merge. It isn't the share of changes ready to merge, or of your own tasks a model will get right.
- The match is strict, so an option that's 0.01 points lower on either measure is left out.
- Some estimates are old. ChatGPT Pro ($200)'s is for GPT-6 Astra in September, before GPT-6.2. Claude Max, Claude Ultra, ChatGPT Pro ($200), both Google AI Ultra plans, both OpenCode Go plans, and Opus 5.5 and Sonnet 5.5 on Claude Pro and Neon on Google AI Pro have only one estimate we can use, so the uncertainty check can miss problems there.
- OpenCode Go and Go Plus have one monthly allowance shared by every model. Its size depends on the model: OpenCode publishes a dollar limit for each model, and each one assumes you use only that model. Every setup here is one model, so we use that model's limit. Limits for different models can't be added together.
- ChatGPT Pro $100 and the Grok plans listed here have no sample result we can use, so they're never picked. The Grok plan details come from LimitDex because x.ai blocked the automated check.
- Carbon and Argon's cost per task uses the $20 output price that starts on December 1, 2026, based on the costs and token counts on their Artificial Analysis pages. Until then, Carbon could do more work than shown, which could change some results.

## More data details

- **Models:** we include current Anthropic, Google, OpenAI and xAI models that score at least 35 at their highest measured effort, plus four open models on OpenCode Go and Go Plus: Kimi K3.1 Pro, Qwen4 Max, DeepSeek V4.1 Flash and GLM-5.3. DeepSeek and GLM score below 35, but Go is built around cheaper open models, so we include them and compare them on the same terms. Go also offers Claude Haiku 5.5 and Grok 4.7, which are already listed, so both plans include them. Go offers Gemini 4 Argon too, but we leave it off Go: its usage is unknown and no plan at $10 or less has a model we can compare with it. Claude runs marked "Default Fallback" in the source include its fallback setup.
- **Haiku:** Claude Haiku 5.5 is listed at its price for prompts up to 100,000 tokens. Longer prompts cost $0.50 / $2.50 per 1M input / output tokens.
- **Carbon and Argon:** listed at $4 / $20 per 1M input / output tokens, which starts on December 1, 2026. Until then, Google charges $2 / $10.
- **Fable and Argon:** on Claude Ultra, Fable 5.1 (the version before 5.2) gives 1,728 MTok a month and Opus 5.5 gives 31,538, but Fable 5.2's average price is only about 1.5 times as high. On Google AI Pro, Argon gives 111 MTok and Neon gives 923, but Argon's list prices in `points.json` are lower.
- **Speed:** a gain of up to 5% is "about the same speed".
- **Prices:** Google's plan prices are rounded.

## Metadata

`createMetadata` in `lib/metadata.ts` sets each page's title, description, canonical link and social tags. Shared setups use the homepage as their canonical link, but their social cards (`og:url`) keep the setup. If the site's address changes, update `SITE_URL` in the same file. If the background color changes, update `THEME_COLOR` there and `--background` in `app/globals.css`.

The homepage and `/top` each have an `opengraph-image.tsx`, and setup pages have `preview.png/route.tsx`. They create social images that look like the site. They use [Takumi](https://takumi.kane.tw/docs/) and share cards, colors and a font from `lib/social-image.tsx`. If the site's colors change, update `COLORS` there too. The homepage image compares one option from each company with known usage, based on the default setup. The `/top` image shows the current high-end picks.

All of them are created during the build. Keep `await renderSocialImage` outside the exported function in both `opengraph-image.tsx` files, and keep `"use cache"` in the setup image route. Otherwise, they'll be created on request. `next.config.ts` keeps Takumi's native code (`@takumi-rs/core`) out of the bundle. The Inter font comes from `@fontsource-variable/inter`.

## Text styles

Use one of these styles from `app/globals.css` for all text. Each one sets the size, line height and weight together. `display` and `title` also set the letter spacing.

| Style | Size / line height / weight | Use it for |
| --- | --- | --- |
| `text-display` | 28 to 36px / 1.1 / 600 | The page's main heading |
| `text-title` | 24px / 1.3 / 600 | Section headings |
| `text-heading` | 20px / 1.3 / 600 | Group headings and details titles |
| `text-subheading` | 16px / 1.5 / 600 | The recommended action, card titles and headings inside details |
| `text-body` | 16px / 1.5 / 400 | Explanations, section intros and regular text (the default) |
| `text-caption` | 14px / 1.5 / 400 | Controls, menu links, card and table details, short notes and the footnote |

Under a page or section heading, keep the intro text at 16px. Use weight and color, not more sizes, to show what matters most. Only use weights 400 and 600. The components in `components/ui` use `text-sm`, which has the same size and line height as `text-caption`. Don't use `text-caption` there, because `cn` could mistake it for a color.

## Logos

The Claude, Gemini, OpenAI, Grok, Kimi, Qwen, DeepSeek, Z AI and OpenCode logos come from [Lobe Icons](https://github.com/lobehub/lobe-icons) 1.106.0 (MIT license). They belong to their companies and are only used to show who makes each plan and model. This site isn't affiliated with any of them. The GitHub logo in the header links to this repository. Its link is in `components/github-link.tsx`.
