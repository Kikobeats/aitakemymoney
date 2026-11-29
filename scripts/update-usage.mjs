import { writeFile } from "node:fs/promises";

const POINTS_URL = "https://real-api-pricing.vercel.app/data/points.json";
const OUTPUT = new URL("../lib/real-api-pricing.ts", import.meta.url);
const PLAN_KEYS = new Set([
  "claude_pro",
  "claude_max_5x",
  "claude_max_20x",
  "chatgpt_plus",
  "chatgpt_pro_10x",
  "chatgpt_pro_20x",
  "google_ai_pro_us",
  "google_ai_ultra_5x_us",
  "google_ai_ultra_20x_us",
]);

const response = await fetch(POINTS_URL);
if (!response.ok) throw new Error(`${POINTS_URL} returned ${response.status}`);
const { generatedAt, points } = await response.json();

const rows = points
  .filter(
    ({ id, billing, data_date_kind }) =>
      billing === "subscription" &&
      data_date_kind === "sample" &&
      PLAN_KEYS.has(id.split("::")[0]),
  )
  .map(({ id, model, model_display, monthly_yi, confidence, data_date }) => ({
    id,
    model,
    model_display,
    monthly_yi,
    confidence,
    data_date,
  }));

const missing = rows.filter((row) => Object.values(row).some((value) => value == null));
if (rows.length === 0 || missing.length > 0) {
  throw new Error(`Unexpected data: ${rows.length} rows, missing values in ${JSON.stringify(missing)}`);
}

await writeFile(
  OUTPUT,
  `export type UsageRow = {
  id: string;
  model: string;
  model_display: string;
  monthly_yi: number;
  confidence: string;
  data_date: string;
};

export const POINTS_URL = ${JSON.stringify(POINTS_URL)};

export const GENERATED_AT = ${JSON.stringify(generatedAt)};

export const USAGE_ROWS: UsageRow[] = ${JSON.stringify(rows, null, 2)};
`,
);
console.log(`Saved ${rows.length} rows from ${generatedAt}`);
