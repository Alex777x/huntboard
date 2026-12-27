export type AIProviderName = "openai" | "gemini" | "anthropic";

export type AIModelTier = "flagship" | "balanced" | "fast" | "reasoning";

export interface AIModelOption {
  id: string;
  name: string;
  provider: AIProviderName;
  description?: string;
  tier?: AIModelTier;
  contextWindow?: string;
  isLatest?: boolean;
}

export const CURATED_MODELS_VERSION = "2026-12";

export const DEFAULT_AI_MODELS: Record<AIProviderName, string> = {
  openai: "gpt-6.2-sol",
  gemini: "gemini-3.8-flash",
  anthropic: "claude-sonnet-5-6",
};

export const LATEST_CURATED_MODELS: Record<AIProviderName, AIModelOption[]> = {
  openai: [
    {
      id: "gpt-6.3-astra",
      name: "GPT-6.3 Astra",
      provider: "openai",
      tier: "flagship",
      contextWindow: "1M",
      description: "Flagship reasoning, architecture, and complex CV tailoring",
      isLatest: true,
    },
    {
      id: "gpt-6.2-sol",
      name: "GPT-6.2 Sol",
      provider: "openai",
      tier: "balanced",
      contextWindow: "1M",
      description: "Everyday workhorse balancing quality, speed, and cost",
      isLatest: true,
    },
    {
      id: "gpt-6-luna",
      name: "GPT-6 Luna",
      provider: "openai",
      tier: "fast",
      contextWindow: "1M",
      description: "High-efficiency model for extraction and bulk formatting",
      isLatest: true,
    },
    {
      id: "gpt-6.1-terra",
      name: "GPT-6.1 Terra",
      provider: "openai",
      tier: "reasoning",
      contextWindow: "1M",
      description: "Document parsing, structured critique, and technical review",
    },
  ],
  gemini: [
    {
      id: "gemini-4-neon",
      name: "Gemini 4 Neon",
      provider: "gemini",
      tier: "flagship",
      contextWindow: "2M",
      description: "Frontier multimodal reasoning for demanding career workflows",
      isLatest: true,
    },
    {
      id: "gemini-4-carbon",
      name: "Gemini 4 Carbon",
      provider: "gemini",
      tier: "balanced",
      contextWindow: "2M",
      description: "Balanced long-context synthesis across full CV histories",
      isLatest: true,
    },
    {
      id: "gemini-3.8-flash",
      name: "Gemini 3.8 Flash",
      provider: "gemini",
      tier: "fast",
      contextWindow: "1M",
      description: "Low-latency GA workhorse for ATS checks and rewrites",
      isLatest: true,
    },
    {
      id: "gemini-3.1-pro-preview",
      name: "Gemini 3.1 Pro",
      provider: "gemini",
      tier: "reasoning",
      contextWindow: "2M",
      description: "Deep analytical reasoning and multi-document comparisons",
    },
  ],
  anthropic: [
    {
      id: "claude-opus-5-6",
      name: "Claude Opus 5.6",
      provider: "anthropic",
      tier: "flagship",
      contextWindow: "1M",
      description: "Top-tier nuanced writing and executive positioning",
      isLatest: true,
    },
    {
      id: "claude-sonnet-5-6",
      name: "Claude Sonnet 5.6",
      provider: "anthropic",
      tier: "balanced",
      contextWindow: "1M",
      description: "Balanced default for cover letters, reviews, and coding",
      isLatest: true,
    },
    {
      id: "claude-haiku-5-5",
      name: "Claude Haiku 5.5",
      provider: "anthropic",
      tier: "fast",
      contextWindow: "1M",
      description: "Fast responses for quick edits and skill extraction",
      isLatest: true,
    },
    {
      id: "claude-fable-5-2",
      name: "Claude Fable 5.2",
      provider: "anthropic",
      tier: "reasoning",
      contextWindow: "1M",
      description: "Structured long-form drafting and deep interview prep",
    },
  ],
};

/**
 * Automatic upgrade map for retired or legacy model IDs saved in browser storage.
 */
export const LEGACY_MODEL_UPGRADES: Record<string, string> = {
  "gpt-4o": "gpt-6.2-sol",
  "gpt-4o-mini": "gpt-6-luna",
  "gpt-4.1": "gpt-6.2-sol",
  "gpt-4.1-mini": "gpt-6-luna",
  "o3-mini": "gpt-6.1-terra",
  o3: "gpt-6.3-astra",
  o1: "gpt-6.3-astra",
  "o4-mini": "gpt-6.1-terra",
  "gpt-5.6-sol": "gpt-6.2-sol",
  "gemini-2.5-flash": "gemini-3.8-flash",
  "gemini-2.5-pro": "gemini-4-carbon",
  "gemini-2.0-flash": "gemini-3.8-flash",
  "gemini-1.5-pro": "gemini-4-carbon",
  "gemini-1.5-flash": "gemini-3.8-flash",
  "claude-3-7-sonnet-20250219": "claude-sonnet-5-6",
  "claude-3-5-sonnet-20241022": "claude-sonnet-5-6",
  "claude-3-5-haiku-20241022": "claude-haiku-5-5",
  "claude-3-opus-20240229": "claude-opus-5-6",
};

/**
 * Upgrades retired model IDs to their current equivalent while preserving custom IDs.
 */
export function normalizeModelId(
  provider: AIProviderName,
  model?: string | null
): string {
  const fallback = DEFAULT_AI_MODELS[provider] || DEFAULT_AI_MODELS.openai;
  if (!model || !model.trim() || model === "custom") return fallback;
  const trimmed = model.trim();
  const upgraded = LEGACY_MODEL_UPGRADES[trimmed];
  if (upgraded) return upgraded;
  return trimmed;
}

export interface ATSScoreRequest {
  cvText: string;
  jobDescription: string;
}

export interface ATSScoreResponse {
  score: number; // 0-100
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  actionableSuggestions: string[];
  summary: string;
}

export interface CoverLetterRequest {
  cvText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  tone?: "professional" | "enthusiastic" | "concise";
}

export interface CoverLetterResponse {
  coverLetter: string;
}

export interface InterviewPrepQuestion {
  question: string;
  category: "technical" | "behavioral" | "system-design";
  suggestedTalkingPoints: string[];
}

export interface InterviewPrepResponse {
  questions: InterviewPrepQuestion[];
  overview: string;
}

export const AI_TOKEN_COSTS = {
  atsScore: 5,
  coverLetter: 10,
  cvSuggestions: 8,
  interviewPrep: 8,
  moderation: 1,
} as const;

const NON_TEXT_MODEL_KEYWORDS = [
  "imagen",
  "image",
  "gpt-image",
  "sunburst",
  "flare",
  "veo",
  "video",
  "banana",
  "nano",
  "aqa",
  "embedding",
  "embed",
  "tts",
  "speech",
  "audio",
  "voice",
  "whisper",
  "transcribe",
  "transcription",
  "dall-e",
  "sora",
  "moderation",
  "realtime",
  "instruct",
  "babbage",
  "davinci",
  "curie",
  "ada",
  "canary",
  "robotics",
  "vision-only",
  "computer-use",
  "search-preview",
];

/**
 * Strict filter to exclude non-text, media, image, video, audio, TTS, embedding, and specialized models.
 */
export function isStrictTextLLM(
  id: string,
  displayName?: string,
  description?: string
): boolean {
  const text = `${id} ${displayName || ""} ${description || ""}`.toLowerCase();
  for (const word of NON_TEXT_MODEL_KEYWORDS) {
    if (text.includes(word)) {
      return false;
    }
  }
  return true;
}
