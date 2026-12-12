export const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

export type Effort = (typeof EFFORTS)[number];
export type Lab =
  | "Anthropic"
  | "Google"
  | "OpenAI"
  | "xAI"
  | "Kimi"
  | "Alibaba"
  | "DeepSeek"
  | "Z AI"
  | "OpenCode";

export type Run = {
  effort: Effort;
  score: number;
  codingAccuracy: number;
  costPerTask: number;
  minutesPerTask: number;
};

export type Model = {
  id: string;
  name: string;
  lab: Lab;
  released: string;
  inputPrice: number;
  outputPrice: number;
  pricePerMTok: number;
  runs: Run[];
};

export const LEVELS = [
  { name: "High-end", minInputPrice: 3 },
  { name: "Mid-range", minInputPrice: 1.5 },
  { name: "Small", minInputPrice: 0 },
] as const;

export type Level = (typeof LEVELS)[number]["name"];

export const modelLevel = ({ inputPrice }: Pick<Model, "inputPrice">): Level =>
  LEVELS.find(({ minInputPrice }) => inputPrice >= minInputPrice)!.name;

export const SNAPSHOT = {
  date: "2026-11-29",
  index: "Artificial Analysis Intelligence Index v5.0.2",
  url: "https://artificialanalysis.ai/leaderboards/models",
};

