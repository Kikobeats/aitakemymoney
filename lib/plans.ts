import type { Lab } from "./models.ts";

type Source = { label: string; url: string };

export type UsageEstimate = { monthlyApiValue: number; source: Source };

export type Usage = {
  main: UsageEstimate;
  low: UsageEstimate;
  high: UsageEstimate;
  warning?: string;
};

export type Plan = {
  id: string;
  lab: Lab;
  name: string;
  price: number;
  allowance: string;
  shortWindow: string;
  weeklyLimit: string;
  sources: Source[];
  usage?: Usage;
  excludedModels?: string[];
};

const CLAUDE = { label: "Claude pricing", url: "https://claude.com/pricing" };
const CODEX = { label: "Codex pricing", url: "https://developers.openai.com/codex/pricing" };
const CHATGPT_PRO = {
  label: "Pro plan comparison",
  url: "https://help.openai.com/en/articles/9793128-about-chatgpt-pro-plans",
};
const GOOGLE_ALLOWANCES = {
  label: "Prices and allowances (May 19, 2026)",
  url: "https://antigravity.google/blog/changes-to-antigravity-plans",
};
const GOOGLE_WINDOWS = {
  label: "Limit windows",
  url: "https://antigravity.google/docs/plans",
};
const LIMITDEX = {
  label: "LimitDex (third party)",
  url: "https://limitdex.com/ai-coding-plans-100-vs-200-dollars",
};
const WOKEY = {
  label: "Wokey, November 16 to 23, 2026",
  url: "https://wokey.ai/coding-plan-comparison",
};
const WOKEY_LOWER_QUARTILE = {
  label: "Wokey, bottom of the middle 50% of accounts, November 16 to 23, 2026",
  url: "https://wokey.ai/coding-plan-comparison",
};
const WOKEY_PREVIOUS_WEEK = {
  label: "Wokey, November 9 to 16, 2026",
  url: "https://wokey.ai/codex-usage-limits",
};
const benchLeader = (model: string, dataDate: string) => ({
  label: `BenchLeader, ${model}, data from ${dataDate}`,
  url: "https://www.benchleader.com/coding-plans",
});

const estimate = (monthlyApiValue: number, source: Source): UsageEstimate => ({
  monthlyApiValue,
  source,
});

const usage = (
  main: UsageEstimate,
  { low = main, high = main, warning }: Partial<Omit<Usage, "main">> = {},
): Usage => ({ main, low, high, warning });

