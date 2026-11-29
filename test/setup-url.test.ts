import assert from "node:assert/strict";
import { test } from "node:test";

import { CATALOG } from "../lib/catalog.ts";
import { DEFAULT_SETUP, pickSetupParams, readSetup, writeSetup } from "../lib/setup-url.ts";
import { allSetups } from "../lib/value.ts";

const read = (search: string) => {
  const { plan, model, run } = readSetup(new URLSearchParams(search));
  return [plan.id, model.id, run.effort];
};

test("every setup survives being shared as a link", () => {
  for (const setup of allSetups(CATALOG)) {
    assert.deepEqual(readSetup(new URLSearchParams(writeSetup("", setup))), setup);
  }
});

test("missing or unknown values use the default setup", () => {
  const expected = ["claude-ultra", "claude-opus-5-5", "medium"];
  assert.deepEqual(read(""), expected);
  assert.deepEqual(read("?plan=nope&model=nope&effort=nope"), expected);
  assert.deepEqual(read("?plan=&model=&effort="), expected);
});

test("a model that isn't on the plan is replaced by one that is", () => {
  const { plan, model } = readSetup(
    new URLSearchParams("?plan=chatgpt-plus&model=claude-opus-5-5"),
  );
  assert.equal(plan.id, "chatgpt-plus");
  assert.equal(model.lab, plan.lab);
});

test("an effort the model doesn't have becomes the closest one", () => {
  assert.deepEqual(read("?plan=google-ai-pro&model=gemini-4-neon&effort=max"), [
    "google-ai-pro",
    "gemini-4-neon",
    "xhigh",
  ]);
});

test("changing the setup replaces its values and keeps other parameters", () => {
  assert.equal(
    writeSetup("?utm_source=x&plan=grok-ultra", DEFAULT_SETUP),
    "?utm_source=x&plan=claude-ultra&model=claude-opus-5-5&effort=medium",
  );
});

test("menu links only carry the setup", () => {
  assert.equal(
    pickSetupParams(new URLSearchParams("?utm_source=x&effort=max&plan=claude-pro")),
    "?plan=claude-pro&effort=max",
  );
  assert.equal(pickSetupParams(new URLSearchParams("?utm_source=x")), "");
});
