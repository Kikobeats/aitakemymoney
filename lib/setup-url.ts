import { EFFORTS, MODELS, type Effort, type Model } from "./models.ts";
import { PLANS, type Plan } from "./plans.ts";
import { closestRun, modelsInPlan, type Setup } from "./value.ts";

export const SETUP_PARAMS = ["plan", "model", "effort"] as const;

type SetupParam = (typeof SETUP_PARAMS)[number];
export type SetupIds = Record<SetupParam, string>;
type ReadableParams = { get: (name: string) => string | null };

const DEFAULT_IDS: SetupIds = {
  plan: "claude-ultra",
  model: "claude-opus-5-5",
  effort: "medium",
};

const isEffort = (value: string | null): value is Effort => EFFORTS.some((effort) => effort === value);

const findById = <Item extends { id: string }>(items: Item[], id: string | null) =>
  items.find((item) => item.id === id);

export const resolveSetup = (plan: Plan, preferredModel: Model, preferredEffort: Effort): Setup => {
  const models = modelsInPlan(MODELS, plan);
  const model = models.includes(preferredModel) ? preferredModel : models[0];
  return { plan, model, run: closestRun(model, preferredEffort) };
};

export const readSetup = (params: ReadableParams): Setup => {
  const plan = findById(PLANS, params.get("plan")) ?? findById(PLANS, DEFAULT_IDS.plan)!;
  const model = findById(MODELS, params.get("model")) ?? findById(MODELS, DEFAULT_IDS.model)!;
  const effort = params.get("effort");
  return resolveSetup(plan, model, isEffort(effort) ? effort : (DEFAULT_IDS.effort as Effort));
};

export const readSetupWithDefaults = (params: ReadableParams, defaultSearch: string) => {
  const defaults = new URLSearchParams(defaultSearch);
  return readSetup({ get: (name) => params.get(name) ?? defaults.get(name) });
};

export const DEFAULT_SETUP = readSetup(new URLSearchParams());

export const writeSetup = (search: string, { plan, model, run }: Setup) => {
  const params = new URLSearchParams(search);
  params.set("plan", plan.id);
  params.set("model", model.id);
  params.set("effort", run.effort);
  return `?${params}`;
};

export const pickSetupParams = (params: ReadableParams) => {
  const picked = new URLSearchParams();
  for (const name of SETUP_PARAMS) {
    const value = params.get(name);
    if (value) picked.set(name, value);
  }
  return picked.size > 0 ? `?${picked}` : "";
};
