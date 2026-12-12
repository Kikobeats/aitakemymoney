import assert from "node:assert/strict";
import { test } from "node:test";

import { CATALOG } from "../lib/catalog.ts";
import {
  describeAccuracy,
  describeSwitch,
  describeUnknownPlans,
  formatAccuracy,
  formatExactAccuracy,
  formatMTok,
  formatRatio,
  formatScore,
  formatTaskCost,
  planLabel,
  runLabel,
} from "../lib/format.ts";
import {
  EFFORTS,
  MODELS,
  modelLevel,
  type Lab,
  type Model,
  type Run,
} from "../lib/models.ts";
import { MODELS_WITH_UNKNOWN_USAGE, PLANS, type Plan } from "../lib/plans.ts";
import { USAGE_ROWS, type UsageRow } from "../lib/real-api-pricing.ts";
import { modelUsageFromRows, monthlyApiValue, usageFromRows } from "../lib/usage.ts";
import {
  allSetups,
  closestRun,
  comparedSetups,
  hasUsageEstimate,
  isSameSetup,
  modelsInPlan,
  monthlyTasks,
  planMTok,
  plansNotCompared,
  recommend,
  usageGroups,
  usageOf,
  type Setup,
} from "../lib/value.ts";
import { EXPECTED_CLOSE_CALLS } from "./expected-close-calls.ts";
import { EXPECTED_RECOMMENDATIONS } from "./expected-recommendations.ts";

const SOURCE = { label: "Test", url: "https://example.com" };

const createPlan = (
  id: string,
  lab: Lab,
  price: number,
  values?: { main: number; low?: number; high?: number },
): Plan => {
  const estimate = (monthlyMTok: number) => ({ monthlyMTok, pricePerMTok: 1, source: SOURCE });
  return {
    id,
    lab,
    name: id,
    price,
    allowance: "",
    shortWindow: "",
    weeklyLimit: "",
    sources: [SOURCE],
    usage: values && {
      main: estimate(values.main),
      low: estimate(values.low ?? values.main),
      high: estimate(values.high ?? values.main),
    },
  };
};

const createModel = (id: string, lab: Lab, run: Partial<Run> = {}): Model => ({
  id,
  name: id,
  lab,
  released: "2026-01-01",
  inputPrice: 1,
  outputPrice: 1,
  pricePerMTok: 1,
  runs: [
    {
      effort: "medium",
      score: 50,
      codingAccuracy: 40,
      costPerTask: 1,
      minutesPerTask: 10,
      ...run,
    },
  ],
});

const mine = createModel("mine", "Anthropic");
const other = createModel("other", "OpenAI");
const myPlan = createPlan("my-plan", "Anthropic", 100, { main: 100, high: 150 });
const current: Setup = { plan: myPlan, model: mine, run: mine.runs[0] };

const recommendWith = (plan: Plan, model = other) =>
  recommend({ plans: [myPlan, plan], models: [mine, model] }, current);

const listedPlans = (...args: Parameters<typeof plansNotCompared>) =>
  plansNotCompared(...args).plans;

const setupLabel = ({ plan, model, run }: Setup) => `${plan.id} ${model.id} ${run.effort}`;

test("switches to the plan and model with more usage at the same price", () => {
  const result = recommendWith(createPlan("other-plan", "OpenAI", 100, { main: 200 }));
  assert.equal(result.kind, "switch");
  assert.equal(result.pick?.plan.id, "other-plan");
  assert.equal(result.kind === "switch" && result.usageRatio, 2);
});

test("never recommends a plan that costs more", () => {
  const result = recommendWith(createPlan("expensive", "OpenAI", 101, { main: 10_000 }));
  assert.equal(result.kind, "stay");
});

test("requires both the overall score and coding accuracy to match", () => {
  const plan = createPlan("other-plan", "OpenAI", 100, { main: 10_000 });
  const lowerScore = createModel("other", "OpenAI", { score: 49.99, codingAccuracy: 90 });
  const lowerAccuracy = createModel("other", "OpenAI", { score: 90, codingAccuracy: 39.99 });
  assert.equal(recommendWith(plan, lowerScore).kind, "stay");
  assert.equal(recommendWith(plan, lowerAccuracy).kind, "stay");
  assert.equal(recommendWith(plan, other).kind, "switch");
});

test("never picks a slower option, but one at the same speed can win", () => {
  const plan = createPlan("other-plan", "OpenAI", 100, { main: 10_000 });
  const kindFor = (minutesPerTask: number) =>
    recommendWith(plan, createModel("other", "OpenAI", { minutesPerTask })).kind;
  assert.equal(kindFor(10.01), "stay");
  assert.equal(kindFor(10), "switch");
});

test("only compares models at the same level", () => {
  const plan = createPlan("other-plan", "OpenAI", 100, { main: 10_000 });
  const kindFor = (inputPrice: number) =>
    recommendWith(plan, { ...createModel("other", "OpenAI"), inputPrice }).kind;
  assert.deepEqual([0.1, 1.49].map(kindFor), ["switch", "switch"]);
  assert.deepEqual([1.5, 2.99, 3].map(kindFor), ["stay", "stay", "stay"]);
  assert.deepEqual(
    [1.49, 1.5, 2.99, 3].map((inputPrice) => modelLevel({ inputPrice })),
    ["Small", "Mid-range", "Mid-range", "High-end"],
  );
});

test("ranks by work, even when another option gives more MTok", () => {
  const manyTokens = {
    ...createModel("many-tokens", "Google", { costPerTask: 2 }),
    pricePerMTok: 0.1,
  };
  const efficient = {
    ...createModel("efficient", "OpenAI", { costPerTask: 0.5 }),
    pricePerMTok: 2,
  };
  const tokenPlan = createPlan("token-plan", "Google", 100, { main: 100 });
  const workPlan = createPlan("work-plan", "OpenAI", 100, { main: 100 });
  const catalog = { plans: [myPlan, tokenPlan, workPlan], models: [mine, manyTokens, efficient] };
  assert.equal(planMTok(tokenPlan, manyTokens), 1000);
  assert.equal(planMTok(workPlan, efficient), 50);
  assert.equal(recommend(catalog, current).pick?.plan, workPlan);
});

