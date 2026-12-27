"use client";

import * as React from "react";
import {
  FileCheck,
  Plus,
  Edit3,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/providers/I18nProvider";
import type { AtsAuditResult } from "@/lib/career-intel/ats-audit";
import type { SkillGapResult } from "@/lib/career-intel/skill-gap";
import type { FactCheckResult } from "@/lib/career-intel/cv-fact-check";

export interface UnifiedATSResult {
  score: number;
  matched: string[];
  missing: string[];
  suggestions: string[];
  summary?: string;
  source?: "ai" | "deterministic";
}

interface CVAtsPanelProps {
  jobUrl: string;
  onJobUrlChange: (value: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  isAnalyzing: boolean;
  onRunATS: () => void;
  onEditCv: () => void;
  onQuickAddSkill: (skill: string) => void;
  structuralAudit: AtsAuditResult;
  skillGap: SkillGapResult | null;
  factCheck: FactCheckResult | null;
  atsResult: UnifiedATSResult | null;
}

function mergeUnique(base: string[], extra: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...base, ...extra]) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

export function CVAtsPanel({
  jobUrl,
  onJobUrlChange,
  jobDescription,
  onJobDescriptionChange,
  isAnalyzing,
  onRunATS,
  onEditCv,
  onQuickAddSkill,
  structuralAudit,
  skillGap,
  factCheck,
  atsResult,
}: CVAtsPanelProps) {
  const { t } = useI18n();

  const isAiEnhanced = atsResult?.source === "ai";

  // Single unified score: prefer AI-enhanced benchmark once run, else live deterministic score
  const displayScore = React.useMemo(() => {
    if (atsResult) return atsResult.score;
    if (skillGap && skillGap.extractedCount > 0) {
      return Math.round(structuralAudit.score * 0.4 + skillGap.overallScore * 0.6);
    }
    return structuralAudit.score;
  }, [atsResult, skillGap, structuralAudit.score]);

  const inSkills = React.useMemo(
    () =>
      mergeUnique(
        skillGap?.existing || [],
        atsResult?.matched.filter(
          (item) =>
            !(skillGap?.supportedByResume || []).some(
              (s) => s.toLowerCase() === item.toLowerCase()
            )
        ) || []
      ),
    [skillGap?.existing, skillGap?.supportedByResume, atsResult?.matched]
  );

  const inExperience = React.useMemo(
    () => skillGap?.supportedByResume || [],
    [skillGap?.supportedByResume]
  );

  const missingSkills = React.useMemo(() => {
    const matchedLower = new Set(
      [...inSkills, ...inExperience].map((s) => s.toLowerCase())
    );
    return mergeUnique(skillGap?.gap || [], atsResult?.missing || []).filter(
      (s) => !matchedLower.has(s.toLowerCase())
    );
  }, [skillGap?.gap, atsResult?.missing, inSkills, inExperience]);

  const unifiedSuggestions = React.useMemo(
    () =>
      mergeUnique(
        atsResult?.suggestions || [],
        structuralAudit.issues.slice(0, 4).map((i) => i.fix)
      ).slice(0, 6),
    [atsResult?.suggestions, structuralAudit.issues]
  );

  const hasSkillData = inSkills.length > 0 || inExperience.length > 0 || missingSkills.length > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
      {/* Vacancy input */}
      <div className="space-y-4">
        <Card className="p-5">
          <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed] mb-1 flex items-center gap-2">
            <FileCheck className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            <span>Target job vacancy</span>
          </h3>
          <p className="text-xs text-[#525252] dark:text-[#a1a1a6] mb-4">
            Paste job requirements to compare keyword coverage against your active CV.
          </p>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] block">
                Job link (optional)
              </label>
              <Input
                value={jobUrl}
                onChange={(e) => onJobUrlChange(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] block">
                {t.cv.atsBenchmarkTitle}
              </label>
              <textarea
                rows={7}
                value={jobDescription}
                onChange={(e) => onJobDescriptionChange(e.target.value)}
                className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] leading-relaxed transition-colors duration-150"
              />
            </div>

            <Button
              onClick={onRunATS}
              disabled={isAnalyzing}
              variant="accent"
              className="w-full"
            >
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 stroke-[1.5] animate-spin" />
              ) : (
                <FileCheck className="h-4 w-4 stroke-[1.5]" />
              )}
              <span>{isAnalyzing ? t.cv.analyzingAtsBtn : t.cv.runAtsBtn}</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* Single Unified ATS Report */}
      <div className="lg:col-span-2 space-y-4">
        <Card className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.intel.instantAuditTitle}
                </h4>
                <Badge variant={structuralAudit.passed ? "success" : "warning"}>
                  {t.cv.intel.gradeLabel} {structuralAudit.grade}
                </Badge>
                <Badge variant={isAiEnhanced ? "accent" : "secondary"}>
                  {isAiEnhanced ? t.cv.intel.sourceAi : t.cv.intel.sourceLocal}
                </Badge>
              </div>
              <p className="text-xs text-[#737373] dark:text-[#85858b]">
                {atsResult?.summary || t.cv.intel.instantAuditSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-3xl font-medium font-mono tabular-nums text-[#171717] dark:text-[#ededed] leading-none">
                  {displayScore}
                  <span className="text-base text-[#737373] dark:text-[#85858b]">/100</span>
                </div>
                <div className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b] mt-1">
                  {structuralAudit.wordCount} {t.cv.intel.wordsLabel} · ~
                  {structuralAudit.estimatedPages} {t.cv.intel.pagesLabel}
                </div>
              </div>

              <Button onClick={onEditCv} variant="outline" size="sm">
                <Edit3 className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.cv.editCvWithAts}</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {structuralAudit.checks.map((chk) => (
              <div
                key={chk.key}
                className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#171717] dark:text-[#ededed] truncate">
                    {t.cv.intel.checks[chk.key] || chk.label}
                  </span>
                  <span
                    className={`font-mono tabular-nums shrink-0 ${
                      chk.passed
                        ? "text-[#15803d] dark:text-[#4cc38a]"
                        : "text-[#b45309] dark:text-[#f59e0b]"
                    }`}
                  >
                    {chk.score}/{chk.maxScore}
                  </span>
                </div>
                <div className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b]">
                  {chk.detail}
                </div>
              </div>
            ))}
          </div>

          {(structuralAudit.issues.length > 0 || unifiedSuggestions.length > 0) && (
            <div className="space-y-2">
              {structuralAudit.issues.slice(0, 3).map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-3 py-2 flex items-start gap-2.5 text-xs"
                >
                  <AlertTriangle
                    className={`h-3.5 w-3.5 stroke-[1.5] shrink-0 mt-0.5 ${
                      issue.severity === "critical"
                        ? "text-[#dc2626] dark:text-[#e5484d]"
                        : "text-[#b45309] dark:text-[#f59e0b]"
                    }`}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-medium text-[#171717] dark:text-[#ededed]">
                      {issue.message}
                    </div>
                    <div className="text-[#525252] dark:text-[#a1a1a6]">{issue.fix}</div>
                  </div>
                </div>
              ))}

              {atsResult?.suggestions
                .filter(
                  (sug) =>
                    !structuralAudit.issues
                      .slice(0, 3)
                      .some((i) => i.fix.toLowerCase() === sug.toLowerCase())
                )
                .slice(0, 3)
                .map((sug, idx) => (
                  <div
                    key={`ai-sug-${idx}`}
                    className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-3 py-2 flex items-start gap-2.5 text-xs text-[#171717] dark:text-[#ededed]"
                  >
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5] text-[#0f766e] dark:text-[#2dd4bf] shrink-0 mt-0.5" />
                    <span>{sug}</span>
                  </div>
                ))}
            </div>
          )}
        </Card>

        {/* Unified 3-Bucket Skill Gap Matrix */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
            <div>
              <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                {t.cv.intel.skillGapTitle}
              </h4>
              <p className="text-xs text-[#737373] dark:text-[#85858b]">
                {t.cv.intel.skillGapSubtitle}
              </p>
            </div>
            {skillGap && skillGap.extractedCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
                {t.cv.intel.coverageLabel}: {skillGap.requiredCoveragePct}%
              </span>
            )}
          </div>

          {hasSkillData ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.cv.intel.inSkills}{" "}
                  <span className="font-mono tabular-nums">({inSkills.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {inSkills.length > 0 ? (
                    inSkills.map((s) => (
                      <Badge key={s} variant="success">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-[#737373] dark:text-[#85858b]">—</span>
                  )}
                </div>
              </div>

              {inExperience.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.intel.inExperience}{" "}
                    <span className="font-mono tabular-nums">({inExperience.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {inExperience.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onQuickAddSkill(s)}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[#0f766e]/25 bg-[#0f766e]/10 px-2 py-1 text-xs font-medium text-[#0f766e] hover:bg-[#0f766e]/15 dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf] dark:hover:bg-[#2dd4bf]/15 transition-colors duration-150"
                        title={t.cv.intel.addToSkills}
                      >
                        <Plus className="h-3 w-3 stroke-[1.5]" />
                        <span>{s}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {missingSkills.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.intel.missingFromCv}{" "}
                    <span className="font-mono tabular-nums">({missingSkills.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missingSkills.map((s) => (
                      <Badge key={s} variant="warning">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.cv.intel.pasteJdHint}
            </p>
          )}
        </Card>

        {/* Fact-Check Gate vs. Baseline CV */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#171717] dark:text-[#ededed]">
              <ShieldCheck className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.cv.intel.factCheckTitle}</span>
            </div>
            {factCheck && (
              <Badge variant={factCheck.passed ? "success" : "warning"}>
                {factCheck.passed
                  ? `${factCheck.verifiedCount} ${t.cv.intel.verifiedBadge}`
                  : `${factCheck.flaggedCount} ${t.cv.intel.factCheckFlagged}`}
              </Badge>
            )}
          </div>

          {!factCheck ? (
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.cv.intel.factCheckBaselineHint}
            </p>
          ) : factCheck.passed ? (
            <div className="flex items-center gap-2 text-xs text-[#15803d] dark:text-[#4cc38a]">
              <CheckCircle2 className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>{t.cv.intel.factCheckPassed}</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {factCheck.warnings.slice(0, 5).map((w, idx) => (
                <div
                  key={`${w.kind}-${idx}`}
                  className="text-xs text-[#525252] dark:text-[#a1a1a6] flex items-start gap-2"
                >
                  <span className="font-mono text-[11px] uppercase text-[#b45309] dark:text-[#f59e0b] shrink-0">
                    {w.kind}
                  </span>
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
