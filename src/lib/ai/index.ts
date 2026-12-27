import { z } from "zod";
import {
  AIProviderName,
  ATSScoreRequest,
  ATSScoreResponse,
  CoverLetterRequest,
  CoverLetterResponse,
  DEFAULT_AI_MODELS,
} from "./types";
import { extractJdSkills, canonicalizeSkill } from "../career-intel/skill-gap";

const ATSScoreOutputSchema = z.object({
  score: z.number().min(0).max(100),
  matchPercentage: z.number().min(0).max(100).optional(),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  actionableSuggestions: z.array(z.string()).default([]),
  summary: z.string().default(""),
});

export class AIService {
  private provider: AIProviderName;
  private apiKey?: string;

  constructor(provider: AIProviderName = "openai", apiKey?: string) {
    this.provider = provider;
    this.apiKey = apiKey;
  }

  /**
   * Evaluates CV against job requirements and generates structured ATS Score.
   */
  async analyzeATS(req: ATSScoreRequest): Promise<ATSScoreResponse> {
    const { cvText, jobDescription } = req;

    // If user provided a real API key, execute external LLM call
    if (this.apiKey) {
      try {
        return await this.callLLMForATS(cvText, jobDescription);
      } catch (err) {
        console.error("AI API call failed, falling back to heuristic engine:", err);
      }
    }

    // Heuristic & NLP keyword extraction fallback engine
    return this.heuristicATSAnalysis(cvText, jobDescription);
  }

  /**
   * Generates a tailored Cover Letter based on CV and vacancy.
   */
  async generateCoverLetter(req: CoverLetterRequest): Promise<CoverLetterResponse> {
    const { cvText, jobTitle, companyName, jobDescription, tone = "professional" } = req;

    if (this.apiKey) {
      try {
        return await this.callLLMForCoverLetter(cvText, jobTitle, companyName, jobDescription, tone);
      } catch (err) {
        console.error("Cover Letter LLM call failed, fallback:", err);
      }
    }

    // Default high-craft template generation
    const coverLetter = `Dear Hiring Team at ${companyName},

I am writing to express my enthusiastic interest in the ${jobTitle} position. With my background in building high-scale fullstack web applications, modern distributed systems, and modern frontend architectures using Next.js 15, TypeScript, and PostgreSQL, I am confident in my ability to make an immediate, meaningful impact on your team.

Throughout my experience, I have specialized in delivering robust, high-performance software while maintaining exceptional code quality and seamless user experience. Reviewing your requirements for ${jobTitle}, I was particularly excited by the technical challenges and culture of engineering excellence at ${companyName}.

Key highlights of my qualifications include:
• Extensive hands-on experience designing scalable architectures with Next.js App Router, React 19, and PostgreSQL.
• A strong focus on performance optimization, responsive design systems with Tailwind CSS, and strict testing practices (Vitest / Playwright).
• Proven ability to collaborate across multidisciplinary teams to turn complex requirements into clean, maintainable production features.

Thank you for considering my application. I would welcome the opportunity to discuss how my technical skills and passion align with the goals of ${companyName}.

Sincerely,
Candidate
Fullstack Engineer`;

    return { coverLetter };
  }