test("switches only for at least 10% more usage", () => {
  const kindFor = (main: number) =>
    recommendWith(createPlan("other-plan", "OpenAI", 100, { main })).kind;
  assert.equal(kindFor(100), "stay");
  assert.equal(kindFor(109.99), "stay");
  assert.equal(kindFor(110), "switch");
});

test("marks a switch uncertain unless its low estimate beats the current high estimate", () => {
  const isUncertain = (low: number) => {
    const result = recommendWith(createPlan("other-plan", "OpenAI", 100, { main: 200, low }));
    return result.kind === "switch" && result.isUncertain;
  };
  assert.equal(isUncertain(150), true);
  assert.equal(isUncertain(150.01), false);
});

test("a model change on the same plan isn't affected by the plan's estimate range", () => {
  const cheaper = createModel("cheaper", "Anthropic", { costPerTask: 0.8 });
  const result = recommend({ plans: [myPlan], models: [mine, cheaper] }, current);
  assert.ok(result.kind === "switch" && !result.isUncertain);
});

test("never compares usage for a plan without an estimate", () => {
  const unknownPlan = createPlan("unknown", "Anthropic", 100);
  const known = createPlan("known", "OpenAI", 100, { main: 1 });
  const catalog = { plans: [unknownPlan, known], models: [mine, other] };
  const result = recommend(catalog, { ...current, plan: unknownPlan });
  assert.deepEqual([result.kind, result.pick?.plan.id], ["unknown", "known"]);
  assert.equal(recommendWith(createPlan("unknown", "OpenAI", 100)).kind, "stay");
});

test("only offers models included in the plan", () => {
  const modelIds = (planId: string) =>
    modelsInPlan(MODELS, PLANS.find(({ id }) => id === planId)!).map(({ id }) => id);
  assert.ok(!modelIds("claude-pro").includes("claude-fable-5-2"));
  assert.ok(modelIds("claude-ultra").includes("claude-fable-5-2"));
  assert.deepEqual(modelIds("grok-ultra"), ["grok-4-7"]);
});

test("OpenCode Go and Go Plus use the published dollar limit for each model", () => {
  const published = {
    "opencode-go": {
      "claude-haiku-5-5": 15,
      "grok-4-7": 15,
      "kimi-k3-1-pro": 60,
      "qwen4-max": 15,
      "deepseek-v4-1-flash-1017": 100,
      "glm-5-3": 200,
    },
    "opencode-go-plus": {
      "claude-haiku-5-5": 60,
      "grok-4-7": 60,
      "kimi-k3-1-pro": 120,
      "qwen4-max": 60,
      "deepseek-v4-1-flash-1017": 200,
      "glm-5-3": 400,
    },
  };
  for (const [planId, limits] of Object.entries(published)) {
    const plan = PLANS.find(({ id }) => id === planId)!;
    assert.equal(plan.usage, undefined);
    assert.ok(hasUsageEstimate(plan));
    assert.deepEqual(
      modelsInPlan(MODELS, plan).map(({ id }) => id).sort(),
      Object.keys(limits).sort(),
    );
    for (const model of modelsInPlan(MODELS, plan)) {
      const usage = usageOf(plan, model);
      const limit = limits[model.id as keyof typeof limits];
      assert.ok(Math.abs(monthlyApiValue(usage!.main) - limit) < 1e-9, `${planId} ${model.id}`);
      assert.equal(planMTok(plan, model), limit / model.pricePerMTok);
      for (const run of model.runs) {
        assert.notEqual(recommend(CATALOG, { plan, model, run }).kind, "unknown", model.id);
      }
    }
  }
});

test("a plan with only per-model estimates is never listed as a plan with unknown usage", () => {
  const perModelOnly = { ...myPlan, id: "per-model", usage: undefined, modelUsage: { mine: myPlan.usage! } };
  const catalog = { plans: [perModelOnly], models: [mine] };
  assert.ok(hasUsageEstimate(perModelOnly));
  assert.equal(recommend(catalog, { ...current, plan: perModelOnly }).kind, "stay");
  assert.ok(!hasUsageEstimate({ ...perModelOnly, modelUsage: {} }));
});

test("models with unknown usage are never picked", () => {
  assert.deepEqual([...MODELS_WITH_UNKNOWN_USAGE], ["claude-fable-5-2", "gemini-4-argon"]);
  for (const setup of allSetups(CATALOG)) {
    const result = recommend(CATALOG, setup);
    if (MODELS_WITH_UNKNOWN_USAGE.has(setup.model.id)) {
      assert.equal(monthlyTasks(setup), undefined);
      assert.equal(planMTok(setup.plan, setup.model), undefined);
      assert.equal(result.kind, "unknown");
    }
    assert.ok(!result.pick || !MODELS_WITH_UNKNOWN_USAGE.has(result.pick.model.id));
  }
});

test("a plan with an unknown limit never leads to a cheaper plan from the same company", () => {
  const plan = createPlan("bigger", "OpenAI", 100);
  const catalog = {
    plans: [plan, createPlan("smaller", "OpenAI", 20, { main: 10_000 }), myPlan],
    models: [mine, other],
  };
  const result = recommend(catalog, { plan, model: other, run: other.runs[0] });
  assert.deepEqual([result.kind, result.pick], ["unknown", undefined]);

  for (const setup of allSetups(CATALOG).filter((entry) => !hasUsageEstimate(entry.plan))) {
    const { pick } = recommend(CATALOG, setup);
    const movesDown = pick?.plan.lab === setup.plan.lab && pick.plan.price < setup.plan.price;
    assert.ok(!movesDown, setupLabel(setup));
  }
});

const createRow = (row: Partial<UsageRow> = {}): UsageRow => ({
  id: `plan::${row.model ?? "claude-opus-5.5"}`,
  model: "claude-opus-5.5",
  model_display: "Claude Opus 5.5",
  monthly_yi: 10,
  confidence: "high",
  data_date: "2026-10-01",
  ...row,
});

