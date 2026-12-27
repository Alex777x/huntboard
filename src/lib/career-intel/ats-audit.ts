import type { CVData } from "@/types/cv";

export type AtsIssueSeverity = "critical" | "warning" | "info";

export interface AtsAuditIssue {
  id: string;
  check: AtsCheckKey;
  severity: AtsIssueSeverity;
  message: string;
  fix: string;
}

export type AtsCheckKey =
  | "completeness"
  | "sections"
  | "experienceDepth"
  | "skillsHygiene"
  | "formattingSafety"
  | "compliance";

export interface AtsCheckResult {
  key: AtsCheckKey;
  label: string;
  score: number;
  maxScore: number;
  passed: boolean;
  detail: string;
}

export interface AtsAuditResult {
  score: number; // 0-100
  grade: "A" | "B" | "C" | "D" | "F";
  passed: boolean;
  wordCount: number;
  estimatedPages: number;
  checks: AtsCheckResult[];
  issues: AtsAuditIssue[];
}

const CHECK_WEIGHTS: Record<AtsCheckKey, number> = {
  completeness: 20,
  sections: 20,
  experienceDepth: 25,
  skillsHygiene: 15,
  formattingSafety: 10,
  compliance: 10,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const METRIC_RE = /\b\d+(?:[.,]\d+)?\s*(?:%|x|ms|s|k|m|b|\+|€|\$|£|pln|eur|usd)\b/i;

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function collectCvText(cv: CVData): string {
  const parts: string[] = [
    cv.personal.fullName,
    cv.personal.title,
    cv.personal.summary || "",
    cv.skills.join(" "),
  ];

  for (const exp of cv.experience) {
    parts.push(exp.company, exp.role, exp.description || "");
    for (const p of exp.projects || []) {
      parts.push(p.name, p.description || "", ...(p.highlights || []));
    }
    if (exp.technologies?.length) parts.push(exp.technologies.join(" "));
  }

  for (const edu of cv.education) {
    parts.push(edu.institution, edu.degree, edu.fieldOfStudy || "", edu.details || "");
  }

  for (const lang of cv.languages) {
    parts.push(lang.language, lang.proficiency);
  }

  return parts.join(" ");
}

function gradeForScore(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 55) return "D";
  return "F";
}

/**
 * Deterministic, zero-LLM structural ATS audit for HuntBoard CVData.
 * Evaluates parseability, section coverage, quantified experience depth,
 * skills hygiene, formatting safety, and EU/international readiness.
 */
