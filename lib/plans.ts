import { MODELS, type Lab } from "./models.ts";
import { planUsageFor, usageFromDollarLimit, type Usage } from "./usage.ts";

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
  modelUsage?: Record<string, Usage>;
  models?: string[];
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
export const OPENCODE_GO_CHECKED = "2026-12-12";
const OPENCODE_GO = { label: "Go limits", url: "https://opencode.ai/console/go" };
const OPENCODE_GO_WINDOWS = { label: "Go docs", url: "https://opencode.ai/docs/go/" };

const GO_DOLLAR_LIMITS = [
  { model: "claude-haiku-5-5", go: 15, plus: 60 },
  { model: "grok-4-7", go: 15, plus: 60 },
  { model: "kimi-k3-1-pro", go: 60, plus: 120 },
  { model: "qwen4-max", go: 15, plus: 60 },
  { model: "deepseek-v4-1-flash-1017", go: 100, plus: 200 },
  { model: "glm-5-3", go: 200, plus: 400 },
] as const;

const pricePerMTokOf = (modelId: string) => {
  const model = MODELS.find(({ id }) => id === modelId);
  if (!model) throw new Error(`OpenCode Go lists ${modelId}, which is not in MODELS`);
  return model.pricePerMTok;
};

const goPlan = (tier: "go" | "plus") => ({
  models: GO_DOLLAR_LIMITS.map(({ model }) => model),
  modelUsage: Object.fromEntries(
    GO_DOLLAR_LIMITS.map((limits) => [
      limits.model,
      usageFromDollarLimit(limits[tier], pricePerMTokOf(limits.model), OPENCODE_GO),
    ]),
  ),
});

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
    ...planUsageFor("claude_pro"),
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
    ...planUsageFor("claude_max_5x"),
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
    ...planUsageFor("claude_max_20x"),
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
    ...planUsageFor("chatgpt_plus"),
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
    ...planUsageFor("chatgpt_pro_10x"),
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
    ...planUsageFor("chatgpt_pro_20x"),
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
    ...planUsageFor("google_ai_pro_us"),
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
    ...planUsageFor("google_ai_ultra_5x_us"),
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
    ...planUsageFor("google_ai_ultra_20x_us"),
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
  {
    id: "opencode-go",
    lab: "OpenCode",
    name: "OpenCode Go",
    price: 10,
    allowance: "Open models plus a few closed ones, one shared allowance",
    shortWindow: "Every 5 hours, 20% of the monthly allowance",
    weeklyLimit: "Yes, 50% of the monthly allowance",
    sources: [OPENCODE_GO, OPENCODE_GO_WINDOWS],
    ...goPlan("go"),
  },
  {
    id: "opencode-go-plus",
    lab: "OpenCode",
    name: "OpenCode Go Plus",
    price: 40,
    allowance: "Same models as Go, with a larger allowance",
    shortWindow: "Every 5 hours, 20% of the monthly allowance",
    weeklyLimit: "Yes, 50% of the monthly allowance",
    sources: [OPENCODE_GO, OPENCODE_GO_WINDOWS],
    ...goPlan("plus"),
  },
];

export const MODELS_WITH_UNKNOWN_USAGE = new Set(["claude-fable-5-2", "gemini-4-argon"]);