test("plan estimates come straight from points.json", () => {
  const expected = {
    "claude-pro": ["claude_pro::claude-sonnet-5.5", 802, 802, 1984],
    "claude-max": ["claude_max_5x::claude-opus-5.5", 7682, 7682, 7682],
    "claude-ultra": ["claude_max_20x::claude-opus-5.5", 13214, 13214, 13214],
    "chatgpt-plus": ["chatgpt_plus::gpt-6.1-sol", 135, 299, 323],
    "chatgpt-pro-200": ["chatgpt_pro_20x::gpt-6-astra", 5604, 5604, 5604],
    "google-ai-pro": ["google_ai_pro_us::gemini-4-neon", 352, 352, 494],
    "google-ai-ultra-100": ["google_ai_ultra_5x_us::gemini-4-neon", 2145, 2145, 2145],
    "google-ai-ultra-200": ["google_ai_ultra_20x_us::gemini-4-neon", 7007, 7007, 7007],
  };
  const actual = Object.fromEntries(
    PLANS.flatMap(({ id, usage }) => {
      if (!usage) return [];
      const row = USAGE_ROWS.find(({ id: rowId }) => rowId === expected[id as keyof typeof expected]?.[0]);
      assert.equal(usage.main.monthlyMTok, Math.round(row!.monthly_yi * 100), id);
      const values = [usage.low, usage.main, usage.high].map((entry) =>
        Math.round(monthlyApiValue(entry)),
      );
      return [[id, [row!.id, ...values]]];
    }),
  );
  assert.deepEqual(actual, expected);
});

test("a model with its own sample uses only its own rows, others use the plan estimate", () => {
  const values = (plan: Plan, model: Model) => {
    const { low, main, high } = usageOf(plan, model)!;
    return [low, main, high].map((estimate) => Math.round(monthlyApiValue(estimate)));
  };
  const find = <T extends { id: string }>(items: T[], id: string) =>
    items.find((item) => item.id === id)!;
  const claudePro = find(PLANS, "claude-pro");
  assert.deepEqual(values(claudePro, find(MODELS, "claude-opus-5-5")), [1276, 1276, 1276]);
  assert.deepEqual(values(claudePro, find(MODELS, "claude-sonnet-5-5")), [802, 802, 802]);
  assert.deepEqual(values(claudePro, find(MODELS, "claude-haiku-5-5")), [802, 802, 1984]);
  const googlePro = find(PLANS, "google-ai-pro");
  assert.deepEqual(values(googlePro, find(MODELS, "gemini-4-neon")), [352, 352, 352]);
  assert.deepEqual(values(googlePro, find(MODELS, "gemini-4-hydrogen")), [352, 352, 494]);
  assert.equal(usageOf(find(PLANS, "claude-ultra"), find(MODELS, "claude-fable-5-2")), undefined);
});

test("the usage table groups models that share an estimate, and these have only one", () => {
  const groups = PLANS.flatMap((plan) =>
    usageGroups(MODELS, plan).map(({ models, usage }) => ({
      label: `${plan.id}: ${models.map(({ id }) => id).join(", ")}`,
      isSingle: usage.low === usage.main && usage.high === usage.main,
    })),
  );
  assert.deepEqual(
    groups.filter(({ isSingle }) => isSingle).map(({ label }) => label),
    [
      "claude-pro: claude-opus-5-5",
      "claude-pro: claude-sonnet-5-5",
      "claude-max: claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5",
      "claude-ultra: claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5",
      "chatgpt-pro-200: gpt-6-2-astra, gpt-6-2-sol, gpt-6-1-terra",
      "google-ai-pro: gemini-4-neon",
      "google-ai-ultra-100: gemini-4-neon, gemini-4-carbon, gemini-4-hydrogen",
      "google-ai-ultra-200: gemini-4-neon, gemini-4-carbon, gemini-4-hydrogen",
      "opencode-go: claude-haiku-5-5",
      "opencode-go: grok-4-7",
      "opencode-go: kimi-k3-1-pro",
      "opencode-go: qwen4-max",
      "opencode-go: deepseek-v4-1-flash-1017",
      "opencode-go: glm-5-3",
      "opencode-go-plus: claude-haiku-5-5",
      "opencode-go-plus: grok-4-7",
      "opencode-go-plus: kimi-k3-1-pro",
      "opencode-go-plus: qwen4-max",
      "opencode-go-plus: deepseek-v4-1-flash-1017",
      "opencode-go-plus: glm-5-3",
    ],
    "update the list of single estimates in components/data-sources.tsx and README.md",
  );
  assert.deepEqual(
    groups.filter(({ isSingle }) => !isSingle).map(({ label }) => label),
    [
      "claude-pro: claude-haiku-5-5",
      "chatgpt-plus: gpt-6-2-astra, gpt-6-2-sol, gpt-6-1-terra",
      "google-ai-pro: gemini-4-carbon, gemini-4-hydrogen",
    ],
  );
});

test("every model with its own usage is a model the plan offers", () => {
  for (const plan of PLANS) {
    const offered = modelsInPlan(MODELS, plan).map(({ id }) => id);
    const catalogIds = new Set(MODELS.map(({ id }) => id));
    for (const modelId of Object.keys(plan.modelUsage ?? {})) {
      if (catalogIds.has(modelId)) assert.ok(offered.includes(modelId), `${plan.id} ${modelId}`);
    }
  }
});

test("every saved row has a positive amount and dates we can read", () => {
  for (const { id, monthly_yi, data_date } of USAGE_ROWS) {
    assert.ok(Number.isFinite(monthly_yi) && monthly_yi > 0, id);
    for (const date of data_date.split("~")) {
      assert.match(date, /^\d{4}-\d{2}(-\d{2})?$/, id);
      assert.ok(!Number.isNaN(Date.parse(date)), id);
    }
  }
});

