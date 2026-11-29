import { CATALOG } from "./catalog.ts";
import { MODELS } from "./models.ts";
import { PLANS } from "./plans.ts";
import { readSetup, type SetupIds } from "./setup-url.ts";
import { allSetups, isSameSetup, modelsInPlan, type Setup } from "./value.ts";

export const getSetupIds = ({ plan, model, run }: Setup): SetupIds => ({
  plan: plan.id,
  model: model.id,
  effort: run.effort,
});

export const SETUP_IDS = allSetups(CATALOG).map(getSetupIds);

export const findSetup = (ids: SetupIds) => {
  const setup = readSetup(new URLSearchParams(ids));
  const { plan, model, effort } = getSetupIds(setup);
  return plan === ids.plan && model === ids.model && effort === ids.effort ? setup : undefined;
};

export const getSetupPath = (setup: Setup) => {
  const { plan, model, effort } = getSetupIds(setup);
  return `/setup/${plan}/${model}/${effort}`;
};

const matchQuery = (key: keyof SetupIds, value: string) => ({ type: "query" as const, key, value });

export const SETUP_REWRITES = PLANS.flatMap((plan) =>
  modelsInPlan(MODELS, plan).map((model) => ({
    source: "/",
    has: [
      matchQuery("plan", plan.id),
      matchQuery("model", model.id),
      matchQuery("effort", `(?<effort>${model.runs.map(({ effort }) => effort).join("|")})`),
    ],
    destination: `/setup/${plan.id}/${model.id}/:effort`,
  })),
);

export const includesSetup = (setups: Setup[], setup: Setup) =>
  setups.some((other) => isSameSetup(other, setup));
