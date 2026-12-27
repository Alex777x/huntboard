"use client";

import * as React from "react";
import {
  FileCheck,
  Layers,
  Plus,
  Trash2,
  Clock,
  ArrowRight,
  Copy,
  Edit3,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CVPreview } from "@/components/cv/CVPreview";
import { CVFormEditor } from "@/components/cv/CVFormEditor";
import { CVAtsPanel, type UnifiedATSResult } from "@/components/cv/CVAtsPanel";
import { defaultCVData } from "@/lib/cv/defaultCV";
import { CVData, CVVersion } from "@/types/cv";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import { AIProviderName, normalizeModelId } from "@/lib/ai/types";
import { auditCvAts } from "@/lib/career-intel/ats-audit";
import { analyzeSkillGap } from "@/lib/career-intel/skill-gap";
import { verifyCvFactsAgainstBaseline } from "@/lib/career-intel/cv-fact-check";

export function CVManager() {
  const { t, fmt } = useI18n();
  const [activeTab, setActiveTab] = React.useState<"ats" | "editor" | "versions">("editor");
  const [cvData, setCvData] = React.useState<CVData>(defaultCVData);
  const [versions, setVersions] = React.useState<CVVersion[]>([]);
  const [activeVersionName, setActiveVersionName] = React.useState<string>(
    "Default Resume"
  );

  // ATS State
  const [jobUrl, setJobUrl] = React.useState("");
  const [jobDescription, setJobDescription] = React.useState("");
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [atsResult, setAtsResult] = React.useState<UnifiedATSResult | null>(null);

  // Instant zero-LLM diagnostics
  const structuralAudit = React.useMemo(() => auditCvAts(cvData), [cvData]);
  const skillGap = React.useMemo(
    () => (jobDescription.trim().length >= 20 ? analyzeSkillGap(jobDescription, cvData) : null),
    [jobDescription, cvData]
  );
  const baselineVersion = React.useMemo(() => {
    if (versions.length === 0) return null;
    return versions.find((v) => v.isDefault) || versions[versions.length - 1];
  }, [versions]);
  const factCheck = React.useMemo(
    () =>
      baselineVersion ? verifyCvFactsAgainstBaseline(cvData, baselineVersion.data) : null,
    [cvData, baselineVersion]
  );

  const handleQuickAddSkill = (skill: string) => {
    const exists = cvData.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) return;
    setCvData({
      ...cvData,
      skills: [...cvData.skills, skill],
    });
  };

  // Load versions from Supabase with localStorage fallback
  React.useEffect(() => {
    const loadCVs = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data } = await supabase
            .from("cvs")
            .select("*")
            .eq("profile_id", user.id)
            .order("updated_at", { ascending: false })
            .limit(50);

          if (data && data.length > 0) {
            const mapped: CVVersion[] = data.map((d) => ({
              id: d.id,
              name: d.name,
              targetRole: (d.structured_data as any)?.personal?.title || "Custom Role",
              targetCompany: (d.structured_data as any)?.targetCompany || "General",
              updatedAt: fmt.formatDate(d.updated_at),
              isDefault: d.is_default,
              data: (d.structured_data as CVData) || defaultCVData,
            }));
            setVersions(mapped);
            return;
          }
        }
      } catch (e) {
        console.error("Error loading CVs from DB:", e);
      }

      // Fallback to localStorage
      try {
        const raw = localStorage.getItem("huntboard_cv_versions");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setVersions(parsed);
          }
        }
      } catch (e) {
        console.error("Error loading CV versions from localStorage:", e);
      }
    };
    loadCVs();
  }, [fmt]);

  const saveVersionsToStorage = (updated: CVVersion[]) => {
    setVersions(updated);
    try {
      localStorage.setItem("huntboard_cv_versions", JSON.stringify(updated));
    } catch (e) {
      console.error("Error saving CV versions:", e);
    }
  };

  const handleSaveVersion = async (versionName: string) => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let newId = `ver-${crypto.randomUUID()}`;
    if (user) {
      const { data: inserted, error } = await supabase
        .from("cvs")
        .insert({
          profile_id: user.id,
          name: versionName,
          content_text: cvData.personal.summary || "",
          structured_data: cvData,
          is_default: versions.length === 0,
        })
        .select()
        .single();

      if (!error && inserted) {
        newId = inserted.id;
      }
    }

    const newVersion: CVVersion = {
      id: newId,
      name: versionName,
      targetRole: cvData.personal.title,
      targetCompany: "Custom",
      updatedAt: fmt.formatDate(new Date()),
      isDefault: false,
      data: JSON.parse(JSON.stringify(cvData)),
    };

    const updated = [newVersion, ...versions];
    saveVersionsToStorage(updated);
    setActiveVersionName(versionName);
  };

  const handleLoadVersion = (ver: CVVersion) => {
    setCvData(JSON.parse(JSON.stringify(ver.data)));
    setActiveVersionName(ver.name);
    setActiveTab("editor");
  };

  const handleDuplicateVersion = async (ver: CVVersion) => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let newId = `ver-${crypto.randomUUID()}`;
    if (user) {
      const { data: inserted } = await supabase
        .from("cvs")
        .insert({
          profile_id: user.id,
          name: `${ver.name} (Copy)`,
          content_text: ver.data.personal.summary || "",
          structured_data: ver.data,
          is_default: false,
        })
        .select()
        .single();

      if (inserted) newId = inserted.id;
    }

    const copy: CVVersion = {
      ...ver,
      id: newId,
      name: `${ver.name} (Copy)`,
      updatedAt: fmt.formatDate(new Date()),
      isDefault: false,
    };
    saveVersionsToStorage([copy, ...versions]);
  };

  const handleDeleteVersion = async (id: string) => {
    const filtered = versions.filter((v) => v.id !== id);
    saveVersionsToStorage(filtered);
    const supabase = createClient();
    await supabase.from("cvs").delete().eq("id", id);
  };

  // ATS Analysis using configured provider with deterministic zero-LLM fallback
  const handleRunATS = async () => {
    setIsAnalyzing(true);
    const localGap = analyzeSkillGap(jobDescription, cvData);
    const localAudit = auditCvAts(cvData);

    const buildDeterministicResult = (): UnifiedATSResult => ({
      score: localGap.extractedCount > 0 ? Math.round(localAudit.score * 0.4 + localGap.overallScore * 0.6) : localAudit.score,
      matched: [...localGap.existing, ...localGap.supportedByResume],
      missing: localGap.gap,
      suggestions: [
        ...localAudit.issues.slice(0, 4).map((i) => i.fix),
        ...(localGap.supportedByResume.length > 0
          ? [`Promote evidenced skills into your Skills section: ${localGap.supportedByResume.slice(0, 5).join(", ")}`]
          : []),
      ],
      source: "deterministic",
      summary:
        localGap.extractedCount > 0
          ? `Deterministic analysis: ${localAudit.score}/100 structure (${localAudit.grade}), ${localGap.requiredCoveragePct}% required skill coverage.`
          : `Deterministic structural score: ${localAudit.score}/100 (${localAudit.grade}). Paste a job description for skill matching.`,
    });

    try {
      const apiKey = "";
      const provider = (localStorage.getItem("huntboard_ai_provider") || "openai") as AIProviderName;
      const model = normalizeModelId(provider, localStorage.getItem("huntboard_ai_model"));

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ats-benchmark",
          apiKey,
          provider,
          model,
          cvData,
          jobDescription,
        }),
      });

      if (!res.ok) throw new Error("ATS benchmark failed");
      const data = await res.json();
      const fallback = buildDeterministicResult();
      setAtsResult({
        score: typeof data.score === "number" ? data.score : fallback.score,
        matched: Array.isArray(data.matched) && data.matched.length > 0 ? data.matched : fallback.matched,
        missing: Array.isArray(data.missing) ? data.missing : fallback.missing,
        suggestions: Array.isArray(data.suggestions) && data.suggestions.length > 0 ? data.suggestions : fallback.suggestions,
        summary: data.summary || fallback.summary,
        source: data.source === "ai" ? "ai" : "deterministic",
      });
    } catch (err) {
      console.error("ATS analysis error:", err);
      setAtsResult(buildDeterministicResult());
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header (Clean, Single Purpose, No Duplicate Print Button) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
              {t.cv.title}
            </h1>
            <Badge variant="secondary">{activeVersionName}</Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.cv.subtitle}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-black/[0.08] dark:border-white/[0.08] text-xs font-medium gap-6 no-print">
        <button
          type="button"
          onClick={() => setActiveTab("editor")}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors duration-150 ${
            activeTab === "editor"
              ? "border-[#0f766e] text-[#0f766e] dark:border-[#2dd4bf] dark:text-[#2dd4bf]"
              : "border-transparent text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
          }`}
        >
          <Edit3 className="h-4 w-4 stroke-[1.5]" />
          <span>{t.cv.tabs.editor}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ats")}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors duration-150 ${
            activeTab === "ats"
              ? "border-[#0f766e] text-[#0f766e] dark:border-[#2dd4bf] dark:text-[#2dd4bf]"
              : "border-transparent text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
          }`}
        >
          <FileCheck className="h-4 w-4 stroke-[1.5]" />
          <span>{t.cv.tabs.ats}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("versions")}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors duration-150 ${
            activeTab === "versions"
              ? "border-[#0f766e] text-[#0f766e] dark:border-[#2dd4bf] dark:text-[#2dd4bf]"
              : "border-transparent text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
          }`}
        >
          <Layers className="h-4 w-4 stroke-[1.5]" />
          <span>
            {t.cv.tabs.versions}{" "}
            <span className="font-mono tabular-nums">({versions.length})</span>
          </span>
        </button>
      </div>

      {/* Tab: Form Editor & Live Preview */}
      {activeTab === "editor" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
          {/* Left: Interactive Form */}
          <div className="no-print space-y-4">
            <CVFormEditor
              cvData={cvData}
              onChange={setCvData}
              onSaveVersion={handleSaveVersion}
            />
          </div>

          {/* Right: Printable ATS Document Sheet with Page Count & Single Export Button */}
          <div className="overflow-x-auto flex justify-center bg-[#f4f4f5] dark:bg-[#0f0f10] rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] p-6">
            <CVPreview data={cvData} />
          </div>
        </div>
      )}

      {/* Tab: ATS Benchmark (Unified) */}
      {activeTab === "ats" && (
        <CVAtsPanel
          jobUrl={jobUrl}
          onJobUrlChange={setJobUrl}
          jobDescription={jobDescription}
          onJobDescriptionChange={setJobDescription}
          isAnalyzing={isAnalyzing}
          onRunATS={handleRunATS}
          onEditCv={() => setActiveTab("editor")}
          onQuickAddSkill={handleQuickAddSkill}
          structuralAudit={structuralAudit}
          skillGap={skillGap}
          factCheck={factCheck}
          atsResult={atsResult}
        />
      )}

      {/* Tab: Versions */}
      {activeTab === "versions" && (
        <div className="space-y-5 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.cv.savedCvVersions}{" "}
                <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                  ({versions.length})
                </span>
              </h3>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.savedCvVersionsDesc}
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => {
                const name = `Tailored for New Role (${fmt.formatDate(new Date())})`;
                handleSaveVersion(name);
              }}
              className="self-start"
            >
              <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.cv.saveCurrentAsNew}</span>
            </Button>
          </div>

          {versions.length === 0 ? (
            <Card className="border-dashed p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]">
                <FileText className="h-4 w-4 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.savedCvVersions}
                </h4>
                <p className="text-xs text-[#525252] dark:text-[#a1a1a6] max-w-sm">
                  {t.cv.savedCvVersionsDesc}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  const name = `Tailored CV (${fmt.formatDate(new Date())})`;
                  handleSaveVersion(name);
                }}
              >
                <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.cv.saveCurrentAsNew}</span>
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {versions.map((v) => (
                <Card
                  key={v.id}
                  className={`p-5 space-y-4 transition-colors duration-150 ${
                    v.name === activeVersionName
                      ? "border-[#0f766e]/40 dark:border-[#2dd4bf]/40 bg-[#0f766e]/[0.04] dark:bg-[#2dd4bf]/[0.04]"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed] line-clamp-2">
                        {v.name}
                      </h4>
                      <p className="text-xs text-[#0f766e] dark:text-[#2dd4bf]">
                        {v.targetRole || v.data.personal.title}
                      </p>
                    </div>
                    {v.name === activeVersionName && (
                      <Badge variant="accent" className="shrink-0">
                        {t.cv.activeVersionBadge}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#737373] dark:text-[#85858b] font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{v.updatedAt}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicateVersion(v)}
                        className="h-8 w-8 p-0"
                        title={t.cv.duplicateVersion}
                      >
                        <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                      </Button>
                      {versions.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteVersion(v.id)}
                          className="h-8 w-8 p-0 hover:text-[#dc2626] dark:hover:text-[#e5484d]"
                          title={t.cv.deleteVersion}
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                        </Button>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant={v.name === activeVersionName ? "default" : "outline"}
                      onClick={() => handleLoadVersion(v)}
                    >
                      <span>{v.name === activeVersionName ? t.cv.activeVersionBadge : t.cv.loadIntoEditor}</span>
                      <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
