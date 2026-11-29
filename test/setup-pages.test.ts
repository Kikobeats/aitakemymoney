import assert from "node:assert/strict";
import { test } from "node:test";

import { CATALOG } from "../lib/catalog.ts";
import {
  SETUP_IDS,
  SETUP_REWRITES,
  findSetup,
  getSetupIds,
  getSetupPath,
  includesSetup,
} from "../lib/setup-pages.ts";
import { getSetupPreview } from "../lib/setup-preview.ts";
import { writeSetup } from "../lib/setup-url.ts";
import { allSetups, isSameSetup, monthlyTasks, recommend } from "../lib/value.ts";

const SETUPS = allSetups(CATALOG);

const findDestinations = (search: string) => {
  const params = new URLSearchParams(search);
  return SETUP_REWRITES.flatMap(({ has, destination }) => {
    const matches = has.map(({ key, value }) =>
      new RegExp(`^${value}$`).exec(params.get(key) ?? ""),
    );
    if (matches.includes(null)) return [];
    const effort = matches.find((match) => match?.groups)?.groups?.effort;
    return [destination.replace(":effort", effort!)];
  });
};

test("every setup has its own page, and unknown combinations don't", () => {
  assert.equal(new Set(SETUPS.map(getSetupPath)).size, SETUPS.length);
  assert.equal(SETUP_IDS.length, SETUPS.length);
  for (const setup of SETUPS) assert.deepEqual(findSetup(getSetupIds(setup)), setup);

  const valid = { plan: "google-ai-pro", model: "gemini-4-neon", effort: "high" };
  assert.ok(findSetup(valid));
  assert.equal(findSetup({ ...valid, plan: "nope" }), undefined);
  assert.equal(findSetup({ ...valid, model: "claude-opus-5-5" }), undefined);
  assert.equal(findSetup({ ...valid, effort: "max" }), undefined);
});

test("every shared link opens exactly one page, with or without other parameters", () => {
  for (const setup of SETUPS) {
    assert.deepEqual(findDestinations(writeSetup("", setup)), [getSetupPath(setup)]);
    assert.deepEqual(findDestinations(writeSetup("?utm_source=x", setup)), [getSetupPath(setup)]);
  }
});

test("incomplete, unknown and mismatched links stay on the homepage", () => {
  for (const search of [
    "",
    "?plan=claude-ultra",
    "?plan=nope&model=nope&effort=nope",
    "?plan=chatgpt-plus&model=claude-opus-5-5&effort=medium",
    "?plan=google-ai-pro&model=gemini-4-neon&effort=max",
  ]) {
    assert.deepEqual(findDestinations(search), [], search);
  }
});

test("every preview shows the current setup, the pick and any trade-off once", () => {
  for (const current of SETUPS) {
    const recommendation = recommend(CATALOG, current);
    const { cards } = getSetupPreview(current);
    const setups = cards.map(({ setup }) => setup);

    assert.ok(cards.length >= 2 && cards.length <= 3);
    assert.ok(setups.every((setup, index) => !includesSetup(setups.slice(0, index), setup)));
    assert.ok(isSameSetup(setups[0], current));
    assert.equal(cards[0].caption, "Current setup");

    const highlighted = cards.filter(({ tone }) => tone === "pick");
    assert.equal(highlighted.length, 1);
    assert.ok(isSameSetup(highlighted[0].setup, recommendation.pick ?? current));

    if (recommendation.kind === "stay" && recommendation.tradeOff) {
      assert.ok(includesSetup(setups, recommendation.tradeOff));
    }
    if (monthlyTasks(current) !== undefined) {
      assert.ok(setups.every((setup) => monthlyTasks(setup) !== undefined));
    }
  }
});