test("the main estimate is the newest row rated medium or high", () => {
  const mainFor = (...rows: UsageRow[]) =>
    usageFromRows(rows, "plan")?.main.monthlyMTok;
  const older = createRow({ monthly_yi: 1, data_date: "2026-09-05~2026-10-01" });
  const newer = createRow({ monthly_yi: 2, confidence: "medium", data_date: "2026-09-01~2026-10-02" });
  const newestLow = createRow({ monthly_yi: 3, confidence: "low", data_date: "2026-11-01" });
  assert.equal(mainFor(older, newer, newestLow), 200);
  assert.equal(mainFor(newestLow), undefined);
  assert.equal(mainFor(createRow({ id: "plan_other::claude-opus-5.5" })), undefined);
});

test("low and high use rows since September, plus the main estimate", () => {
  const rangeFor = (...rows: UsageRow[]) => {
    const { low, main, high } = usageFromRows(rows, "plan")!;
    return [low, main, high].map(({ monthlyMTok }) => monthlyMTok);
  };
  const main = createRow({ monthly_yi: 10, data_date: "2026-11-01" });
  const lowConfidence = createRow({ monthly_yi: 5, confidence: "low", data_date: "2026-09-01" });
  const tooOld = createRow({ monthly_yi: 1, data_date: "2026-08-31~2026-09-30" });
  const high = createRow({ monthly_yi: 20, data_date: "2026-09-02" });
  assert.deepEqual(rangeFor(tooOld, high, main, lowConfidence), [500, 1000, 2000]);
  assert.deepEqual(rangeFor(tooOld), [100, 100, 100]);
});

test("Fable and Argon don't affect estimates", () => {
  const main = createRow();
  const others = ["claude-fable-5.2", "gemini-4-argon"].map((model) =>
    createRow({ model, monthly_yi: 99, data_date: "2026-11-30" }),
  );
  const usage = usageFromRows([main, ...others], "plan")!;
  assert.deepEqual([usage.low, usage.main, usage.high], [usage.main, usage.main, usage.main]);
  assert.equal(usage.main.monthlyMTok, 1000);
});

test("model estimates only use rows for that model, keyed by catalog ID", () => {
  const opus = createRow({ monthly_yi: 10, data_date: "2026-10-01" });
  const opusLater = createRow({ monthly_yi: 12, confidence: "medium", data_date: "2026-11-01" });
  const sonnet = createRow({ model: "claude-sonnet-5.5", monthly_yi: 30, data_date: "2026-12-01" });
  const onlyLow = createRow({ model: "gemini-4-neon", monthly_yi: 99, confidence: "low" });
  const fable = createRow({ model: "claude-fable-5.2", monthly_yi: 1, data_date: "2026-12-02" });
  const byModel = modelUsageFromRows([opus, opusLater, sonnet, onlyLow, fable], "plan");
  assert.deepEqual(Object.keys(byModel), ["claude-opus-5-5", "claude-sonnet-5-5"]);
  const { low, main, high } = byModel["claude-opus-5-5"];
  assert.deepEqual([low, main, high].map(({ monthlyMTok }) => monthlyMTok), [1000, 1200, 1200]);
  assert.equal(byModel["claude-sonnet-5-5"].low.monthlyMTok, 3000);
  assert.equal(usageFromRows([opus, opusLater, sonnet], "plan")!.main.monthlyMTok, 3000);
});

test("a model's own usage replaces the plan estimate in every comparison", () => {
  const plan = createPlan("other-plan", "OpenAI", 100, { main: 100 });
  const estimate = { monthlyMTok: 300, pricePerMTok: 1, source: SOURCE };
  const withOwnUsage: Plan = {
    ...plan,
    modelUsage: { [other.id]: { main: estimate, low: estimate, high: estimate } },
  };
  assert.equal(recommendWith(plan).kind, "stay");
  const result = recommendWith(withOwnUsage);
  assert.ok(result.kind === "switch" && result.usageRatio === 3);
  assert.equal(planMTok(withOwnUsage, other), 300);
  assert.equal(planMTok(withOwnUsage, mine), 100);
});

test("a row without a price stops the build instead of being ignored", () => {
  const unpriced = createRow({ model: "new-model", data_date: "2026-12-01" });
  assert.throws(() => usageFromRows([createRow(), unpriced], "plan"), /new-model/);
});

test("only medium and high confidence can set the main estimate", () => {
  const unverified = createRow({ confidence: "unverified", data_date: "2026-12-01" });
  assert.equal(usageFromRows([unverified], "plan"), undefined);
});

test("month-only dates count from the first day and are shown as a month", () => {
  const september = createRow({ monthly_yi: 5, data_date: "2026-09" });
  const october = createRow({ monthly_yi: 10, data_date: "2026-10-01" });
  const usage = usageFromRows([september, october], "plan")!;
  assert.equal(usage.low.monthlyMTok, 500);
  assert.match(usage.low.source.label, /, September 2026$/);
});

test("MTok matches the dataset for measured models and converts by price for others", () => {
  const mtokFor = (planId: string, modelId: string) =>
    Math.round(
      planMTok(
        PLANS.find(({ id }) => id === planId)!,
        MODELS.find(({ id }) => id === modelId)!,
      )!,
    );
  assert.equal(mtokFor("claude-ultra", "claude-opus-5-5"), 31538);
  assert.equal(mtokFor("claude-ultra", "claude-haiku-5-5"), 615913);
  assert.equal(mtokFor("claude-pro", "claude-opus-5-5"), 3046);
  assert.equal(mtokFor("claude-pro", "claude-sonnet-5-5"), 3826);
  assert.equal(mtokFor("google-ai-ultra-200", "gemini-4-neon"), 18391);
  assert.equal(mtokFor("chatgpt-pro-200", "gpt-6-2-sol"), 28445);
  assert.equal(formatMTok(28445), "~28,400\u00a0MTok/mo");
});

test("shows 1x only for an exact match, and never rounds work down to zero", () => {
  assert.deepEqual([1, 1.004, 0.004, 2.56].map(formatRatio), ["1x", "1.00x", "<0.01x", "2.6x"]);
});

