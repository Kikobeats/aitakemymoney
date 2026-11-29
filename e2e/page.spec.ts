import { expect, test, type Page } from "@playwright/test";

import { CATALOG } from "../lib/catalog";
import {
  describeAccuracy,
  describeSwitch,
  formatMTok,
  formatMinutes,
  formatRatio,
  planLabel,
  runLabel,
} from "../lib/format";
import { MODELS } from "../lib/models";
import { PLANS } from "../lib/plans";
import { budgetPicks } from "../lib/top";
import { EXPECTED_CLOSE_CALLS } from "../test/expected-close-calls";
import {
  allSetups,
  comparedSetups,
  modelsInPlan,
  monthlyTasks,
  planMTok,
  plansNotCompared,
  recommend,
  type Setup,
} from "../lib/value";

const MIN_BAR_WIDTH = 2;

const setupKey = ({ plan, model, run }: Setup) => `${plan.id} ${model.id} ${run.effort}`;

const select = (page: Page, label: string) => page.getByRole("combobox", { name: label });

const selectedValue = (page: Page, label: string) =>
  select(page, label).locator('[data-slot="select-value"]');

const choose = async (page: Page, label: string, option: string) => {
  if ((await selectedValue(page, label).textContent()) === option) return;
  await select(page, label).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(selectedValue(page, label)).toHaveText(option);
  await expect(page.getByRole("listbox")).toHaveCount(0);
};

const forEachSetup = async (page: Page, check: (setup: Setup, name: string) => Promise<void>) => {
  for (const plan of PLANS) {
    await choose(page, "I pay for", planLabel(plan));
    for (const model of modelsInPlan(MODELS, plan)) {
      await choose(page, "and use", model.name);
      for (const run of model.runs) {
        const toggle = page.getByRole("button", { name: run.effort, exact: true });
        if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
        const setup = { plan, model, run };
        await expect(
          page.getByText(new RegExp(`(match|matches) or beats? ${runLabel(setup)} on`)),
        ).toBeVisible();
        await check(setup, `${planLabel(plan)}, ${runLabel(setup)}`);
      }
    }
  }
};

const expectedAnswer = (setup: Setup) => {
  const result = recommend(CATALOG, setup);
  if (result.kind === "unknown") {
    return setup.plan.usage
      ? `Usage unknown for ${setup.model.name}.`
      : `Usage limit unknown for ${planLabel(setup.plan)}.`;
  }
  if (result.kind === "same-plan") return `Use ${runLabel(result.pick)} on your plan.`;
  const keepsPlan = result.pick.plan === setup.plan;
  return `${keepsPlan ? "Keep" : "Switch to"} ${planLabel(result.pick.plan)}.`;
};