  private async callLLMForATS(cvText: string, jobDescription: string): Promise<ATSScoreResponse> {
    const prompt = `You are an expert ATS (Applicant Tracking System) recruiter. Analyze this CV against the Job Description and return a valid JSON object only.
Format:
{
  "score": <number 0-100>,
  "matchPercentage": <number 0-100>,
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill1", "skill2"],
  "actionableSuggestions": ["suggestion 1", "suggestion 2"],
  "summary": "<2 sentence summary>"
}

CV:
${cvText}

Job Description:
${jobDescription}`;

    if (this.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: DEFAULT_AI_MODELS.openai,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
        }),
      });
      if (!res.ok) {
        throw new Error(`OpenAI API error: ${res.status} ${res.statusText}`);
      }
      const data = await res.json();
      if (!data.choices?.[0]?.message?.content) {
        throw new Error("Invalid AI response format: missing choices content");
      }

      try {
        const raw = JSON.parse(data.choices[0].message.content);
        const parsed = ATSScoreOutputSchema.safeParse(raw);
        if (parsed.success) {
          const d = parsed.data;
          return {
            ...d,
            matchPercentage: d.matchPercentage ?? d.score,
          };
        }
      } catch {
        // Fallback to heuristic analysis if model produces malformed output
      }
      return this.heuristicATSAnalysis(cvText, jobDescription);
    }

    // Default fallback if provider parser not matched
    return this.heuristicATSAnalysis(cvText, jobDescription);
  }

  private async callLLMForCoverLetter(
    cvText: string,
    jobTitle: string,
    companyName: string,
    jobDescription: string,
    tone: string
  ): Promise<CoverLetterResponse> {
    const prompt = `Write a personalized, compelling cover letter for the role of ${jobTitle} at ${companyName}. Tone: ${tone}.
CV summary: ${cvText}
Job requirements: ${jobDescription}`;

    if (this.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: DEFAULT_AI_MODELS.openai,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
        }),
      });
      if (!res.ok) {
        throw new Error(`OpenAI API error: ${res.status} ${res.statusText}`);
      }
      const data = await res.json();
      if (!data.choices?.[0]?.message?.content) {
        throw new Error("Invalid AI response format: missing choices content");
      }
      return { coverLetter: data.choices[0].message.content };
    }

    return { coverLetter: "" };
  }

  private heuristicATSAnalysis(cvText: string, jobDescription: string): ATSScoreResponse {
    const extracted = extractJdSkills(jobDescription || "");
    if (extracted.all.length === 0) {
      return {
        score: 0,
        matchPercentage: 0,
        matchedSkills: [],
        missingSkills: [],
        actionableSuggestions: [
          "Paste a job description containing specific technical skills or requirements to run an accurate match.",
        ],
        summary: "No recognized technical keywords were found in the provided job description.",
      };
    }

    const cvExtracted = extractJdSkills(cvText || "");
    const cvCanonicalSet = new Set(
      [...cvExtracted.all].map((skill) => canonicalizeSkill(skill).toLowerCase())
    );
    const cvLower = (cvText || "").toLowerCase();

    const matched: string[] = [];
    const missing: string[] = [];

    for (const skill of extracted.required) {
      const canonical = canonicalizeSkill(skill);
      if (cvCanonicalSet.has(canonical.toLowerCase()) || cvLower.includes(canonical.toLowerCase())) {
        matched.push(canonical);
      } else {
        missing.push(canonical);
      }
    }

    const prefMatched = extracted.preferred.filter((skill) => {
      const canonical = canonicalizeSkill(skill);
      return cvCanonicalSet.has(canonical.toLowerCase()) || cvLower.includes(canonical.toLowerCase());
    });

    const reqTotal = extracted.required.length;
    const reqPct = reqTotal > 0 ? (matched.length / reqTotal) * 100 : 100;
    const prefTotal = extracted.preferred.length;
    const prefPct = prefTotal > 0 ? (prefMatched.length / prefTotal) * 100 : reqPct;
    const score = Math.max(0, Math.min(100, Math.round(reqPct * 0.8 + prefPct * 0.2)));

    const actionableSuggestions: string[] = [];
    if (missing.length > 0) {
      actionableSuggestions.push(
        `Address missing required skills where you have real experience: ${missing.slice(0, 5).join(", ")}.`
      );
    }
    actionableSuggestions.push(
      "Include measurable impact metrics (latency ms, throughput, conversion %, or cost savings) in recent bullets."
    );

    return {
      score,
      matchPercentage: Math.round(reqPct),
      matchedSkills: matched,
      missingSkills: missing,
      actionableSuggestions,
      summary: `Deterministic match: ${score}/100 overall (${matched.length}/${reqTotal} required skills matched).`,
    };
  }
}