test("uses the closest effort, preferring the higher one", () => {
  const find = (id: string) => MODELS.find((model) => model.id === id)!;
  assert.equal(closestRun(find("claude-opus-5-5"), "medium").effort, "medium");
  assert.equal(closestRun(find("grok-4-7"), "medium").effort, "high");
  assert.equal(closestRun(find("gemini-4-argon"), "low").effort, "medium");
});

test("every setup follows the published rule, and following a switch leads to staying", () => {
  const setups = allSetups(CATALOG);
  for (const setup of setups) {
    const result = recommend(CATALOG, setup);
    const matches = setups.filter(
      (candidate) =>
        monthlyTasks(candidate) !== undefined &&
        candidate.plan.price <= setup.plan.price &&
        modelLevel(candidate.model) === modelLevel(setup.model) &&
        candidate.run.score >= setup.run.score &&
        candidate.run.codingAccuracy >= setup.run.codingAccuracy &&
        candidate.run.minutesPerTask <= setup.run.minutesPerTask,
    );
    const mostTasks = Math.max(...matches.map((match) => monthlyTasks(match)!));
    const name = setupLabel(setup);

    const currentTasks = monthlyTasks(setup);

    if (currentTasks === undefined) {
      const samePlanCosts = setups
        .filter(
          ({ plan, model, run }) =>
            plan === setup.plan &&
            modelLevel(model) === modelLevel(setup.model) &&
            !hasUsageEstimate(plan) &&
            !MODELS_WITH_UNKNOWN_USAGE.has(setup.model.id) &&
            run.score >= setup.run.score &&
            run.codingAccuracy >= setup.run.codingAccuracy &&
            run.minutesPerTask <= setup.run.minutesPerTask,
        )
        .map(({ run }) => run.costPerTask);
      const lowestCost = Math.min(...samePlanCosts);
      if (setup.run.costPerTask / lowestCost >= 1.1) {
        assert.ok(result.kind === "same-plan" && result.pick.plan === setup.plan, name);
        assert.equal(result.pick.run.costPerTask, lowestCost, name);
        assert.equal(recommend(CATALOG, result.pick).kind, "unknown", name);
      } else assert.equal(result.kind, "unknown", name);
      continue;
    }

    if (mostTasks >= currentTasks * 1.1) assert.equal(result.kind, "switch", name);
    else assert.equal(result.kind, "stay", name);

    if (result.kind === "switch") {
      assert.ok(matches.some((match) => isSameSetup(match, result.pick)), name);
      assert.equal(monthlyTasks(result.pick), mostTasks, name);
      assert.equal(recommend(CATALOG, result.pick).kind, "stay", name);
    }
  }
});

test("the snapshot gives the expected recommendation for every setup", () => {
  const actual = Object.fromEntries(
    allSetups(CATALOG).map((setup) => {
      const result = recommend(CATALOG, setup);
      const kind = result.kind === "switch" && result.isUncertain ? "uncertain" : result.kind;
      return [setupLabel(setup), [kind, result.pick ? setupLabel(result.pick) : null]];
    }),
  );
  assert.deepEqual(actual, EXPECTED_RECOMMENDATIONS);
});

test("the comparison shows every model at your level that's within budget", () => {
  for (const setup of allSetups(CATALOG)) {
    const { pick } = recommend(CATALOG, setup);
    const rows = comparedSetups(CATALOG, setup, pick);
    const name = setupLabel(setup);
    const expected = allSetups(CATALOG).filter(
      ({ plan, model }) =>
        plan.price <= setup.plan.price && modelLevel(model) === modelLevel(setup.model),
    );
    assert.deepEqual(
      new Set(rows.map(({ model }) => model.id)),
      new Set(expected.map(({ model }) => model.id)),
      name,
    );
    assert.equal(new Set(rows.map(setupLabel)).size, rows.length, name);
    assert.ok(rows.every(({ plan }) => plan.price <= setup.plan.price), name);
    assert.ok(rows.some((row) => isSameSetup(row, setup)), name);
    assert.ok(!pick || rows.some((row) => isSameSetup(row, pick)), name);
  }
});

test("lists exactly the unknown plans that could win with every plan in order", () => {
  const usageOf = (apiValue: number) => {
    const estimate = { monthlyMTok: apiValue, pricePerMTok: 1, source: SOURCE };
    return { low: estimate, main: estimate, high: estimate };
  };
  const bestCaseFor = (target: Plan, currentPlan: Plan) => {
    const isBigger = ({ lab, price }: Plan) => lab === target.lab && price > target.price;
    const knownLimits = PLANS.flatMap((plan) =>
      isBigger(plan) && plan.usage ? [monthlyApiValue(plan.usage.main)] : [],
    );
    const limit = Math.min(1e12, ...knownLimits) * 0.9999;
    return PLANS.map((plan) => {
      if (plan === target) return { ...plan, usage: usageOf(limit * 0.9999) };
      const isBiggerUnknown = !hasUsageEstimate(plan) && plan !== currentPlan && isBigger(plan);
      return isBiggerUnknown ? { ...plan, usage: usageOf(limit) } : plan;
    });
  };

  for (const setup of allSetups(CATALOG)) {
    const listed = listedPlans(CATALOG, setup);
    for (const plan of PLANS.filter((entry) => !hasUsageEstimate(entry) && entry !== setup.plan)) {
      const result = recommend({ plans: bestCaseFor(plan, setup.plan), models: MODELS }, setup);
      const couldWin = result.pick?.plan.id === plan.id;
      assert.equal(listed.includes(plan), couldWin, `${setupLabel(setup)}: ${plan.id}`);
    }
  }
});