export const MODELS: Model[] = [
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    lab: "Anthropic",
    released: "2026-09-22",
    inputPrice: 4,
    outputPrice: 20,
    pricePerMTok: 0.419,
    runs: [
      { effort: "low", score: 34.75, codingAccuracy: 15.84, costPerTask: 0.9755, minutesPerTask: 2.9 },
      { effort: "medium", score: 48.26, codingAccuracy: 33.08, costPerTask: 2.4511, minutesPerTask: 6.9 },
      { effort: "high", score: 51.79, codingAccuracy: 35.93, costPerTask: 3.4647, minutesPerTask: 9.2 },
      { effort: "xhigh", score: 57.52, codingAccuracy: 44.23, costPerTask: 6.0472, minutesPerTask: 15.6 },
      { effort: "max", score: 59.12, codingAccuracy: 46.9, costPerTask: 10.0364, minutesPerTask: 24.7 },
    ],
  },
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    lab: "Anthropic",
    released: "2026-11-09",
    inputPrice: 8,
    outputPrice: 40,
    pricePerMTok: 0.644,
    runs: [
      { effort: "low", score: 53.89, codingAccuracy: 38.44, costPerTask: 3.0972, minutesPerTask: 5.4 },
      { effort: "medium", score: 56.32, codingAccuracy: 41.3, costPerTask: 3.8026, minutesPerTask: 6.6 },
      { effort: "high", score: 61.87, codingAccuracy: 49.13, costPerTask: 9.0784, minutesPerTask: 14.8 },
      { effort: "xhigh", score: 62.22, codingAccuracy: 47.58, costPerTask: 14.8286, minutesPerTask: 24.1 },
      { effort: "max", score: 64.77, codingAccuracy: 48.76, costPerTask: 26.5386, minutesPerTask: 40.6 },
    ],
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    lab: "Anthropic",
    released: "2026-09-28",
    inputPrice: 2,
    outputPrice: 10,
    pricePerMTok: 0.2095,
    runs: [
      { effort: "low", score: 25.6, codingAccuracy: 7.13, costPerTask: 0.5113, minutesPerTask: 2.6 },
      { effort: "medium", score: 30.87, codingAccuracy: 10.97, costPerTask: 0.7807, minutesPerTask: 3.7 },
      { effort: "high", score: 41.48, codingAccuracy: 25.53, costPerTask: 1.6361, minutesPerTask: 7.0 },
      { effort: "xhigh", score: 49.87, codingAccuracy: 35.65, costPerTask: 4.092, minutesPerTask: 14.1 },
      { effort: "max", score: 54.73, codingAccuracy: 41.94, costPerTask: 10.0206, minutesPerTask: 30.9 },
    ],
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    lab: "Anthropic",
    released: "2026-10-07",
    inputPrice: 0.1,
    outputPrice: 0.5,
    pricePerMTok: 0.021455,
    runs: [
      { effort: "low", score: 18.62, codingAccuracy: 8.04, costPerTask: 0.0438, minutesPerTask: 2.2 },
      { effort: "medium", score: 24.6, codingAccuracy: 16.09, costPerTask: 0.0918, minutesPerTask: 4.0 },
      { effort: "high", score: 29.98, codingAccuracy: 23.2, costPerTask: 0.1586, minutesPerTask: 6.5 },
      { effort: "xhigh", score: 34.59, codingAccuracy: 29.93, costPerTask: 0.2484, minutesPerTask: 9.8 },
      { effort: "max", score: 36.54, codingAccuracy: 34.93, costPerTask: 0.411, minutesPerTask: 15.2 },
    ],
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    lab: "Google",
    released: "2026-11-18",
    inputPrice: 3,
    outputPrice: 15,
    pricePerMTok: 0.381,
    runs: [
      { effort: "low", score: 44.08, codingAccuracy: 26.95, costPerTask: 0.8819, minutesPerTask: 3.8 },
      { effort: "medium", score: 54.91, codingAccuracy: 36.93, costPerTask: 1.9046, minutesPerTask: 8.8 },
      { effort: "high", score: 59.82, codingAccuracy: 43.28, costPerTask: 3.7427, minutesPerTask: 15.5 },
      { effort: "xhigh", score: 61.55, codingAccuracy: 44.41, costPerTask: 6.4448, minutesPerTask: 25.1 },
    ],
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    lab: "Google",
    released: "2026-10-28",
    inputPrice: 4,
    outputPrice: 20,
    pricePerMTok: 0.508,
    runs: [
      { effort: "low", score: 54.17, codingAccuracy: 29.62, costPerTask: 7.1866, minutesPerTask: 28.8 },
      { effort: "medium", score: 58.36, codingAccuracy: 39.45, costPerTask: 6.5858, minutesPerTask: 28.3 },
      { effort: "high", score: 60.13, codingAccuracy: 40.56, costPerTask: 7.7555, minutesPerTask: 37.6 },
    ],
  },
  {
    id: "gemini-4-argon",
    name: "Gemini 4 Argon",
    lab: "Google",
    released: "2026-09-30",
    inputPrice: 4,
    outputPrice: 20,
    pricePerMTok: 0.508,
    runs: [
      { effort: "medium", score: 47.71, codingAccuracy: 25.02, costPerTask: 8.6292, minutesPerTask: 24.3 },
      { effort: "high", score: 50.51, codingAccuracy: 25.71, costPerTask: 7.0616, minutesPerTask: 25.2 },
    ],
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    lab: "Google",
    released: "2026-11-12",
    inputPrice: 1.5,
    outputPrice: 7.5,
    pricePerMTok: 0.1905,
    runs: [
      { effort: "low", score: 26.89, codingAccuracy: 9.29, costPerTask: 0.3674, minutesPerTask: 1.5 },
      { effort: "medium", score: 41.13, codingAccuracy: 31.52, costPerTask: 0.798, minutesPerTask: 4.1 },
      { effort: "high", score: 50.99, codingAccuracy: 36.33, costPerTask: 1.8733, minutesPerTask: 8.1 },
      { effort: "xhigh", score: 54.07, codingAccuracy: 38.96, costPerTask: 3.1602, minutesPerTask: 14.5 },
    ],
  },
  {
    id: "gpt-6-2-astra",
    name: "GPT-6.2 Astra",
    lab: "OpenAI",
    released: "2026-11-17",
    inputPrice: 8,
    outputPrice: 40,
    pricePerMTok: 0.788,
    runs: [
      { effort: "low", score: 45.65, codingAccuracy: 32.66, costPerTask: 0.6617, minutesPerTask: 2.3 },
      { effort: "medium", score: 57.05, codingAccuracy: 46.56, costPerTask: 1.6177, minutesPerTask: 5.6 },
      { effort: "high", score: 60.29, codingAccuracy: 47.13, costPerTask: 2.0739, minutesPerTask: 7.4 },
      { effort: "xhigh", score: 61.76, codingAccuracy: 48.95, costPerTask: 2.5211, minutesPerTask: 9.1 },
      { effort: "max", score: 62.19, codingAccuracy: 45.38, costPerTask: 3.9979, minutesPerTask: 17.0 },
    ],
  },
  {
    id: "gpt-6-2-sol",
    name: "GPT-6.2 Sol",
    lab: "OpenAI",
    released: "2026-11-17",
    inputPrice: 2,
    outputPrice: 10,
    pricePerMTok: 0.197,
    runs: [
      { effort: "low", score: 40.55, codingAccuracy: 31.37, costPerTask: 0.1836, minutesPerTask: 1.8 },
      { effort: "medium", score: 52.43, codingAccuracy: 41.4, costPerTask: 0.4061, minutesPerTask: 3.9 },
      { effort: "high", score: 54.84, codingAccuracy: 40.22, costPerTask: 0.5636, minutesPerTask: 5.8 },
      { effort: "xhigh", score: 55.63, codingAccuracy: 42.75, costPerTask: 0.648, minutesPerTask: 6.7 },
      { effort: "max", score: 57.26, codingAccuracy: 44.38, costPerTask: 1.0144, minutesPerTask: 10.8 },
    ],
  },
  {
    id: "gpt-6-1-terra",
    name: "GPT-6.1 Terra",
    lab: "OpenAI",
    released: "2026-10-26",
    inputPrice: 1,
    outputPrice: 5,
    pricePerMTok: 0.0985,
    runs: [
      { effort: "low", score: 29.42, codingAccuracy: 24.49, costPerTask: 0.0713, minutesPerTask: 1.3 },
      { effort: "medium", score: 38.11, codingAccuracy: 34.54, costPerTask: 0.1688, minutesPerTask: 3.0 },
      { effort: "high", score: 42.54, codingAccuracy: 37.46, costPerTask: 0.2593, minutesPerTask: 4.5 },
      { effort: "xhigh", score: 45.25, codingAccuracy: 36.86, costPerTask: 0.4007, minutesPerTask: 6.8 },
      { effort: "max", score: 51.39, codingAccuracy: 42.08, costPerTask: 0.9611, minutesPerTask: 15.7 },
    ],
  },
  {
    id: "grok-4-7",
    name: "Grok 4.7",
    lab: "xAI",
    released: "2026-09-21",
    inputPrice: 2,
    outputPrice: 6,
    pricePerMTok: 0.565,
    runs: [
      { effort: "low", score: 31.13, codingAccuracy: 21.82, costPerTask: 2.9222, minutesPerTask: 10.1 },
      { effort: "high", score: 35.18, codingAccuracy: 27.54, costPerTask: 6.1836, minutesPerTask: 19.5 },
      { effort: "xhigh", score: 35.37, codingAccuracy: 28.88, costPerTask: 7.7715, minutesPerTask: 23.2 },
    ],
  },
  {
    id: "kimi-k3-1-pro",
    name: "Kimi K3.1 Pro",
    lab: "Kimi",
    released: "2026-10-23",
    inputPrice: 2,
    outputPrice: 10,
    pricePerMTok: 0.294,
    runs: [
      { effort: "max", score: 46.55, codingAccuracy: 25.45, costPerTask: 3.6812, minutesPerTask: 34.45 },
    ],
  },
  {
    id: "qwen4-max",
    name: "Qwen4 Max",
    lab: "Alibaba",
    released: "2026-11-16",
    inputPrice: 1.5,
    outputPrice: 4.5,
    pricePerMTok: 0.13275,
    runs: [
      { effort: "xhigh", score: 42.79, codingAccuracy: 26.45, costPerTask: 3.2681, minutesPerTask: 21.03 },
    ],
  },
  {
    id: "deepseek-v4-1-flash-1017",
    name: "DeepSeek V4.1 Flash",
    lab: "DeepSeek",
    released: "2026-10-17",
    inputPrice: 0.3,
    outputPrice: 1.2,
    pricePerMTok: 0.01932,
    runs: [
      { effort: "max", score: 32.4, codingAccuracy: 28.24, costPerTask: 0.6021, minutesPerTask: 13.9 },
    ],
  },
  {
    id: "glm-5-3",
    name: "GLM-5.3",
    lab: "Z AI",
    released: "2026-08-18",
    inputPrice: 1.4,
    outputPrice: 4.4,
    pricePerMTok: 0.3092,
    runs: [
      { effort: "max", score: 31.55, codingAccuracy: 21.59, costPerTask: 5.0093, minutesPerTask: 24.83 },
    ],
  },
];
