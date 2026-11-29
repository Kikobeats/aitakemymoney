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
  warning?: string;
};

const MTOK_PER_YI = 100;
const FIRST_RANGE_DATE = "2026-09-01";
const MODELS_WITH_OTHER_LIMITS = ["claude-fable", "gemini-4-argon"];

const AVERAGE_API_PRICES: Record<string, number> = {
  "claude-opus-5": 0.76625,
  "claude-opus-5.5": 0.419,
  "gemini-3.8-flash": 0.1575,
  "gemini-4-neon": 0.495,
  "gpt-5.6-luna": 0.0304,
  "gpt-5.6-sol": 0.588,
  "gpt-6-astra": 1.47,
  "gpt-6-luna": 0.0147,
  "gpt-6-sol": 0.294,
  "gpt-6.1-sol": 0.197,
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

const firstDate = ({ data_date }: UsageRow) => data_date.split("~")[0];
const lastDate = ({ data_date }: UsageRow) => data_date.split("~").at(-1)!;

const formatDates = (row: UsageRow) =>
  [...new Set([firstDate(row), lastDate(row)])].map(formatDate).join(" to ");

export const REAL_API_PRICING = {
  label: "Real API Pricing",
  url: "https://github.com/Fei-Craft/real-api-pricing",
  dataUrl: POINTS_URL,
  date: formatDate(GENERATED_AT),
};

export const monthlyApiValue = ({ monthlyMTok, pricePerMTok }: UsageEstimate) =>
  monthlyMTok * pricePerMTok;

const toEstimate = (row: UsageRow): UsageEstimate => ({
  monthlyMTok: Math.round(row.monthly_yi * MTOK_PER_YI),
  pricePerMTok: AVERAGE_API_PRICES[row.model],
  source: {
    label: `${REAL_API_PRICING.label}, ${row.model_display}, ${formatDates(row)}`,
    url: POINTS_URL,
  },
});

const sharesPlanLimit = ({ model }: UsageRow) =>
  !MODELS_WITH_OTHER_LIMITS.some((prefix) => model.startsWith(prefix));

export const usageFromRows = (
  rows: UsageRow[],
  planKey: string,
  planLabel: string,
): Usage | undefined => {
  const planRows = rows.filter(
    (row) =>
      row.id.startsWith(`${planKey}::`) && sharesPlanLimit(row) && row.model in AVERAGE_API_PRICES,
  );
  const [mainRow] = planRows
    .filter(({ confidence }) => confidence !== "low")
    .sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
  if (!mainRow) return undefined;

  const main = toEstimate(mainRow);
  const range = planRows
    .filter((row) => row === mainRow || firstDate(row) >= FIRST_RANGE_DATE)
    .map((row) => (row === mainRow ? main : toEstimate(row)))
    .sort((a, b) => monthlyApiValue(a) - monthlyApiValue(b));
  const warning =
    mainRow.confidence === "high"
      ? undefined
      : `${REAL_API_PRICING.label} rates its ${planLabel} estimate ${mainRow.confidence} confidence. It's based on ${mainRow.model_display}, ${formatDates(mainRow)}.`;

  return { main, low: range[0], high: range.at(-1)!, warning };
};

export const usageFor = (planKey: string, planLabel: string) =>
  usageFromRows(USAGE_ROWS, planKey, planLabel);
