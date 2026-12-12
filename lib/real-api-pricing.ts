export type UsageRow = {
  id: string;
  model: string;
  model_display: string;
  monthly_yi: number;
  confidence: string;
  data_date: string;
};

export const POINTS_URL = "https://real-api-pricing.vercel.app/data/points.json";

export const GENERATED_AT = "2026-12-08";

export const USAGE_ROWS: UsageRow[] = [
  {
    "id": "chatgpt_plus::gpt-5.6-sol",
    "model": "gpt-5.6-sol",
    "model_display": "GPT 5.6 Sol",
    "monthly_yi": 6.16,
    "confidence": "medium",
    "data_date": "2026-07-30"
  },
  {
    "id": "chatgpt_pro_20x::gpt-5.6-sol",
    "model": "gpt-5.6-sol",
    "model_display": "GPT 5.6 Sol",
    "monthly_yi": 129.02,
    "confidence": "high",
    "data_date": "2026-06-10~2026-09-06"
  },
  {
    "id": "chatgpt_plus::gpt-5.6-luna",
    "model": "gpt-5.6-luna",
    "model_display": "GPT 5.6 Luna",
    "monthly_yi": 70.58,
    "confidence": "high",
    "data_date": "2026-09-08"
  },
  {
    "id": "chatgpt_plus::gpt-6-astra",
    "model": "gpt-6-astra",
    "model_display": "GPT-6 Astra",
    "monthly_yi": 1.59,
    "confidence": "high",
    "data_date": "2026-09-11"
  },
  {
    "id": "chatgpt_plus::gpt-6-sol",
    "model": "gpt-6-sol",
    "model_display": "GPT-6 Sol",
    "monthly_yi": 11,
    "confidence": "high",
    "data_date": "2026-09-24"
  },
  {
    "id": "chatgpt_plus::gpt-6-luna",
    "model": "gpt-6-luna",
    "model_display": "GPT-6 Luna",
    "monthly_yi": 92.03,
    "confidence": "high",
    "data_date": "2026-09-27~2026-09-28"
  },
  {
    "id": "chatgpt_plus::gpt-6.1-sol",
    "model": "gpt-6.1-sol",
    "model_display": "GPT-6.1 Sol",
    "monthly_yi": 15.16,
    "confidence": "high",
    "data_date": "2026-11-09"
  },
  {
    "id": "chatgpt_pro_20x::gpt-6-astra",
    "model": "gpt-6-astra",
    "model_display": "GPT-6 Astra",
    "monthly_yi": 38.12,
    "confidence": "medium",
    "data_date": "2026-09-07~2026-09-21"
  },
  {
    "id": "google_ai_pro_us::gemini-3.8-flash",
    "model": "gemini-3.8-flash",
    "model_display": "Gemini 3.8 Flash",
    "monthly_yi": 37.83,
    "confidence": "high",
    "data_date": "2026-09-12~2026-09-27"
  },
  {
    "id": "google_ai_pro_us::gemini-3.6-flash",
    "model": "gemini-3.6-flash",
    "model_display": "Gemini 3.6 Flash",
    "monthly_yi": 24.89,
    "confidence": "medium",
    "data_date": "2026-09-13~2026-09-27"
  },
  {
    "id": "google_ai_pro_us::gemini-4-argon",
    "model": "gemini-4-argon",
    "model_display": "Gemini 4 Argon",
    "monthly_yi": 1.11,
    "confidence": "low",
    "data_date": "2026-10-16"
  },
  {
    "id": "google_ai_pro_us::gemini-4-neon",
    "model": "gemini-4-neon",
    "model_display": "Gemini 4 Neon",
    "monthly_yi": 9.23,
    "confidence": "medium",
    "data_date": "2026-11-20~2026-12-03"
  },
  {
    "id": "google_ai_ultra_5x_us::gemini-4-neon",
    "model": "gemini-4-neon",
    "model_display": "Gemini 4 Neon",
    "monthly_yi": 56.29,
    "confidence": "high",
    "data_date": "2026-11-23~2026-12-05"
  },
  {
    "id": "google_ai_ultra_20x_us::gemini-4-neon",
    "model": "gemini-4-neon",
    "model_display": "Gemini 4 Neon",
    "monthly_yi": 183.91,
    "confidence": "medium",
    "data_date": "2026-11-23~2026-11-25"
  },
  {
    "id": "claude_pro::claude-opus-5",
    "model": "claude-opus-5",
    "model_display": "Claude Opus 5",
    "monthly_yi": 25.89,
    "confidence": "high",
    "data_date": "2026-09-14~2026-09-22"
  },
  {
    "id": "claude_max_20x::claude-opus-5",
    "model": "claude-opus-5",
    "model_display": "Claude Opus 5",
    "monthly_yi": 157,
    "confidence": "medium",
    "data_date": "2026-08"
  },
  {
    "id": "claude_max_20x::claude-fable-5.1",
    "model": "claude-fable-5.1",
    "model_display": "Claude Fable 5.1",
    "monthly_yi": 17.28,
    "confidence": "medium",
    "data_date": "2026-09-04~2026-09-05"
  },
  {
    "id": "claude_max_20x::claude-opus-5.5",
    "model": "claude-opus-5.5",
    "model_display": "Claude Opus 5.5",
    "monthly_yi": 315.38,
    "confidence": "medium",
    "data_date": "2026-09-22~2026-09-27"
  },
  {
    "id": "claude_max_5x::claude-opus-5.5",
    "model": "claude-opus-5.5",
    "model_display": "Claude Opus 5.5",
    "monthly_yi": 183.34,
    "confidence": "medium",
    "data_date": "2026-09-29~2026-10-03"
  },
  {
    "id": "claude_pro::claude-opus-5.5",
    "model": "claude-opus-5.5",
    "model_display": "Claude Opus 5.5",
    "monthly_yi": 30.46,
    "confidence": "high",
    "data_date": "2026-09-22~2026-11-07"
  },
  {
    "id": "claude_pro::claude-sonnet-5.5",
    "model": "claude-sonnet-5.5",
    "model_display": "Claude Sonnet 5.5",
    "monthly_yi": 38.26,
    "confidence": "medium",
    "data_date": "2026-12-06~2026-12-08"
  }
];