test("every setup shows the right answer, reason and comparison without errors", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");

  await forEachSetup(page, async (setup, name) => {
    const result = recommend(CATALOG, setup);
    await expect(page.getByRole("heading", { level: 1 }), name).toHaveText(expectedAnswer(setup));

    if (result.kind === "switch" || result.kind === "same-plan") {
      const visible = [
        ...(result.kind === "switch" ? [`Use ${runLabel(result.pick)}.`] : []),
        describeSwitch(setup, result),
        describeAccuracy(setup.run, result.pick.run),
      ];
      for (const text of visible) {
        await expect(page.getByText(text, { exact: true }), name).toBeVisible();
      }
    }

    const isUncertain = result.kind === "switch" && result.isUncertain;
    await expect(page.getByText("This one is uncertain."), name).toHaveCount(isUncertain ? 1 : 0);
    const rivalLabel = EXPECTED_CLOSE_CALLS[setupKey(setup)];
    await expect(page.getByText("Close call:"), name).toHaveCount(rivalLabel ? 1 : 0);
    if (rivalLabel) {
      const rival = allSetups(CATALOG).find((entry) => setupKey(entry) === rivalLabel)!;
      await expect(page.getByText("Close call:").locator(".."), name).toContainText(
        `${planLabel(rival.plan)} with ${runLabel(rival)} could do at least 10% more work`,
      );
    }
    const comparesOnlyOwnPlan = result.kind === "same-plan";
    await expect(page.getByText("(Best on your plan)"), name).toHaveCount(
      comparesOnlyOwnPlan ? 1 : 0,
    );
    const ruledOutBy = result.kind === "unknown" ? result.minimum?.plan : undefined;
    const isRuledOut = ruledOutBy !== undefined;
    await expect(page.getByText("On the main estimates, no option"), name).toHaveCount(
      isRuledOut ? 1 : 0,
    );
    await expect(page.getByText("we can compare models on your plan"), name).toHaveCount(
      comparesOnlyOwnPlan ? 1 : 0,
    );
    const rows = comparedSetups(CATALOG, setup, result.pick);
    const hasWorkBars = rows.some((row) => monthlyTasks(row) !== undefined);
    await expect(page.getByText("Work is how much each option can do"), name).toHaveCount(
      hasWorkBars ? 1 : 0,
    );
    const isCurrentKnown = monthlyTasks(setup) !== undefined;
    const hasOwnAlternatives = rows.filter(({ plan }) => plan === setup.plan).length > 1;
    await expect(page.getByText("compared with your setup (1x)"), name).toHaveCount(
      isCurrentKnown || (!setup.plan.usage && hasOwnAlternatives) ? 1 : 0,
    );
    const groupsWithBars = [true, false].filter((isOwn) =>
      rows.some(
        (row) => (row.plan === setup.plan) === isOwn && monthlyTasks(row) !== undefined,
      ),
    );
    await expect(page.getByText("out of those with a work bar (1x)"), name).toHaveCount(
      isCurrentKnown ? 0 : groupsWithBars.length,
    );
    const consideredPlans = [setup.plan, result.pick?.plan].filter((plan) =>
      rows.some((row) => row.plan === plan && monthlyTasks(row) !== undefined),
    );
    const { plans: notCompared } = plansNotCompared(CATALOG, setup);
    await expect(page.getByText("Not compared:"), name).toHaveCount(notCompared.length ? 1 : 0);
    const warnings = new Set(
      [...consideredPlans, ...(ruledOutBy ? [ruledOutBy] : [])].flatMap(
        (plan) => plan?.usage?.warning ?? [],
      ),
    );
    await expect(page.getByText("Rough estimate:"), name).toHaveCount(warnings.size);
    await expect(page.getByText("(Best pick)"), name).toHaveCount(
      result.kind === "switch" ? 1 : 0,
    );
    await expect(page.getByText("(You now, keep this)"), name).toHaveCount(
      result.kind === "stay" ? 1 : 0,
    );
    await expect(page.locator('[data-slot="compared-model"]'), name).toHaveCount(rows.length);
    await expect(page.locator('[data-slot="usage-bar"]'), name).toHaveCount(
      rows.filter((row) => monthlyTasks(row) !== undefined).length,
    );
    const shown = await page.locator('[data-slot="compared-model"]').allTextContents();
    const mostTasks = Math.max(...rows.map((row) => monthlyTasks(row) ?? 0));
    const baseline = monthlyTasks(setup) ?? mostTasks;
    rows.forEach((row, index) => {
      const mtok = planMTok(row.plan, row.model);
      const tasks = monthlyTasks(row);
      expect(shown[index], name).toContain(formatMinutes(row.run.minutesPerTask));
      if (mtok !== undefined) expect(shown[index], name).toContain(formatMTok(mtok));
      else expect(shown[index], name).not.toContain("MTok");
      if (tasks !== undefined) {
        expect(shown[index], name).toContain(`Work${formatRatio(tasks / baseline)}`);
      }
    });
  });
  expect(errors).toEqual([]);
});

