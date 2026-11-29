import assert from "node:assert/strict";
import { test } from "node:test";

import { CATALOG } from "../lib/catalog.ts";
import type { Lab, Model, Run } from "../lib/models.ts";
import type { Plan } from "../lib/plans.ts";
import {
  STABLE_CUTOFFS,
  budgetPicks,
  fastestStrong,
  mostAccurate,
  strongAccuracy,
} from "../lib/top.ts";
import { allSetups, monthlyTasks, type Setup } from "../lib/value.ts";

const createPlan = (lab: Lab, price: number, values?: [low: number, main: number, high: number]) => {
  const source = { label: "Test", url: "https://example.com" };
  const [low, main, high] = (values ?? []).map((monthlyMTok) => ({
    monthlyMTok,
    pricePerMTok: 1,
    source,
  }));
  const plan: Plan = {
    id: `${lab}-${price}`,
    lab,
    name: lab,
    price,
    allowance: "",
    shortWindow: "",
    weeklyLimit: "",
    sources: [source],
    usage: values && { low, main, high },
  };
  return plan;
};

const createModel = (lab: Lab, codingAccuracy: number, run: Partial<Run> = {}): Model => ({
  id: `${lab}-${codingAccuracy}`,
  name: lab,
  lab,
  released: "2026-01-01",
  inputPrice: 1,
  outputPrice: 1,
  pricePerMTok: 1,
  runs: [
    { effort: "medium", score: 50, codingAccuracy, costPerTask: 1, minutesPerTask: 10, ...run },
  ],
});

const label = ({ plan, model, run }: Setup) => `${plan.id} ${model.id} ${run.effort}`;

test("a weak model can't win on usage or speed, but one exactly at the cutoff can", () => {
  const plans = [createPlan("OpenAI", 20, [100, 100, 100])];
  const top = createModel("OpenAI", 50);
  const atCutoff = createModel("OpenAI", 40, { costPerTask: 0.5, minutesPerTask: 5 });
  const weak = createModel("OpenAI", 39.99, { costPerTask: 0.01, minutesPerTask: 1 });
  const catalog = { plans, models: [top, atCutoff, weak] };
  assert.equal(strongAccuracy(catalog), 40);
  assert.equal(budgetPicks(catalog)[0].pick.model, atCutoff);
  assert.equal(fastestStrong(catalog).model, atCutoff);
  assert.equal(mostAccurate(catalog).model, top);
});

test("a budget includes cheaper plans but never more expensive ones", () => {
  const catalog = {
    plans: [
      createPlan("OpenAI", 20, [300, 300, 300]),
      createPlan("Anthropic", 100, [200, 200, 200]),
    ],
    models: [createModel("OpenAI", 50), createModel("Anthropic", 50)],
  };
  assert.deepEqual(
    budgetPicks(catalog).map(({ budget, pick }) => [budget, pick.plan.price]),
    [
      [20, 20],
      [100, 20],
    ],
  );
});

test("names a close rival only when its high estimate reaches the pick's low estimate", () => {
  const rivalFor = (high: number) => {
    const catalog = {
      plans: [
        createPlan("OpenAI", 100, [150, 200, 250]),
        createPlan("Anthropic", 100, [100, 100, high]),
      ],
      models: [createModel("OpenAI", 50), createModel("Anthropic", 50)],
    };
    return budgetPicks(catalog)[0].closeRival?.plan.lab;
  };
  assert.equal(rivalFor(150), "Anthropic");
  assert.equal(rivalFor(149.99), undefined);
});

test("a smaller plan from the same company is never a close rival", () => {
  const catalog = {
    plans: [
      createPlan("OpenAI", 200, [150, 200, 250]),
      createPlan("OpenAI", 100, [50, 100, 500]),
    ],
    models: [createModel("OpenAI", 50)],
  };
  const pick = budgetPicks(catalog).find(({ budget }) => budget === 200)!;
  assert.equal(pick.pick.plan.price, 200);
  assert.equal(pick.closeRival, undefined);
});

