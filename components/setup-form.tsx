import { LabMark } from "@/components/lab-mark";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { planLabel } from "@/lib/format";
import { MODELS, type Effort, type Model } from "@/lib/models";
import { PLANS, type Plan } from "@/lib/plans";
import { modelsInPlan, type Setup } from "@/lib/value";

const LABS = [...new Set(PLANS.map(({ lab }) => lab))];
const PLAN_OPTIONS = PLANS.map((plan) => ({ value: plan.id, label: planLabel(plan) }));

type SetupFormProps = {
  current: Setup;
  onPlanChange: (plan: Plan) => void;
  onModelChange: (model: Model) => void;
  onEffortChange: (effort: Effort) => void;
};

export function SetupForm({
  current,
  onPlanChange,
  onModelChange,
  onEffortChange,
}: SetupFormProps) {
  const models = modelsInPlan(MODELS, current.plan);
  const modelOptions = models.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <div className="mb-10 flex flex-wrap items-center gap-x-4 gap-y-3 text-caption text-muted-foreground">
      <div className="flex w-full items-center gap-3 whitespace-nowrap sm:w-auto">
        <span id="plan-label">I pay for</span>
        <Select
          items={PLAN_OPTIONS}
          value={current.plan.id}
          onValueChange={(id) => onPlanChange(PLANS.find((plan) => plan.id === id)!)}
        >
          <SelectTrigger aria-labelledby="plan-label" className="min-w-48 flex-1 sm:flex-none bg-(--control) px-3 text-foreground shadow-[0_0_0_4px_rgb(25_154_245/0.2)] data-[size=default]:h-9 dark:bg-(--control) dark:hover:bg-accent">
            <LabMark lab={current.plan.lab} />
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="start">
            {LABS.map((lab) => (
              <SelectGroup key={lab}>
                <SelectLabel>{lab}</SelectLabel>
                {PLANS.filter((plan) => plan.lab === lab).map((plan) => (
                  <SelectItem
                    key={plan.id}
                    value={plan.id}
                    className="pointer-coarse:min-h-10"
                  >
                    <span className="flex items-center gap-2">
                      <LabMark lab={lab} />
                      {planLabel(plan)}
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex w-full items-center gap-3 whitespace-nowrap sm:w-auto">
        <span id="model-label">and use</span>
        <Select
          key={current.plan.id}
          items={modelOptions}
          value={current.model.id}
          onValueChange={(id) => onModelChange(models.find((model) => model.id === id)!)}
        >
          <SelectTrigger aria-labelledby="model-label" className="min-w-44 flex-1 sm:flex-none bg-(--control) px-3 text-foreground shadow-[0_0_0_4px_rgb(25_154_245/0.2)] data-[size=default]:h-9 dark:bg-(--control) dark:hover:bg-accent">
            <LabMark lab={current.model.lab} />
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="start">
            {models.map((model) => (
              <SelectItem key={model.id} value={model.id} className="pointer-coarse:min-h-10">
                <span className="flex items-center gap-2">
                  <LabMark lab={model.lab} />
                  {model.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex w-full items-center gap-3 whitespace-nowrap sm:w-auto">
        <span>at</span>
        <ToggleGroup
          aria-label="Effort"
          size="sm"
          spacing={1}
          className="flex-1 sm:flex-none rounded-lg! border border-input bg-(--control) p-0.5 text-(--text-soft) shadow-[0_0_0_4px_rgb(25_154_245/0.2)]"
          value={[current.run.effort]}
          onValueChange={([next]) => next && onEffortChange(next as Effort)}
        >
          {current.model.runs.map(({ effort }) => (
            <ToggleGroupItem
              key={effort}
              value={effort}
              className="flex-auto sm:flex-none rounded-md px-1.5 sm:px-2.5 aria-pressed:bg-(--pick-active) aria-pressed:font-semibold aria-pressed:text-(--pick-foreground)"
            >
              {effort}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}
