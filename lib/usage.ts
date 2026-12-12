import { GENERATED_AT, POINTS_URL, USAGE_ROWS, type UsageRow } from "./real-api-pricing.ts";

export type UsageEstimate = {
  monthlyMTok: number;
  pricePerMTok: number;
  source: { label: string; url: string };
};

export type Usage = {
  main: UsageEstimate;
  low: UsageEstimate;
  high: UsageEstimate;
};

const MTOK_PER_YI = 100;
const FIRST_RANGE_DATE = "2026-09-01";
const MODELS_WITH_OTHER_LIMITS = ["claude-fable", "gemini-4-argon"];
const TRUSTED_CONFIDENCE = ["medium", "high"];
const MONTH_ONLY_LENGTH = "2026-01".length;

const AVERAGE_API_PRICES: Record<string, number> = {
  "claude-opus-5": 0.76625,
  "claude-opus-5.5": 0.419,
  "claude-sonnet-5.5": 0.2095,
  "gemini-3.6-flash": 0.19125,
  "gemini-3.8-flash": 0.1305,
  "gemini-4-neon": 0.381,
  "gpt-5.6-luna": 0.0304,
  "gpt-5.6-sol": 0.588,
  "gpt-6-astra": 1.47,
  "gpt-6-luna": 0.0147,
  "gpt-6-sol": 0.294,
  "gpt-6.1-sol": 0.197,
};

const isMonthOnly = (date: string) => date.length === MONTH_ONLY_LENGTH;

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: isMonthOnly(date) ? undefined : "numeric",
    timeZone: "UTC",
  }).format(new Date(date));

const toDay = (date: string) => (isMonthOnly(date) ? `${date}-01` : date);
const firstDay = ({ data_date }: UsageRow) => toDay(data_date.split("~")[0]);
const lastDay = ({ data_date }: UsageRow) => toDay(data_date.split("~").at(-1)!);

const formatDates = ({ data_date }: UsageRow) =>
  [...new Set(data_date.split("~"))].map(formatDate).join(" to ");

const averageApiPrice = ({ id, model }: UsageRow) => {
  const price = AVERAGE_API_PRICES[model];
  if (price === undefined) throw new Error(`Add an average API price for ${model} (${id})`);
  return price;
};

const toMTok = ({ monthly_yi }: UsageRow) => Math.round(monthly_yi * MTOK_PER_YI);

export const REAL_API_PRICING = {
  label: "Real API Pricing",
  url: "https://github.com/Fei-Craft/real-api-pricing",
  dataUrl: POINTS_URL,
  date: formatDate(GENERATED_AT),
};

export const monthlyApiValue = ({ monthlyMTok, pricePerMTok }: UsageEstimate) =>
  monthlyMTok * pricePerMTok;

const toEstimate = (row: UsageRow): UsageEstimate => ({
  monthlyMTok: toMTok(row),
  pricePerMTok: averageApiPrice(row),
  source: {
    label: `${REAL_API_PRICING.label}, ${row.model_display}, ${formatDates(row)}`,
    url: POINTS_URL,
  },
});

const sharesPlanLimit = ({ model }: UsageRow) =>
  !MODELS_WITH_OTHER_LIMITS.some((prefix) => model.startsWith(prefix));

const rowsForPlan = (rows: UsageRow[], planKey: string) =>
  rows.filter((row) => row.id.startsWith(`${planKey}::`) && sharesPlanLimit(row));

export const toModelId = (datasetModel: string) => datasetModel.replaceAll(".", "-");

const usageFromPlanRows = (rows: UsageRow[]): Usage | undefined => {
  const planRows = rows.map((row) => ({ row, estimate: toEstimate(row) }));
  const [newest] = planRows
    .filter(({ row }) => TRUSTED_CONFIDENCE.includes(row.confidence))
    .sort((a, b) => lastDay(b.row).localeCompare(lastDay(a.row)));
  if (!newest) return undefined;

  const { row: mainRow, estimate: main } = newest;
  const range = planRows
    .filter(({ row }) => row === mainRow || firstDay(row) >= FIRST_RANGE_DATE)
    .map(({ estimate }) => estimate)
    .sort((a, b) => monthlyApiValue(a) - monthlyApiValue(b));
  return { main, low: range[0], high: range.at(-1)! };
};

export const usageFromRows = (rows: UsageRow[], planKey: string) =>
  usageFromPlanRows(rowsForPlan(rows, planKey));

export const modelUsageFromRows = (rows: UsageRow[], planKey: string): Record<string, Usage> => {
  const planRows = rowsForPlan(rows, planKey);
  const datasetModels = [...new Set(planRows.map(({ model }) => model))];
  return Object.fromEntries(
    datasetModels.flatMap((datasetModel) => {
      const usage = usageFromPlanRows(planRows.filter(({ model }) => model === datasetModel));
      return usage ? [[toModelId(datasetModel), usage]] : [];
    }),
  );
};

export const planUsageFor = (planKey: string) => ({
  usage: usageFromRows(USAGE_ROWS, planKey),
  modelUsage: modelUsageFromRows(USAGE_ROWS, planKey),
});

export const usageFromDollarLimit = (
  dollarLimit: number,
  pricePerMTok: number,
  source: UsageEstimate["source"],
): Usage => {
  const main = { monthlyMTok: dollarLimit / pricePerMTok, pricePerMTok, source };
  return { main, low: main, high: main };
};