test("an unknown plan must win when its smaller plan already matches the best option", () => {
  const unknown = createPlan("unknown", "OpenAI", 100);
  const setup = { ...current, plan: createPlan("my-unknown-plan", "Anthropic", 100) };
  const resultFor = (smallerGives: number, knownGives: number) => {
    const plans = [
      setup.plan,
      createPlan("smaller", "OpenAI", 20, { main: smallerGives, low: 1, high: 10_000 }),
      unknown,
      createPlan("known", "Google", 100, { main: knownGives }),
    ];
    const models = [mine, other, createModel("google", "Google")];
    return plansNotCompared({ plans, models }, setup);
  };
  assert.deepEqual(resultFor(100, 99), { plans: [unknown], mustWin: [unknown] });
  assert.deepEqual(resultFor(100, 100), { plans: [unknown], mustWin: [unknown] });
  assert.deepEqual(resultFor(100, 101), { plans: [unknown], mustWin: [] });
});

test("a model below your minimums can't prove that an unknown plan must win", () => {
  const setup = { ...current, plan: createPlan("my-unknown-plan", "Anthropic", 100) };
  const plans = [
    setup.plan,
    createPlan("smaller", "OpenAI", 20, { main: 10 }),
    createPlan("unknown", "OpenAI", 100),
    createPlan("known", "Google", 100, { main: 100 }),
  ];
  const google = createModel("google", "Google");
  const mustWinWith = (run: Partial<Run>) => {
    const cheap = createModel("cheap", "OpenAI", { costPerTask: 0.01, ...run });
    const { plans: listed, mustWin } = plansNotCompared(
      { plans, models: [mine, other, cheap, google] },
      setup,
    );
    assert.deepEqual(listed.map(({ id }) => id), ["unknown"]);
    return mustWin.map(({ id }) => id);
  };
  assert.deepEqual(mustWinWith({}), ["unknown"]);
  assert.deepEqual(mustWinWith({ score: 49 }), []);
  assert.deepEqual(mustWinWith({ codingAccuracy: 39 }), []);
  assert.deepEqual(mustWinWith({ minutesPerTask: 10.01 }), []);
});

test("no listed plan is called better or worse when plan order says it must win", () => {
  for (const setup of allSetups(CATALOG)) {
    const { plans, mustWin } = plansNotCompared(CATALOG, setup);
    const { pick } = recommend(CATALOG, setup);
    for (const plan of plans) {
      const pickIsSmaller =
        pick !== undefined &&
        pick.plan.lab === plan.lab &&
        pick.plan.price < plan.price &&
        modelsInPlan(MODELS, plan).includes(pick.model);
      if (pickIsSmaller) assert.ok(mustWin.includes(plan), setupLabel(setup));
    }
  }
  const fable = allSetups(CATALOG).find(
    (entry) => setupLabel(entry) === "claude-max claude-fable-5-2 medium",
  )!;
  const { plans, mustWin } = plansNotCompared(CATALOG, fable);
  assert.deepEqual(mustWin.map(({ id }) => id), ["chatgpt-pro-100"]);
  assert.match(
    describeUnknownPlans(plans, mustWin),
    /^ChatGPT Pro \(\$100\) would do more work than anything we can compare/,
  );
});

test("describes plans that must win separately from plans that could", () => {
  const first = createPlan("First", "OpenAI", 100);
  const second = createPlan("Second", "xAI", 100);
  assert.equal(describeUnknownPlans([first], []), "It could be better or worse.");
  assert.equal(describeUnknownPlans([first, second], []), "They could be better or worse.");
  assert.equal(
    describeUnknownPlans([first, second], [first]),
    "First ($100) would do more work than anything we can compare, but we don’t know how much. Second ($100) could be better or worse.",
  );
});

test("an unknown plan must give more than its smaller plans, so worse options aren't suggested", () => {
  const plan = createPlan("unknown", "OpenAI", 100);
  const resultFor = (smallerPlanGives: number) => {
    const smaller = createPlan("smaller", "OpenAI", 20, { main: smallerPlanGives });
    const catalog = { plans: [plan, smaller, myPlan], models: [mine, other] };
    return recommend(catalog, { plan, model: other, run: other.runs[0] });
  };
  const ruledOut = resultFor(95);
  assert.ok(ruledOut.kind === "unknown");
  assert.equal(ruledOut.minimum?.plan.id, "smaller");
  assert.equal(ruledOut.minimum?.tasks, 95);
  assert.equal(ruledOut.pick, undefined);
  const possible = resultFor(90);
  assert.ok(possible.kind === "unknown" && possible.minimum === undefined);
  assert.equal(possible.pick?.plan, myPlan);
});

test("an unknown plan must be able to give at least 10% more usage to be listed", () => {
  const unknown = createPlan("unknown", "OpenAI", 100);
  const listedWhenBiggerPlanGives = (main: number) => {
    const bigger = createPlan("bigger", "OpenAI", 200, { main });
    return listedPlans({ plans: [myPlan, unknown, bigger], models: [mine, other] }, current);
  };
  assert.deepEqual(listedWhenBiggerPlanGives(109), []);
  assert.deepEqual(listedWhenBiggerPlanGives(110), []);
  assert.deepEqual(listedWhenBiggerPlanGives(111), [unknown]);
});

test("a stay is a close call when another plan's range reaches the 10% minimum", () => {
  const rivalFor = (high: number) => {
    const plan = createPlan("other-plan", "OpenAI", 100, { main: 100, high });
    const result = recommendWith(plan);
    return result.kind === "stay" ? result.closeRival?.plan.id : result.kind;
  };
  assert.equal(rivalFor(109.99), undefined);
  assert.equal(rivalFor(110), "other-plan");
});

test("a close call compares other plans with the pick when only the model changes", () => {
  const cheaper = createModel("cheaper", "Anthropic", { costPerTask: 0.5 });
  const resultFor = (high: number) => {
    const plan = createPlan("other-plan", "OpenAI", 100, { main: 100, high });
    return recommend({ plans: [myPlan, plan], models: [mine, cheaper, other] }, current);
  };
  for (const [high, expected] of [
    [219.99, undefined],
    [220, "other-plan"],
  ] as const) {
    const result = resultFor(high);
    assert.ok(result.kind === "switch" && result.pick.plan === myPlan);
    assert.equal(result.closeRival?.plan.id, expected);
  }
});