export function auditCvAts(cv: CVData): AtsAuditResult {
  const issues: AtsAuditIssue[] = [];
  const checks: AtsCheckResult[] = [];

  const fullText = collectCvText(cv);
  const wordCount = countWords(fullText);
  const estimatedPages = Math.max(1, Math.round((wordCount / 475) * 10) / 10);

  // 1. Contact & Completeness (20 pts)
  let completeness = 0;
  if (cv.personal.fullName.trim().length >= 2) completeness += 4;
  else {
    issues.push({
      id: "missing-name",
      check: "completeness",
      severity: "critical",
      message: "Full name is missing or too short",
      fix: "Add your full name in Personal details",
    });
  }

  if (EMAIL_RE.test(cv.personal.email.trim())) completeness += 6;
  else {
    issues.push({
      id: "invalid-email",
      check: "completeness",
      severity: "critical",
      message: "Valid email address is missing",
      fix: "Add a standard email address so recruiters and ATS parsers can contact you",
    });
  }

  if (cv.personal.title.trim().length >= 2) completeness += 4;
  else {
    issues.push({
      id: "missing-title",
      check: "completeness",
      severity: "warning",
      message: "Target role title is missing",
      fix: "Add a clear role headline matching your target vacancies",
    });
  }

  if (cv.personal.location?.trim()) completeness += 3;
  else {
    issues.push({
      id: "missing-location",
      check: "completeness",
      severity: "info",
      message: "Location or timezone is not specified",
      fix: "Include city/country (e.g., Warsaw, Poland) or Remote status",
    });
  }

  if (cv.personal.phone?.trim() || cv.personal.linkedinUrl?.trim()) completeness += 3;
  else {
    issues.push({
      id: "missing-secondary-contact",
      check: "completeness",
      severity: "info",
      message: "No phone number or LinkedIn profile provided",
      fix: "Add a LinkedIn URL or phone number to improve contact reachability",
    });
  }

  checks.push({
    key: "completeness",
    label: "Contact completeness",
    score: completeness,
    maxScore: CHECK_WEIGHTS.completeness,
    passed: completeness >= 16,
    detail: `${completeness}/${CHECK_WEIGHTS.completeness} pts`,
  });

  // 2. Standard Sections (20 pts)
  let sections = 0;
  const summaryWords = countWords(cv.personal.summary || "");
  if (summaryWords >= 20) sections += 5;
  else {
    issues.push({
      id: "thin-summary",
      check: "sections",
      severity: "warning",
      message: summaryWords === 0 ? "Professional summary is missing" : `Professional summary is brief (${summaryWords} words)`,
      fix: "Write a 2–4 sentence summary (25–80 words) highlighting domain scope and key outcomes",
    });
  }

  if (cv.experience.length > 0) sections += 7;
  else {
    issues.push({
      id: "missing-experience",
      check: "sections",
      severity: "critical",
      message: "Experience section is empty",
      fix: "Add at least one relevant role with dates and bullet points",
    });
  }

  if (cv.skills.length >= 4) sections += 4;
  else {
    issues.push({
      id: "few-skills",
      check: "sections",
      severity: "warning",
      message: "Skills section has fewer than 4 named entries",
      fix: "List core languages, frameworks, and tools used in production",
    });
  }

  if (cv.education.length > 0) sections += 4;
  else {
    issues.push({
      id: "missing-education",
      check: "sections",
      severity: "info",
      message: "Education section is empty",
      fix: "Include university degree or relevant certifications if applicable",
    });
  }

  checks.push({
    key: "sections",
    label: "Core sections",
    score: sections,
    maxScore: CHECK_WEIGHTS.sections,
    passed: sections >= 16,
    detail: `${cv.experience.length} roles · ${cv.skills.length} skills`,
  });

  // 3. Experience Depth & Quantification (25 pts)
  let experienceDepth = 0;
  let totalBullets = 0;
  let quantifiedBullets = 0;
  let rolesWithDates = 0;

  for (const exp of cv.experience) {
    if (exp.startDate.trim() && (exp.current || exp.endDate?.trim())) {
      rolesWithDates += 1;
    }

    const lines = [
      ...(exp.description || "")
        .split(/\n+/)
        .map((l) => l.trim())
        .filter((l) => l.length > 10),
      ...(exp.projects || []).flatMap((p) => (p.highlights || []).filter((h) => h.trim().length > 10)),
    ];

    totalBullets += lines.length;
    for (const line of lines) {
      if (METRIC_RE.test(line)) quantifiedBullets += 1;
    }
  }

  if (cv.experience.length > 0 && rolesWithDates === cv.experience.length) {
    experienceDepth += 7;
  } else if (cv.experience.length > 0) {
    experienceDepth += 3;
    issues.push({
      id: "incomplete-dates",
      check: "experienceDepth",
      severity: "warning",
      message: "Some roles are missing start or end dates",
      fix: "Use consistent YYYY-MM or YYYY date ranges on every role",
    });
  }

  if (totalBullets >= 6) experienceDepth += 9;
  else if (totalBullets >= 3) experienceDepth += 5;
  else {
    issues.push({
      id: "few-bullets",
      check: "experienceDepth",
      severity: "warning",
      message: `Only ${totalBullets} impact bullets detected`,
      fix: "Include at least 3 concise responsibility/outcome bullets per recent role",
    });
  }

  if (quantifiedBullets >= 3) experienceDepth += 9;
  else if (quantifiedBullets >= 1) experienceDepth += 5;
  else {
    issues.push({
      id: "no-metrics",
      check: "experienceDepth",
      severity: "warning",
      message: "No quantified impact metrics found in experience bullets",
      fix: "Add measurable outcomes (%, latency ms, throughput, revenue EUR/USD, team size)",
    });
  }

  checks.push({
    key: "experienceDepth",
    label: "Experience depth",
    score: experienceDepth,
    maxScore: CHECK_WEIGHTS.experienceDepth,
    passed: experienceDepth >= 18,
    detail: `${totalBullets} bullets · ${quantifiedBullets} quantified`,
  });

  // 4. Skills Hygiene (15 pts)
  let skillsHygiene = 0;
  const seenSkills = new Set<string>();
  const duplicates: string[] = [];
  for (const s of cv.skills) {
    const key = s.trim().toLowerCase();
    if (!key) continue;
    if (seenSkills.has(key)) duplicates.push(s.trim());
    seenSkills.add(key);
  }

  const skillCount = seenSkills.size;
  if (skillCount >= 6 && skillCount <= 35) skillsHygiene += 10;
  else if (skillCount >= 3 && skillCount <= 45) skillsHygiene += 6;
  else if (skillCount > 45) {
    skillsHygiene += 4;
    issues.push({
      id: "skill-bloat",
      check: "skillsHygiene",
      severity: "info",
      message: `Skills list is very long (${skillCount} items)`,
      fix: "Trim to the 10–30 skills most relevant to the target role to keep signal sharp",
    });
  }

  if (duplicates.length === 0) skillsHygiene += 5;
  else {
    issues.push({
      id: "duplicate-skills",
      check: "skillsHygiene",
      severity: "warning",
      message: `Duplicate skills detected: ${duplicates.slice(0, 3).join(", ")}`,
      fix: "Remove repeated entries so keywords stay clean",
    });
  }

  checks.push({
    key: "skillsHygiene",
    label: "Skills hygiene",
    score: skillsHygiene,
    maxScore: CHECK_WEIGHTS.skillsHygiene,
    passed: skillsHygiene >= 11,
    detail: `${skillCount} unique · ${duplicates.length} dupes`,
  });

  // 5. Formatting & Length Safety (10 pts)
  let formattingSafety = 0;
  if (wordCount >= 180 && wordCount <= 1200) formattingSafety += 7;
  else if (wordCount >= 100 && wordCount <= 1500) formattingSafety += 4;
  else {
    issues.push({
      id: "length-out-of-range",
      check: "formattingSafety",
      severity: wordCount < 100 ? "critical" : "warning",
      message:
        wordCount < 100
          ? `CV text is too short (${wordCount} words)`
          : `CV text is dense (${wordCount} words, ~${estimatedPages} pages)`,
      fix:
        wordCount < 100
          ? "Expand your summary and recent role achievements (aim for 250–900 words)"
          : "Condense older roles so the CV stays within 1–2 readable pages",
    });
  }

  const hasNonAsciiControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(fullText);
  if (!hasNonAsciiControl) formattingSafety += 3;
  else {
    issues.push({
      id: "control-chars",
      check: "formattingSafety",
      severity: "warning",
      message: "Hidden control characters detected in CV text",
      fix: "Re-paste plain text for affected fields to avoid ATS parse errors",
    });
  }

  checks.push({
    key: "formattingSafety",
    label: "Length & parse safety",
    score: formattingSafety,
    maxScore: CHECK_WEIGHTS.formattingSafety,
    passed: formattingSafety >= 7,
    detail: `${wordCount} words (~${estimatedPages}p)`,
  });

  // 6. Languages & EU GDPR / RODO Readiness (10 pts)
  let compliance = 0;
  if (cv.languages.length > 0) compliance += 5;
  else {
    issues.push({
      id: "missing-languages",
      check: "compliance",
      severity: "info",
      message: "No spoken languages listed",
      fix: "Add spoken languages with CEFR levels (e.g., English C1, Polish Native)",
    });
  }

  if (cv.gdprConsent?.enabled && (cv.gdprConsent.text || "").trim().length >= 20) {
    compliance += 5;
  } else {
    issues.push({
      id: "gdpr-disabled",
      check: "compliance",
      severity: "info",
      message: "EU GDPR / RODO consent footer is off",
      fix: "Enable the GDPR/RODO clause when applying to employers in Poland or the EU",
    });
  }

  checks.push({
    key: "compliance",
    label: "Languages & GDPR",
    score: compliance,
    maxScore: CHECK_WEIGHTS.compliance,
    passed: compliance >= 5,
    detail: `${cv.languages.length} langs · GDPR ${cv.gdprConsent?.enabled ? "on" : "off"}`,
  });

  const totalScore = Math.max(
    0,
    Math.min(100, checks.reduce((sum, c) => sum + c.score, 0))
  );
  const hasCritical = issues.some((i) => i.severity === "critical");

  return {
    score: totalScore,
    grade: gradeForScore(totalScore),
    passed: totalScore >= 70 && !hasCritical,
    wordCount,
    estimatedPages,
    checks,
    issues,
  };
}