for (const width of [375, 768, 1280]) {
  test(`every setup has accurate bars and no overflow at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    await forEachSetup(page, async (setup, name) => {
      const rows = comparedSetups(CATALOG, setup, recommend(CATALOG, setup).pick);
      const measured = await page.locator('[data-slot="compared-model"]').evaluateAll((items) =>
        items.map((item) => {
          const measure = (slot: string) => {
            const bar = item.querySelector(`[data-slot="${slot}"]`);
            if (!bar) return undefined;
            const [, track] = getComputedStyle(bar.parentElement!).gridTemplateColumns.split(" ");
            return { width: bar.getBoundingClientRect().width, track: parseFloat(track) };
          };
          return { usage: measure("usage-bar"), accuracy: measure("accuracy-bar")! };
        }),
      );

      const mostTasks = Math.max(...rows.map((row) => monthlyTasks(row) ?? 0));
      rows.forEach((row, index) => {
        const { usage, accuracy } = measured[index];
        const expectBar = (bar: { width: number; track: number }, fraction: number) =>
          expect
            .soft(Math.abs(bar.width - Math.max(bar.track * fraction, MIN_BAR_WIDTH)), name)
            .toBeLessThanOrEqual(1);
        expectBar(accuracy, row.run.codingAccuracy / 100);
        if (usage) expectBar(usage, monthlyTasks(row)! / mostTasks);
      });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect.soft(overflow, name).toBeLessThanOrEqual(0);
    });
  });
}

test("starts with Claude Ultra and Opus 5.5 at medium", async ({ page }) => {
  await page.goto("/");
  await expect(selectedValue(page, "I pay for")).toHaveText("Claude Ultra ($200)");
  await expect(selectedValue(page, "and use")).toHaveText("Claude Opus 5.5");
  await expect(page.getByRole("button", { name: "medium", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the default result doesn't say plans that can't win could be better", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Switch to ChatGPT Pro ($200).",
  );
  await expect(page.getByText("Not compared:")).toHaveCount(0);
  await expect(
    page.getByText(
      "rates its Claude Ultra estimate medium confidence. It's based on Claude Opus 5.5, September 22, 2026 to September 27, 2026.",
    ),
  ).toBeVisible();
  await expect(page.getByText("rates its ChatGPT Pro ($200) estimate")).toBeVisible();
  await expect(page.getByText("post on X")).toHaveCount(0);
  await expect(
    page.getByText("It's 43% faster and does about 2.6x the work.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("You get fewer tokens")).toBeVisible();
  const rows = page.locator('[data-slot="compared-model"]');
  await expect(rows.filter({ hasText: "(Best pick)" })).toContainText(
    "~28,400 MTok/mo, 3.9 min per task",
  );
  await expect(rows.filter({ hasText: "(You now)" })).toContainText(
    "~31,500 MTok/mo, 6.9 min per task",
  );
  await expect(page.getByText("Tasks/mo")).toHaveCount(0);
});

test("ChatGPT Pro ($100) users aren't told to move down to ChatGPT Plus", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "ChatGPT Pro ($100)");
  await choose(page, "and use", "GPT-6.1 Terra");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Usage limit unknown for ChatGPT Pro ($100).",
  );
  await expect(page.getByText(/look at/)).toHaveCount(0);
  await expect(page.getByText("(Option to consider)")).toHaveCount(0);
  await expect(
    page.locator('[data-slot="compared-model"]', { hasText: "ChatGPT Plus ($20)" }),
  ).toHaveCount(0);
});

test("ChatGPT Pro ($100) users see a better model on their own plan", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "ChatGPT Pro ($100)");
  await choose(page, "and use", "GPT-6.1 Terra");
  await page.getByRole("button", { name: "max", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Use GPT-6.2 Sol at xhigh on your plan.",
  );
  await expect(page.getByText("does about 1.5x the work")).toBeVisible();
  await expect(page.getByRole("heading", { name: "On your plan", exact: true })).toBeVisible();
  const ownRows = page.locator('[data-slot="compared-model"]', { hasText: "ChatGPT Pro ($100)" });
  await expect(ownRows.nth(0)).toContainText("GPT-6.2 Sol at xhigh (Best on your plan)");
  await expect(ownRows.nth(0)).toContainText("Work: about 1.5x your setup");
  await expect(ownRows.filter({ hasText: "(You now)" })).toContainText("Work: 1x (your setup)");
  await expect(page.getByText("we can compare models on your plan")).toBeVisible();
});

test("Claude Max with Haiku at low doesn't list slower or smaller plans", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "Claude Max ($100)");
  await choose(page, "and use", "Claude Haiku 5.5");
  await page.getByRole("button", { name: "low", exact: true }).click();
  await expect(page.getByText("Not compared:")).toHaveCount(0);
});

test("a plan with an unknown limit shows its other models that match yours", async ({
  page,
}) => {
  await page.goto("/");
  await choose(page, "I pay for", "ChatGPT Pro ($100)");
  await choose(page, "and use", "GPT-6.2 Sol");
  await page.getByRole("button", { name: "high", exact: true }).click();
  await expect(page.getByText("No other model we can compare matches or beats")).toHaveCount(0);
  await expect(
    page.locator('[data-slot="compared-model"]', { hasText: "GPT-6.2 Astra at medium" }),
  ).toContainText("Work: about 0.35x your setup");
});

test("Fable users only see options that are at least as fast", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "Claude Max ($100)");
  await choose(page, "and use", "Claude Fable 5.2");
  await page.getByRole("button", { name: "medium", exact: true }).click();
  await expect(
    page.getByText(
      "If you're open to switching, look at GPT-6.2 Astra at medium with ChatGPT Plus ($20).",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.locator('[data-slot="compared-model"]', { hasText: "Claude Opus 5.5 at xhigh" }),
  ).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Your setup", exact: true })).toBeVisible();
  await expect(
    page.getByText("ChatGPT Pro ($100) would do more work than anything we can compare"),
  ).toBeVisible();
  await expect(page.getByText("could be better or worse")).toHaveCount(0);
  await expect(page.getByText("rates its Claude Max estimate")).toHaveCount(0);
});

test("Argon's usage is unknown, and options on its plan come first", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "Google AI Ultra ($200)");
  await choose(page, "and use", "Gemini 4 Argon");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Usage unknown for Gemini 4 Argon.",
  );
  await expect(page.getByRole("heading", { name: "On your plan", exact: true })).toBeVisible();
  const rows = page.locator('[data-slot="compared-model"]');
  await expect(rows.nth(0)).toContainText("Gemini 4 Argon at medium (You now)");
  await expect(rows.nth(0)).not.toContainText("MTok");
  await expect(rows.nth(1)).toContainText("Google AI Ultra ($200)");
  await expect(rows.nth(1)).toContainText("MTok/mo");
});

test("a close result shows the plan that could be better", async ({ page }) => {
  await page.goto("/");
  await choose(page, "I pay for", "Claude Pro ($20)");
  await choose(page, "and use", "Claude Sonnet 5.5");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Keep Claude Pro ($20).");
  await expect(page.getByText("Close call:").locator("..")).toContainText(
    "ChatGPT Plus ($20) with GPT-6.1 Terra at medium could do at least 10% more work than this.",
  );
});

test("the plan controls which models are available, and earlier choices come back", async ({
  page,
}) => {
  await page.goto("/");
  await choose(page, "and use", "Claude Fable 5.2");
  await choose(page, "I pay for", "Claude Pro ($20)");
  await expect(selectedValue(page, "and use")).toHaveText("Claude Opus 5.5");
  await select(page, "and use").click();
  await expect(page.getByRole("option", { name: "Claude Haiku 5.5" })).toBeVisible();
  await expect(page.getByRole("option", { name: "Claude Fable 5.2" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);

  await choose(page, "I pay for", "Grok Ultra ($200)");
  await expect(selectedValue(page, "and use")).toHaveText("Grok 4.7");
  await choose(page, "I pay for", "Claude Ultra ($200)");
  await expect(selectedValue(page, "and use")).toHaveText("Claude Fable 5.2");
});

test("the plan can be changed with only the keyboard", async ({ page }) => {
  await page.goto("/");
  await select(page, "I pay for").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(selectedValue(page, "I pay for")).toHaveText("Grok Ultra ($200)");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Usage limit unknown for Grok Ultra ($200).",
  );
  await expect(page.getByText("It's 85% faster. Coding accuracy goes from")).toBeVisible();
  await expect(page.getByText("if another plan would do more work")).toBeVisible();
});

test("Fable is shown as having unknown usage", async ({ page }) => {
  await page.goto("/");
  await choose(page, "and use", "Claude Fable 5.2");
  await page.getByRole("button", { name: "max", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Usage unknown for Claude Fable 5.2.",
  );
  await expect(page.getByText("Work: no reliable estimate")).toBeVisible();
  await expect(page.locator('[data-slot="usage-bar"]')).toHaveCount(0);
  await expect(page.getByText("No other model we can compare matches or beats")).toBeVisible();
  await expect(page.getByText("The other options")).toHaveCount(0);
});

for (const width of [375, 1280]) {
  test(`top picks show the right plans, warnings and bars at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: "Top picks" }).click();
    await expect(page).toHaveURL("/top");
    await expect(page).toHaveTitle("Top AI plans and models for coding");
    await expect(page.getByRole("link", { name: "Top picks" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    const picks = page.locator('[data-slot="budget-pick"]');
    await expect(picks).toHaveCount(3);
    const expected = [
      ["Up to $20 a month", "ChatGPT Plus ($20)", "Use GPT-6.2 Sol at medium."],
      ["Up to $100 a month", "Claude Max ($100)", "Use Claude Opus 5.5 at xhigh."],
      ["Up to $200 a month", "ChatGPT Pro ($200)", "Use GPT-6.2 Sol at medium."],
    ];
    for (const [index, texts] of expected.entries()) {
      for (const text of texts) await expect(picks.nth(index)).toContainText(text);
    }
    await expect(picks.getByText("Close call:")).toHaveCount(0);
    await expect(picks.nth(0)).not.toContainText("Rough estimate:");
    await expect(picks.nth(0)).toContainText("~1,520 MTok/mo, 3.9 min per task");
    await expect(picks.nth(0)).toContainText("Work1x");
    await expect(picks.nth(1)).toContainText("rates its Claude Max estimate medium confidence");
    await expect(picks.nth(2)).toContainText("rates its ChatGPT Pro ($200) estimate medium");
    await expect(picks.nth(2)).not.toContainText("ChatGPT Pro ($100)");
    await expect(picks.nth(1)).toContainText(
      "Usage limit unknown: ChatGPT Pro ($100). It could be better or worse.",
    );
    await expect(picks.getByText("Grok")).toHaveCount(0);
    await expect(page.getByText("Grok 4.7 doesn't reach")).toBeVisible();

    const awards = page.locator('[data-slot="award"]');
    await expect(awards.nth(0)).toContainText("Claude Fable 5.2 at high");
    await expect(awards.nth(0)).toContainText("49.13% coding accuracy");
    await expect(awards.nth(1)).toContainText("GPT-6.2 Sol at medium");

    const usageWidths = await picks
      .locator('[data-slot="usage-bar"]')
      .evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width));
    const tasks = budgetPicks(CATALOG).map(({ pick }) => monthlyTasks(pick)!);
    usageWidths.forEach((barWidth, index) => {
      const proportional = (usageWidths[2] * tasks[index]) / tasks[2];
      expect(Math.abs(barWidth - Math.max(proportional, MIN_BAR_WIDTH))).toBeLessThanOrEqual(1);
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await page.getByRole("link", { name: "Check my plan" }).click();
    await expect(page).toHaveURL("/");
  });
}