test("a close call uses your quality minimums, not the pick's", () => {
  const better = createModel("better", "Anthropic", { costPerTask: 0.5, codingAccuracy: 60 });
  const plan = createPlan("other-plan", "OpenAI", 100, { main: 100, high: 220 });
  const result = recommend({ plans: [myPlan, plan], models: [mine, better, other] }, current);
  assert.ok(result.kind === "switch" && result.closeRival?.model === other);
});

test("a close call names the rival with the most usage on the main estimates", () => {
  const plans = [
    myPlan,
    createPlan("higher-high", "OpenAI", 100, { main: 90, high: 900 }),
    createPlan("higher-main", "Google", 100, { main: 100, high: 110 }),
  ];
  const google = createModel("google", "Google");
  const result = recommend({ plans, models: [mine, other, google] }, current);
  assert.ok(result.kind === "stay" && result.closeRival?.plan.id === "higher-main");
});

test("the snapshot names the expected rival for every close call", () => {
  const actual = Object.fromEntries(
    allSetups(CATALOG).flatMap((setup) => {
      const result = recommend(CATALOG, setup);
      const rival = "closeRival" in result ? result.closeRival : undefined;
      return rival ? [[setupLabel(setup), setupLabel(rival)]] : [];
    }),
  );
  assert.deepEqual(actual, EXPECTED_CLOSE_CALLS);
});

test("options are ruled out at exactly 10% above the minimum, but not above that", () => {
  const plan = createPlan("unknown", "OpenAI", 100);
  const smaller = createPlan("smaller", "OpenAI", 20, { main: 100 });
  const pickWhenOtherPlanGives = (main: number) => {
    const known = createPlan("known", "Anthropic", 100, { main });
    const catalog = { plans: [plan, smaller, known], models: [mine, other] };
    return recommend(catalog, { plan, model: other, run: other.runs[0] }).pick?.plan.id;
  };
  assert.equal(pickWhenOtherPlanGives(110), undefined);
  assert.equal(pickWhenOtherPlanGives(110.01), "known");
});

test("the minimum from a smaller plan uses that plan's estimate for your model", () => {
  const plan = createPlan("unknown", "OpenAI", 100);
  const known = createPlan("known", "Anthropic", 100, { main: 150 });
  const pickWith = (smaller: Plan) =>
    recommend(
      { plans: [plan, smaller, known], models: [mine, other] },
      { plan, model: other, run: other.runs[0] },
    ).pick?.plan.id;
  const smaller = createPlan("smaller", "OpenAI", 20, { main: 100 });
  const ownEstimate = { monthlyMTok: 200, pricePerMTok: 1, source: SOURCE };
  const withOwnUsage: Plan = {
    ...smaller,
    modelUsage: { [other.id]: { main: ownEstimate, low: ownEstimate, high: ownEstimate } },
  };
  assert.equal(pickWith(smaller), "known");
  assert.equal(pickWith(withOwnUsage), undefined);
});

test("a model outside your matches is shown on the plan that gives it the most", () => {
  const weaker = createModel("weaker", "OpenAI", { score: 10 });
  const cheaper = createPlan("cheaper", "OpenAI", 50, { main: 300 });
  const pricier = createPlan("pricier", "OpenAI", 100, { main: 100 });
  const ownEstimate = { monthlyMTok: 500, pricePerMTok: 1, source: SOURCE };
  const shownPlanFor = (plan: Plan) => {
    const catalog = { plans: [myPlan, cheaper, plan], models: [mine, weaker] };
    return comparedSetups(catalog, current, current).find(({ model }) => model === weaker)?.plan.id;
  };
  assert.equal(shownPlanFor(pricier), "cheaper");
  assert.equal(
    shownPlanFor({
      ...pricier,
      modelUsage: { [weaker.id]: { main: ownEstimate, low: ownEstimate, high: ownEstimate } },
    }),
    "pricier",
  );
});

test("an unknown plan's limit uses the main estimate, not the high one", () => {
  const unknown = createPlan("unknown", "OpenAI", 100);
  const bigger = createPlan("bigger", "OpenAI", 200, { main: 109, high: 500 });
  const catalog = { plans: [myPlan, unknown, bigger], models: [mine, other] };
  assert.deepEqual(listedPlans(catalog, current), []);
});

test("an unknown plan must beat the minimum usage of your own unknown plan", () => {
  const ownPlan = createPlan("own", "OpenAI", 100);
  const setup = { plan: ownPlan, model: other, run: other.runs[0] };
  const unknown = createPlan("unknown", "Google", 100);
  const listedWhenLimitIs = (main: number) => {
    const plans = [
      ownPlan,
      createPlan("smaller", "OpenAI", 20, { main: 100 }),
      unknown,
      createPlan("bigger", "Google", 200, { main }),
    ];
    return listedPlans({ plans, models: [other, createModel("google", "Google")] }, setup);
  };
  assert.deepEqual(listedWhenLimitIs(109), []);
  assert.deepEqual(listedWhenLimitIs(111), [unknown]);
});

test("a smaller unknown plan from your own company isn't listed, even with another model", () => {
  const extra = createModel("extra", "Anthropic", { costPerTask: 0.5 });
  const ownPlan = { ...myPlan, excludedModels: ["extra"] };
  const smaller = createPlan("smaller", "Anthropic", 20);
  const catalog = { plans: [ownPlan, smaller], models: [mine, extra] };
  assert.deepEqual(listedPlans(catalog, { ...current, plan: ownPlan }), []);
});

test("when your usage is unknown, options on your plan come before other plans", () => {
  for (const setup of allSetups(CATALOG)) {
    if (monthlyTasks(setup) !== undefined) continue;
    const { pick } = recommend(CATALOG, setup);
    const isOwn = comparedSetups(CATALOG, setup, pick).map(({ plan }) => plan === setup.plan);
    assert.ok(!isOwn.slice(isOwn.indexOf(false)).includes(true) || !isOwn.includes(false));
  }
});

