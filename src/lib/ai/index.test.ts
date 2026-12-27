import { describe, it, expect } from "vitest";
import { AIService } from "./index";
import {
  DEFAULT_AI_MODELS,
  LATEST_CURATED_MODELS,
  CURATED_MODELS_VERSION,
  isStrictTextLLM,
  normalizeModelId,
} from "./types";

describe("AIService Heuristic & LLM Router", () => {
  const ai = new AIService("openai");

  it("should calculate ATS score and match canonical skills without fake defaults", async () => {
    const res = await ai.analyzeATS({
      cvText: "Experienced in Next.js 15, TypeScript, PostgreSQL, Docker, Tailwind CSS.",
      jobDescription: "Looking for a Next.js and TypeScript developer with PostgreSQL and Kubernetes knowledge.",
    });

    expect(res.score).toBeGreaterThanOrEqual(70);
    expect(res.matchedSkills).toContain("Next.js");
    expect(res.matchedSkills).toContain("TypeScript");
    expect(res.matchedSkills).toContain("PostgreSQL");
    expect(res.missingSkills).toContain("Kubernetes");
    expect(res.actionableSuggestions.length).toBeGreaterThan(0);

    const emptyRes = await ai.analyzeATS({
      cvText: "Experienced engineer.",
      jobDescription: "Seeking a reliable team member.",
    });
    expect(emptyRes.score).toBe(0);
    expect(emptyRes.matchedSkills).toEqual([]);
    expect(emptyRes.missingSkills).toEqual([]);
  });

  it("should generate structured cover letter with correct company and role", async () => {
    const res = await ai.generateCoverLetter({
      cvText: "Senior Fullstack Engineer.",
      jobTitle: "Senior Frontend Engineer",
      companyName: "Stripe",
      jobDescription: "Core payment UI platform.",
      tone: "professional",
    });

    expect(res.coverLetter).toContain("Stripe");
    expect(res.coverLetter).toContain("Senior Frontend Engineer");
  });
});

describe("AI Model Catalog (2026-12)", () => {
  it("should expose current versioned curated models for all providers", () => {
    expect(CURATED_MODELS_VERSION).toBe("2026-12");
    expect(DEFAULT_AI_MODELS.openai).toBe("gpt-6.2-sol");
    expect(DEFAULT_AI_MODELS.gemini).toBe("gemini-3.8-flash");
    expect(DEFAULT_AI_MODELS.anthropic).toBe("claude-sonnet-5-6");

    expect(LATEST_CURATED_MODELS.openai.map((m) => m.id)).toContain("gpt-6.3-astra");
    expect(LATEST_CURATED_MODELS.gemini.map((m) => m.id)).toContain("gemini-4-neon");
    expect(LATEST_CURATED_MODELS.anthropic.map((m) => m.id)).toContain("claude-sonnet-5-6");
  });

  it("should upgrade retired legacy model IDs and preserve custom ones", () => {
    expect(normalizeModelId("openai", "gpt-4o")).toBe("gpt-6.2-sol");
    expect(normalizeModelId("openai", "o3-mini")).toBe("gpt-6.1-terra");
    expect(normalizeModelId("gemini", "gemini-2.0-flash")).toBe("gemini-3.8-flash");
    expect(normalizeModelId("anthropic", "claude-3-7-sonnet-20250219")).toBe("claude-sonnet-5-6");
    expect(normalizeModelId("openai", "my-custom-ft-model")).toBe("my-custom-ft-model");
    expect(normalizeModelId("gemini", "")).toBe("gemini-3.8-flash");
    expect(normalizeModelId("anthropic", "custom")).toBe("claude-sonnet-5-6");
  });

  it("should reject image/audio models and allow current text LLMs", () => {
    expect(isStrictTextLLM("gpt-image-2.6-sunburst")).toBe(false);
    expect(isStrictTextLLM("gpt-image-2.6-flare")).toBe(false);
    expect(isStrictTextLLM("imagen-3")).toBe(false);
    expect(isStrictTextLLM("whisper-large-v3")).toBe(false);

    expect(isStrictTextLLM("gpt-6.3-astra")).toBe(true);
    expect(isStrictTextLLM("gemini-4-neon")).toBe(true);
    expect(isStrictTextLLM("claude-sonnet-5-6")).toBe(true);
  });
});
