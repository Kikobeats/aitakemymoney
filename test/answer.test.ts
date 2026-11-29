import assert from "node:assert/strict";
import { test } from "node:test";

import { getAnswer, getPickLabel, hasNoAlternative } from "../lib/answer.ts";
import { CATALOG } from "../lib/catalog.ts";
import { formatAccuracy, planLabel, runLabel } from "../lib/format.ts";
import { modelLevel } from "../lib/models.ts";
import { readSetup } from "../lib/setup-url.ts";
import {
  MIN_USAGE_GAIN_PERCENT,
  allSetups,
  comparedSetups,
  findShortfalls,
  monthlyTasks,
  plansNotCompared,
  recommend,
} from "../lib/value.ts";

const RESULTS = allSetups(CATALOG).map((current) => {
  const recommendation = recommend(CATALOG, current);
  const { mustWin } = plansNotCompared(CATALOG, current);
  return { current, recommendation, answer: getAnswer(current, recommendation, mustWin) };
});

test("a pick that might do less work is something to consider, not a clear switch", () => {
  const uncertain = RESULTS.filter(
    ({ recommendation }) => recommendation.kind === "switch" && recommendation.isUncertain,
  );
  assert.ok(uncertain.length > 0);
  for (const { recommendation, answer } of uncertain) {
    assert.match(answer.headline, /^Consider switching to /);
    assert.match(answer.action!, /^If you switch, use /);
    assert.equal(getPickLabel(recommendation), "Option to consider");
  }
  for (const { recommendation, answer } of RESULTS) {
    if (!answer.headline.startsWith("Switch to ")) continue;
    assert.ok(recommendation.kind === "switch" && !recommendation.isUncertain);
    assert.equal(getPickLabel(recommendation), "Best pick");
  }
});

test("setups with unknown usage say to keep them only if no known option is as good", () => {
  const kept = RESULTS.filter(({ recommendation }) => hasNoAlternative(recommendation));
  assert.ok(kept.length > 0);
  for (const { current, answer } of kept) {
    assert.deepEqual(answer, {
      headline: `Keep ${planLabel(current.plan)}.`,
      action: `Keep using ${runLabel(current)}.`,
    });
    const alternatives = allSetups(CATALOG).filter(
      (setup) =>
        setup.plan.lab !== current.plan.lab &&
        setup.plan.price <= current.plan.price &&
        monthlyTasks(setup) !== undefined &&
        modelLevel(setup.model) === modelLevel(current.model) &&
        setup.run.score >= current.run.score &&
        setup.run.codingAccuracy >= current.run.codingAccuracy &&
        setup.run.minutesPerTask <= current.run.minutesPerTask,
    );
    assert.deepEqual(alternatives, []);
  }
});

test("a suggested plan is shown with the bigger plan that must do more work", () => {
  const current = readSetup(
    new URLSearchParams("plan=claude-max&model=claude-fable-5-2&effort=medium"),
  );
  const { mustWin } = plansNotCompared(CATALOG, current);
  assert.equal(
    getAnswer(current, recommend(CATALOG, current), mustWin).action,
    "If you’re open to switching, look at GPT-6.2 Astra at medium with ChatGPT Plus ($20), or ChatGPT Pro ($100) for more usage.",
  );
});

test("a better model on your plan is something to try without switching plans", () => {
  const current = readSetup(
    new URLSearchParams("plan=google-ai-pro&model=gemini-4-argon&effort=high"),
  );
  const { mustWin } = plansNotCompared(CATALOG, current);
  assert.deepEqual(getAnswer(current, recommend(CATALOG, current), mustWin), {
    headline: "Try Gemini 4 Neon at medium.",
    action: "It’s on your plan, so you don’t need to switch plans.",
  });
});

test("cards explain small differences that rounded numbers hide", () => {
  let hiddenAccuracy = 0;
  let smallGains = 0;
  for (const { current, recommendation } of RESULTS) {
    for (const row of comparedSetups(CATALOG, current, recommendation.pick)) {
      const shortfalls = findShortfalls(row, current);
      const [accuracy, currentAccuracy] = [row, current].map(({ run }) => run.codingAccuracy);
      const looksEqual = formatAccuracy(accuracy) === formatAccuracy(currentAccuracy);
      if (accuracy < currentAccuracy && looksEqual) {
        hiddenAccuracy += 1;
        assert.ok(shortfalls.includes("slightly lower coding accuracy"));
      }
      const gain = monthlyTasks(row)! / monthlyTasks(current)!;
      if (recommendation.kind === "stay" && gain > 1) {
        assert.notDeepEqual(shortfalls, []);
      }
      if (shortfalls.includes(`less than ${MIN_USAGE_GAIN_PERCENT}% more work`)) {
        smallGains += 1;
        assert.ok(gain > 1 && gain < 1 + MIN_USAGE_GAIN_PERCENT / 100);
      }
    }
  }
  assert.ok(hiddenAccuracy > 0 && smallGains > 0);
});
