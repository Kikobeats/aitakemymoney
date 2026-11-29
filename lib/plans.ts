import type { Lab } from "./models.ts";
import { usageFor, type Usage } from "./usage.ts";

type Source = { label: string; url: string };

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
    usage: usageFor("claude_pro", "Claude Pro"),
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
    usage: usageFor("claude_max_5x", "Claude Max"),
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
    usage: usageFor("claude_max_20x", "Claude Ultra"),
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
    usage: usageFor("chatgpt_plus", "ChatGPT Plus"),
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
    usage: usageFor("chatgpt_pro_10x", "ChatGPT Pro ($100)"),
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
    usage: usageFor("chatgpt_pro_20x", "ChatGPT Pro ($200)"),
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
    usage: usageFor("google_ai_pro_us", "Google AI Pro"),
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
    usage: usageFor("google_ai_ultra_5x_us", "Google AI Ultra ($100)"),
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
    usage: usageFor("google_ai_ultra_20x_us", "Google AI Ultra ($200)"),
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