for (const path of ["/", "/top"]) {
  test(`the data sources open and close with mouse and keyboard on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(path);
    const sources = page.locator("details").last();
    const summary = sources.locator("summary");
    const description = sources.getByText("This page uses saved copies of the data");
    await expect(summary).toHaveText("Where does the data come from?");
    await expect(description).toBeHidden();

    await summary.click();
    await expect(description).toBeVisible();
    await expect(sources.getByRole("link", { name: "Real API Pricing" })).toHaveAttribute(
      "href",
      "https://github.com/Fei-Craft/real-api-pricing",
    );
    await expect(sources.getByRole("link", { name: "points.json" })).toHaveAttribute(
      "href",
      "https://real-api-pricing.vercel.app/data/points.json",
    );
    await expect(sources.getByRole("link", { name: "Artificial Analysis" })).toBeVisible();
    await expect(sources.getByText("Artificial Analysis data isn't open.")).toBeVisible();
    for (const { label, url } of PLANS.flatMap((plan) => plan.sources)) {
      await expect(sources.getByRole("link", { name: label, exact: true })).toHaveAttribute(
        "href",
        url,
      );
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const lastLink = sources.getByRole("link").last();
    await lastLink.scrollIntoViewIfNeeded();
    await expect(lastLink).toBeInViewport();

    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(description).toBeHidden();
    await page.keyboard.press("Space");
    await expect(description).toBeVisible();
    await expect(summary).toBeFocused();
  });
}

test("the full table can be focused and scrolled by keyboard on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByText("See every number").click();
  const region = page.getByRole("region", { name: "Every model run" });
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => region.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
});