test("an unknown plan is listed only if its limit allows more usage than the pick", () => {
  const unknown = createPlan("xAI", 100);
  const listedWhenLimitIs = (main: number) => {
    const plans = [
      createPlan("OpenAI", 100, [50, 100, 150]),
      unknown,
      createPlan("xAI", 200, [main, main, main]),
    ];
    const models = [createModel("OpenAI", 50), createModel("xAI", 50)];
    return budgetPicks({ plans, models }).find(({ budget }) => budget === 100)!.notCompared;
  };
  assert.deepEqual(listedWhenLimitIs(99), []);
  assert.deepEqual(listedWhenLimitIs(101), [unknown]);
});

test("plans without an estimate are listed, never picked, and can't stand alone", () => {
  const unknown = createPlan("xAI", 100);
  const known = createPlan("OpenAI", 100, [1, 1, 1]);
  const models = [createModel("xAI", 50), createModel("OpenAI", 50)];
  const [result] = budgetPicks({ plans: [unknown, known], models });
  assert.equal(result.pick.plan, known);
  assert.deepEqual(result.notCompared, [unknown]);
  assert.deepEqual(budgetPicks({ plans: [unknown], models }), []);
});

test("plans without an estimate are listed only if a model is strong at coding", () => {
  const unknown = createPlan("xAI", 100);
  const known = createPlan("OpenAI", 100, [1, 1, 1]);
  const listedWithAccuracy = (accuracy: number) => {
    const models = [createModel("xAI", accuracy), createModel("OpenAI", 50)];
    return budgetPicks({ plans: [unknown, known], models })[0].notCompared;
  };
  assert.deepEqual(listedWithAccuracy(40), [unknown]);
  assert.deepEqual(listedWithAccuracy(39.99), []);
});

test("the cutoff range shown on the page is exact", () => {
  const picksAt = (cutoff: number) =>
    budgetPicks(CATALOG, cutoff).map(({ pick }) => label(pick));
  const expected = picksAt(80);
  for (let cutoff = STABLE_CUTOFFS.from; cutoff <= STABLE_CUTOFFS.to; cutoff++) {
    assert.deepEqual(picksAt(cutoff), expected, `${cutoff}%`);
  }
  assert.notDeepEqual(picksAt(STABLE_CUTOFFS.from - 1), expected);
  assert.notDeepEqual(picksAt(STABLE_CUTOFFS.to + 1), expected);
});

test("awards use the cheapest plan that includes the model", () => {
  const catalog = {
    plans: [createPlan("OpenAI", 200), createPlan("OpenAI", 20)],
    models: [createModel("OpenAI", 50)],
  };
  assert.equal(mostAccurate(catalog).plan.price, 20);
  assert.equal(fastestStrong(catalog).plan.price, 20);
});

test("the snapshot gives the expected top picks", () => {
  assert.deepEqual(
    budgetPicks(CATALOG).map(({ budget, pick, closeRival, notCompared }) => [
      budget,
      label(pick),
      closeRival ? label(closeRival) : null,
      notCompared.map(({ id }) => id),
    ]),
    [
      [20, "chatgpt-plus gpt-6-2-sol medium", "claude-pro claude-opus-5-5 xhigh", []],
      [
        100,
        "claude-max claude-opus-5-5 xhigh",
        null,
        ["chatgpt-pro-100"],
      ],
      [
        200,
        "chatgpt-pro-200 gpt-6-2-sol medium",
        null,
        [],
      ],
    ],
  );
  assert.equal(label(mostAccurate(CATALOG)), "claude-max claude-fable-5-2 high");
  assert.equal(label(fastestStrong(CATALOG)), "chatgpt-plus gpt-6-2-sol medium");
});

test("each snapshot pick has the most usage among strong options in its budget", () => {
  const minimum = strongAccuracy(CATALOG);
  for (const { budget, pick } of budgetPicks(CATALOG)) {
    const usage = allSetups(CATALOG)
      .filter(({ plan, run }) => plan.price <= budget && run.codingAccuracy >= minimum)
      .map((setup) => monthlyTasks(setup) ?? 0);
    assert.equal(monthlyTasks(pick), Math.max(...usage));
  }
});