export const PLANS: Plan[] = [
  {
    id: "claude-pro",
    lab: "Anthropic",
    name: "Claude Pro",
    price: 20,
    allowance: "Base plan. Fable costs extra",
    shortWindow: "Every 5 hours",
    weeklyLimit: "Yes",
    sources: [CLAUDE],
    usage: usage(estimate(707, WOKEY), {
      low: estimate(680, WOKEY_LOWER_QUARTILE),
      high: estimate(1203, benchLeader("Claude Sonnet 5.5", "September 27, 2026")),
    }),
    excludedModels: ["claude-fable-5-2"],
  },
  {
    id: "claude-max",
    lab: "Anthropic",
    name: "Claude Max",
    price: 100,
    allowance: "5x Claude Pro, plus $100 in API credits a month",
    shortWindow: "Every 5 hours",
    weeklyLimit: "Yes, Fable can use up to half",
    sources: [CLAUDE],
    usage: usage(estimate(3657, WOKEY), {
      low: estimate(3436, WOKEY_LOWER_QUARTILE),
      high: estimate(7224, benchLeader("Claude Opus 5.5", "October 3, 2026")),
    }),
  },
  {
    id: "claude-ultra",
    lab: "Anthropic",
    name: "Claude Ultra",
    price: 200,
    allowance: "10x Claude Pro weekly, plus $200 in API credits a month",
    shortWindow: "None if verified",
    weeklyLimit: "Yes, Fable can use up to half",
    sources: [CLAUDE],
    usage: usage(estimate(6801, WOKEY), {
      low: estimate(6275, WOKEY_LOWER_QUARTILE),
      high: estimate(12426, benchLeader("Claude Opus 5.5", "September 27, 2026")),
    }),
  },
  {
    id: "chatgpt-plus",
    lab: "OpenAI",
    name: "ChatGPT Plus",
    price: 20,
    allowance: "About 17 to 180 GPT-6.2 Sol messages every 5 hours",
    shortWindow: "Every 5 hours",
    weeklyLimit: "May apply",
    sources: [CODEX],
    usage: usage(estimate(191, WOKEY), {
      low: estimate(65, WOKEY_LOWER_QUARTILE),
      high: estimate(323, benchLeader("GPT-6 Sol", "September 24, 2026")),
      warning: "The ChatGPT Plus estimate comes from only 5 accounts, and their measured limits varied a lot.",
    }),
  },
  {
    id: "chatgpt-pro-100",
    lab: "OpenAI",
    name: "ChatGPT Pro",
    price: 100,
    allowance: "Amount not published",
    shortWindow: "None for now",
    weeklyLimit: "Yes, size not published",
    sources: [CODEX, CHATGPT_PRO],
  },
  {
    id: "chatgpt-pro-200",
    lab: "OpenAI",
    name: "ChatGPT Pro",
    price: 200,
    allowance: "More than Pro $100, amount not published",
    shortWindow: "None for now",
    weeklyLimit: "Yes, size not published",
    sources: [CODEX, CHATGPT_PRO],
    usage: usage(estimate(4745, WOKEY), {
      low: estimate(3189, WOKEY_PREVIOUS_WEEK),
      high: estimate(5604, benchLeader("GPT-6 Astra on a former plan", "September 21, 2026")),
      warning:
        "The ChatGPT Pro ($200) estimate comes from 14 accounts and rose 49% in a week. Wokey says that's within sampling error.",
    }),
  },
  {
    id: "google-ai-pro",
    lab: "Google",
    name: "Google AI Pro",
    price: 20,
    allowance: "Base plan, for Gemini models in Antigravity",
    shortWindow: "Every 5 hours",
    weeklyLimit: "Yes",
    sources: [GOOGLE_ALLOWANCES, GOOGLE_WINDOWS],
    usage: usage(estimate(204, benchLeader("Gemini 4 Neon", "November 20, 2026")), {
      low: estimate(17, benchLeader("Gemini 4 Argon", "October 16, 2026")),
      high: estimate(346, benchLeader("Gemini 3.8 Flash", "September 27, 2026")),
    }),
  },
  {
    id: "google-ai-ultra-100",
    lab: "Google",
    name: "Google AI Ultra",
    price: 100,
    allowance: "5x Google AI Pro, for Gemini models in Antigravity",
    shortWindow: "Every 5 hours",
    weeklyLimit: "Yes",
    sources: [GOOGLE_ALLOWANCES, GOOGLE_WINDOWS],
    usage: usage(estimate(1272, benchLeader("Gemini 4 Neon", "November 25, 2026")), {
      high: estimate(1728, benchLeader("Gemini 3.8 Flash", "September 27, 2026")),
    }),
  },
  {
    id: "google-ai-ultra-200",
    lab: "Google",
    name: "Google AI Ultra",
    price: 200,
    allowance: "20x Google AI Pro, for Gemini models in Antigravity",
    shortWindow: "Every 5 hours",
    weeklyLimit: "Yes",
    sources: [GOOGLE_ALLOWANCES, GOOGLE_WINDOWS],
    usage: usage(estimate(4183, benchLeader("Gemini 4 Neon", "November 25, 2026")), {
      high: estimate(6910, benchLeader("Gemini 3.8 Flash", "September 27, 2026")),
    }),
  },
  {
    id: "grok-super",
    lab: "xAI",
    name: "Grok Super",
    price: 100,
    allowance: "15x Grok Plus",
    shortWindow: "Not verified",
    weeklyLimit: "Not verified",
    sources: [LIMITDEX],
  },
  {
    id: "grok-ultra",
    lab: "xAI",
    name: "Grok Ultra",
    price: 200,
    allowance: "50x Grok Plus",
    shortWindow: "Not verified",
    weeklyLimit: "Not verified",
    sources: [LIMITDEX],
  },
];

export const MODELS_WITH_UNKNOWN_USAGE = new Set(["claude-fable-5-2"]);
