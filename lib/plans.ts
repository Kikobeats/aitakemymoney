import type { Lab } from "./models.ts";

type Source = { label: string; url: string };

export type UsageEstimate = { monthlyMTok: number; pricePerMTok: number; source: Source };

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
export const REAL_API_PRICING = {
  label: "Real API Pricing",
  url: "https://github.com/Fei-Craft/real-api-pricing",
  date: "November 25, 2026",
};
const REAL_API_PRICING_URL =
  "https://github.com/Fei-Craft/real-api-pricing/blob/cce3f28a1e022440964e0d2a51c2d38d38418331/data/adopted.csv";

const estimate = (
  monthlyMTok: number,
  pricePerMTok: number,
  data: string,
): UsageEstimate => ({
  monthlyMTok,
  pricePerMTok,
  source: { label: `Real API Pricing, ${data}`, url: REAL_API_PRICING_URL },
});

export const monthlyApiValue = ({ monthlyMTok, pricePerMTok }: UsageEstimate) =>
  monthlyMTok * pricePerMTok;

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
    usage: usage(estimate(3046, 0.419, "Claude Opus 5.5, September 22 to November 7, 2026"), {
      low: estimate(2881, 0.419, "Claude Opus 5.5, weeks of September 20 and 27, 2026"),
      high: estimate(2589, 0.76625, "Claude Opus 5, September 14 to 22, 2026"),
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
    usage: usage(estimate(18334, 0.419, "Claude Opus 5.5, September 29 to October 3, 2026"), {
      warning: "The Claude Max estimate comes from one unconfirmed screenshot.",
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
    usage: usage(estimate(31538, 0.419, "Claude Opus 5.5, September 22 to 27, 2026"), {
      low: estimate(16100, 0.76625, "Claude Opus 5, one measurement, after September 17, 2026"),
      high: estimate(32981, 0.419, "Claude Opus 5.5, based on a post on X, September 2026"),
      warning:
        "The Claude Ultra estimate combines one post on X with measurements from Claude Pro.",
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
    usage: usage(estimate(1516, 0.197, "GPT-6.1 Sol, November 9, 2026"), {
      low: estimate(4405, 0.0147, "GPT-6 Luna, replaced measurement, September 26, 2026"),
      high: estimate(300, 1.47, "GPT-6 Astra, highest measurement, September 2026"),
      warning:
        "The ChatGPT Plus estimate averages two small readings from one person, and is about 10% above the source's own dollar figure. Other measurements differ by up to 6.8x.",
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
    usage: usage(estimate(3812, 1.47, "GPT-6 Astra, September 7 to 21, 2026"), {
      low: estimate(2720, 1.47, "GPT-6 Astra, lowest measurement, September 2026"),
      high: estimate(9300, 1.47, "GPT-6 Astra, highest measurement, September 10, 2026"),
      warning:
        "The ChatGPT Pro ($200) estimate is for GPT-6 Astra in September, before GPT-6.2. Its measurements differ by up to 3.4x. Astra may use up the limit faster than its price suggests, so Sol could do more work than shown.",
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
    usage: usage(estimate(691, 0.495, "Gemini 4 Neon, November 20, 2026"), {
      high: estimate(3134, 0.1575, "Gemini 3.8 Flash, September 12 to 27, 2026"),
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
    usage: usage(estimate(4306, 0.495, "Gemini 4 Neon, November 23 to 25, 2026")),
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
    usage: usage(estimate(14155, 0.495, "Gemini 4 Neon, November 23 to 25, 2026"), {
      low: estimate(13090, 0.495, "Gemini 4 Neon, earlier reading, November 24, 2026"),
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

export const MODELS_WITH_UNKNOWN_USAGE = new Set(["claude-fable-5-2", "gemini-4-argon"]);