test("when a model's usage is unknown, a match on your plan is picked before other plans", () => {
  let ownPlanPicks = 0;
  for (const setup of allSetups(CATALOG)) {
    if (!hasUsageEstimate(setup.plan) || monthlyTasks(setup) !== undefined) continue;
    const ownMatches = allSetups(CATALOG)
      .filter(
        ({ plan, model, run }) =>
          plan === setup.plan &&
          !MODELS_WITH_UNKNOWN_USAGE.has(model.id) &&
          modelLevel(model) === modelLevel(setup.model) &&
          run.score >= setup.run.score &&
          run.codingAccuracy >= setup.run.codingAccuracy &&
          run.minutesPerTask <= setup.run.minutesPerTask,
      )
      .sort((a, b) => a.run.costPerTask - b.run.costPerTask);
    if (ownMatches.length === 0) continue;
    ownPlanPicks += 1;
    assert.deepEqual(recommend(CATALOG, setup).pick, ownMatches[0], setupLabel(setup));
  }
  assert.ok(ownPlanPicks > 0);
});

test("a smaller plan from the same company is never a close call", () => {
  const smaller = createPlan("smaller", "Anthropic", 20, { main: 50, high: 500 });
  const result = recommend({ plans: [myPlan, smaller], models: [mine] }, current);
  assert.ok(result.kind === "stay" && result.closeRival === undefined);

  for (const setup of allSetups(CATALOG)) {
    const recommendation = recommend(CATALOG, setup);
    if (recommendation.kind !== "stay" && recommendation.kind !== "switch") continue;
    if (!recommendation.closeRival) continue;
    assert.notEqual(recommendation.closeRival.plan.lab, setup.plan.lab, setupLabel(setup));
  }
});

test("models on a plan with an unknown limit are compared by task cost", () => {
  const plan = createPlan("unknown", "OpenAI", 100);
  const resultFor = (costPerTask: number, run: Partial<Run> = {}) => {
    const better = createModel("better", "OpenAI", { costPerTask, ...run });
    const catalog = { plans: [plan, myPlan], models: [mine, other, better] };
    return recommend(catalog, { plan, model: other, run: other.runs[0] });
  };

  const result = resultFor(0.5);
  assert.ok(result.kind === "same-plan" && result.usageRatio === 2);
  assert.deepEqual([result.pick.plan, result.pick.model.id], [plan, "better"]);
  assert.equal(resultFor(0.95).kind, "unknown");
  assert.equal(resultFor(0.5, { score: 49 }).kind, "unknown");
  assert.equal(resultFor(0.5, { codingAccuracy: 39 }).kind, "unknown");
});

test("describes speed, savings, work and accuracy", () => {
  const describe = (minutesPerTask: number, price = 100) => {
    const model = createModel("other", "OpenAI", { minutesPerTask });
    const plan = createPlan("other-plan", "OpenAI", price);
    const pick = { plan, model, run: model.runs[0] };
    return describeSwitch(current, { pick, usageRatio: 4.2 });
  };
  assert.equal(describe(1.5), "It takes 85% less time per task and does about 4.2x the work.");
  assert.equal(describe(5.652), "It takes 43% less time per task and does about 4.2x the work.");
  assert.equal(describe(9.5), "It’s about the same speed and does about 4.2x the work.");
  assert.equal(describe(9.4), "It takes 6% less time per task and does about 4.2x the work.");
  assert.equal(
    describe(5, 20),
    "It takes 50% less time per task, costs $80 less a month and does about 4.2x the work.",
  );
  assert.equal(
    describeAccuracy(mine.runs[0], createModel("a", "OpenAI", { codingAccuracy: 41.4 }).runs[0]),
    "Coding accuracy goes from 40% to 41%.",
  );
});

test("accuracy is rounded, without saying it goes from a number to the same number", () => {
  const describe = (from: number, to: number) => {
    const runWith = (codingAccuracy: number) =>
      createModel("a", "OpenAI", { codingAccuracy }).runs[0];
    return describeAccuracy(runWith(from), runWith(to));
  };
  assert.deepEqual([33.08, 41.4, 49.5].map(formatAccuracy), ["33%", "41%", "50%"]);
  assert.equal(describe(33.08, 41.4), "Coding accuracy goes from 33% to 41%.");
  assert.equal(describe(44.23, 44.41), "Coding accuracy stays at about 44%.");
  assert.equal(describe(44.23, 44.23), "Coding accuracy stays at about 44%.");
});

test("the table of every number keeps the exact values used to compare models", () => {
  for (const { run } of allSetups(CATALOG)) {
    assert.equal(Number(formatScore(run.score)), run.score);
    assert.equal(Number(formatExactAccuracy(run.codingAccuracy).slice(0, -1)), run.codingAccuracy);
    assert.equal(Number(formatTaskCost(run.costPerTask).slice(1)), run.costPerTask);
  }
});

test("every model has valid, unique, ordered runs", () => {
  assert.equal(new Set(MODELS.map(({ id }) => id)).size, MODELS.length);
  for (const { name, runs, released } of MODELS) {
    assert.match(released, /^\d{4}-\d{2}-\d{2}$/, name);
    const order = runs.map(({ effort }) => EFFORTS.indexOf(effort));
    assert.ok(order.length > 0, name);
    assert.deepEqual(order, [...new Set(order)].sort((a, b) => a - b), name);
    for (const run of runs) {
      assert.ok(run.score > 0 && run.score <= 100, runLabel({ model: MODELS[0], run }));
      assert.ok(run.codingAccuracy > 0 && run.codingAccuracy <= 100, name);
      assert.ok(run.costPerTask > 0 && run.minutesPerTask > 0, name);
    }
  }
});

test("every plan has a unique label, https sources and ordered estimates", () => {
  assert.equal(new Set(PLANS.map(planLabel)).size, PLANS.length);
  for (const { id, sources, usage } of PLANS) {
    const estimates = usage ? [usage.low, usage.main, usage.high] : [];
    for (const { url } of [...sources, ...estimates.map(({ source }) => source)]) {
      assert.equal(new URL(url).protocol, "https:", id);
    }
    const values = estimates.map(monthlyApiValue);
    assert.deepEqual(values, [...values].sort((a, b) => a - b), id);
  }
});
