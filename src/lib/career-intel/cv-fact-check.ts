import type { CVData } from "@/types/cv";
import { canonicalizeSkill } from "./skill-gap";

export type FactWarningKind = "company" | "skill" | "metric" | "date";

export interface FactWarning {
  kind: FactWarningKind;
  value: string;
  message: string;
}

export interface FactCheckResult {
  passed: boolean;
  verifiedCount: number;
  flaggedCount: number;
  warnings: FactWarning[];
}

const METRIC_EXTRACT_RE = /\b\d+(?:[.,]\d+)?\s*(?:%|x\b|ms\b|k\b|m\b|b\b|\+|€|\$|£)/gi;

function flattenBaselineText(cv: CVData): string {
  const parts: string[] = [
    cv.personal.fullName,
    cv.personal.title,
    cv.personal.summary || "",
    ...cv.skills,
  ];
  for (const exp of cv.experience) {
    parts.push(
      exp.company,
      exp.companyDescription || "",
      exp.role,
      exp.startDate,
      exp.endDate || "",
      exp.description || "",
      ...(exp.technologies || [])
    );
    for (const p of exp.projects || []) {
      parts.push(p.name, p.description || "", ...(p.highlights || []));
    }
  }
  for (const edu of cv.education) {
    parts.push(edu.institution, edu.degree, edu.fieldOfStudy || "", edu.details || "");
  }
  for (const proj of cv.projects || []) {
    parts.push(proj.title, proj.description || "", ...(proj.technologies || []));
  }
  return parts.join(" \n ").toLowerCase();
}

function normalizeMetric(m: string): string {
  return m.toLowerCase().replace(/\s+/g, "").replace(",", ".");
}

function collectMetrics(cv: CVData): string[] {
  const chunks: string[] = [cv.personal.summary || ""];
  for (const exp of cv.experience) {
    chunks.push(exp.description || "");
    for (const p of exp.projects || []) {
      chunks.push(p.description || "", ...(p.highlights || []));
    }
  }
  const found: string[] = [];
  const seen = new Set<string>();
  for (const chunk of chunks) {
    const matches = chunk.match(METRIC_EXTRACT_RE) || [];
    for (const m of matches) {
      const norm = normalizeMetric(m);
      if (!seen.has(norm)) {
        seen.add(norm);
        found.push(m.trim());
      }
    }
  }
  return found;
}

/**
 * Verifies a tailored CV draft against a saved baseline CV to catch
 * unverified employers, altered date ranges, added skills without source evidence,
 * and newly introduced quantitative metrics.
 */
export function verifyCvFactsAgainstBaseline(
  tailored: CVData,
  baseline: CVData
): FactCheckResult {
  const warnings: FactWarning[] = [];
  let verifiedCount = 0;

  const baselineText = flattenBaselineText(baseline);
  const baselineCompanies = new Map<string, { startDate: string; endDate: string }>();

  for (const exp of baseline.experience) {
    baselineCompanies.set(exp.company.trim().toLowerCase(), {
      startDate: exp.startDate.trim().toLowerCase(),
      endDate: (exp.current ? "present" : exp.endDate || "").trim().toLowerCase(),
    });
  }

  // 1. Employers & date ranges
  for (const exp of tailored.experience) {
    const key = exp.company.trim().toLowerCase();
    if (!key) continue;

    const base = baselineCompanies.get(key);
    if (!base) {
      warnings.push({
        kind: "company",
        value: exp.company,
        message: `Employer "${exp.company}" does not appear in your baseline CV`,
      });
    } else {
      verifiedCount += 1;
      const tailStart = exp.startDate.trim().toLowerCase();
      const tailEnd = (exp.current ? "present" : exp.endDate || "").trim().toLowerCase();
      if (tailStart !== base.startDate || tailEnd !== base.endDate) {
        warnings.push({
          kind: "date",
          value: `${exp.company}: ${exp.startDate} – ${exp.current ? "Present" : exp.endDate || ""}`,
          message: `Employment dates changed for "${exp.company}" compared to baseline CV`,
        });
      } else {
        verifiedCount += 1;
      }
    }
  }

  // 2. Skills
  const baselineSkills = new Set(
    baseline.skills.map((s) => canonicalizeSkill(s).toLowerCase())
  );
  for (const skill of tailored.skills) {
    const trimmed = skill.trim();
    if (!trimmed) continue;
    const norm = canonicalizeSkill(trimmed).toLowerCase();
    if (baselineSkills.has(norm) || baselineText.includes(trimmed.toLowerCase())) {
      verifiedCount += 1;
    } else {
      warnings.push({
        kind: "skill",
        value: trimmed,
        message: `Skill "${trimmed}" is not evidenced in your baseline CV`,
      });
    }
  }

  // 3. Quantified metrics
  const baselineMetrics = new Set(
    collectMetrics(baseline).map((m) => normalizeMetric(m))
  );
  for (const metric of collectMetrics(tailored)) {
    const norm = normalizeMetric(metric);
    if (baselineMetrics.has(norm) || baselineText.includes(metric.toLowerCase())) {
      verifiedCount += 1;
    } else {
      warnings.push({
        kind: "metric",
        value: metric,
        message: `Metric "${metric}" was not found in your baseline CV — confirm it is accurate`,
      });
    }
  }

  return {
    passed: warnings.length === 0,
    verifiedCount,
    flaggedCount: warnings.length,
    warnings,
  };
}
