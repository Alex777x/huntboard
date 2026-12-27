"use client";

import * as React from "react";
import {
  User,
  Briefcase,
  GraduationCap,
  SlidersHorizontal,
  Plus,
  Trash2,
  Languages,
  Save,
  Check,
  Shield,
  FileText,
  Loader2,
  BookmarkPlus,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { CVData, ExperienceItem } from "@/types/cv";
import { useI18n } from "@/components/providers/I18nProvider";
import { CVSecondaryTabs } from "@/components/cv/CVSecondaryTabs";
import { AIProviderName, DEFAULT_AI_MODELS, normalizeModelId } from "@/lib/ai/types";

interface CVFormEditorProps {
  cvData: CVData;
  onChange: (data: CVData) => void;
  onSaveVersion?: (versionName: string) => void;
}

export function CVFormEditor({ cvData, onChange, onSaveVersion }: CVFormEditorProps) {
  const { t, fmt } = useI18n();
  const [activeTab, setActiveTab] = React.useState<
    "personal" | "experience" | "skills" | "languages" | "education" | "gdpr"
  >("personal");
  const [saved, setSaved] = React.useState(false);

  // Save Version Dialog
  const [isSaveModalOpen, setIsSaveModalOpen] = React.useState(false);
  const [versionNameInput, setVersionNameInput] = React.useState("");

  // AI Summary Modal
  const [isSummaryModalOpen, setIsSummaryModalOpen] = React.useState(false);
  const [isOptimizingSummary, setIsOptimizingSummary] = React.useState(false);
  const [summaryTone, setSummaryTone] = React.useState<"professional" | "leadership" | "technical">("professional");
  const [generatedSummary, setGeneratedSummary] = React.useState("");

  // AI Bullets Modal
  const [bulletsModalTarget, setBulletsModalTarget] = React.useState<{ expId: string; pIdx: number } | null>(null);
  const [isEnhancingBullets, setIsEnhancingBullets] = React.useState(false);
  const [originalBulletsText, setOriginalBulletsText] = React.useState("");
  const [generatedBulletsText, setGeneratedBulletsText] = React.useState("");

  // AI Skills Extractor Modal
  const [isSkillsModalOpen, setIsSkillsModalOpen] = React.useState(false);
  const [isExtractingSkills, setIsExtractingSkills] = React.useState(false);
  const [extractedSkillsList, setExtractedSkillsList] = React.useState<string[]>([]);
  const [selectedSkillsToAdd, setSelectedSkillsToAdd] = React.useState<string[]>([]);

  const getSavedAISettings = () => {
    if (typeof window === "undefined") {
      return { apiKey: "", provider: "openai", model: DEFAULT_AI_MODELS.openai };
    }
    const provider = (localStorage.getItem("huntboard_ai_provider") || "openai") as AIProviderName;
    return {
      apiKey: "",
      provider,
      model: normalizeModelId(provider, localStorage.getItem("huntboard_ai_model")),
    };
  };

  const handleOpenSaveModal = () => {
    const defaultName = `Tailored for ${cvData.personal.title || "Role"} (${fmt.formatDate(new Date())})`;
    setVersionNameInput(defaultName);
    setIsSaveModalOpen(true);
  };

  const handleConfirmSaveVersion = () => {
    const finalName = versionNameInput.trim() || `CV Version (${fmt.formatDate(new Date())})`;
    onSaveVersion?.(finalName);
    setIsSaveModalOpen(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  // AI: Open Summary Modal & Generate
  const handleOpenSummaryAI = async (tone = summaryTone) => {
    setIsSummaryModalOpen(true);
    setIsOptimizingSummary(true);
    try {
      const { apiKey, provider, model } = getSavedAISettings();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "optimize-summary",
          apiKey,
          provider,
          model,
          cvData,
          targetRole: cvData.personal.title,
          tone,
        }),
      });

      if (!res.ok) throw new Error("AI summary generation failed");
      const data = await res.json();
      setGeneratedSummary(data.summary || "");
    } catch (err) {
      console.error("AI Summary error:", err);
    } finally {
      setIsOptimizingSummary(false);
    }
  };

  const handleApplySummary = () => {
    if (generatedSummary) {
      handlePersonalChange("summary", generatedSummary);
    }
    setIsSummaryModalOpen(false);
  };

  // AI: Open Bullets Modal & Enhance
  const handleOpenBulletsAI = async (expId: string, pIdx: number) => {
    const exp = cvData.experience.find((e) => e.id === expId);
    if (!exp || !exp.projects?.[pIdx]) return;

    const raw = exp.projects[pIdx].highlights?.join("\n") || "";
    setOriginalBulletsText(raw);
    setBulletsModalTarget({ expId, pIdx });
    setIsEnhancingBullets(true);

    try {
      const { apiKey, provider, model } = getSavedAISettings();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enhance-bullets",
          apiKey,
          provider,
          model,
          textToEnhance: raw,
          jobTitle: exp.role,
        }),
      });

      if (!res.ok) throw new Error("AI bullet enhancement failed");
      const data = await res.json();
      setGeneratedBulletsText(data.enhanced || "");
    } catch (err) {
      console.error("AI Bullets error:", err);
    } finally {
      setIsEnhancingBullets(false);
    }
  };

  const handleApplyBullets = () => {
    if (bulletsModalTarget && generatedBulletsText) {
      handleUpdateProjectHighlights(
        bulletsModalTarget.expId,
        bulletsModalTarget.pIdx,
        generatedBulletsText
      );
    }
    setBulletsModalTarget(null);
  };

  // AI: Open Skills Extractor
  const handleOpenSkillsAI = async () => {
    setIsSkillsModalOpen(true);
    setIsExtractingSkills(true);
    try {
      const { apiKey, provider, model } = getSavedAISettings();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "extract-skills",
          apiKey,
          provider,
          model,
          cvData,
        }),
      });

      if (!res.ok) throw new Error("Skill extraction failed");
      const data = await res.json();
      const skills = (data.skills as string[]) || [];
      const newSkills = skills.filter((s) => !cvData.skills.includes(s));
      setExtractedSkillsList(newSkills);
      setSelectedSkillsToAdd(newSkills);
    } catch (err) {
      console.error("AI extract skills error:", err);
    } finally {
      setIsExtractingSkills(false);
    }
  };

  const handleApplyExtractedSkills = () => {
    if (selectedSkillsToAdd.length > 0) {
      const updated = Array.from(new Set([...cvData.skills, ...selectedSkillsToAdd]));
      onChange({ ...cvData, skills: updated });
    }
    setIsSkillsModalOpen(false);
  };

  // Personal info update
  const handlePersonalChange = (field: keyof CVData["personal"], value: string) => {
    onChange({
      ...cvData,
      personal: {
        ...cvData.personal,
        [field]: value,
      },
    });
  };

  // Experience
  const handleAddExperience = () => {
    const newExp: ExperienceItem = {
      id: `exp-${crypto.randomUUID()}`,
      company: "Company Name",
      companyDescription: "Description of the company and business domain.",
      role: "Software Engineer",
      location: "Location",
      startDate: "May 2025",
      endDate: "Present",
      current: true,
      description: "",
      projects: [
        {
          name: "Project Name: Brief project description.",
          highlights: [
            "Development of key features and business logic.",
            "Optimized system performance and improved unit test coverage.",
          ],
        },
      ],
      technologies: ["Java", "Spring Boot"],
    };
    onChange({
      ...cvData,
      experience: [newExp, ...cvData.experience],
    });
  };

  const handleUpdateExperience = (id: string, updates: Partial<ExperienceItem>) => {
    onChange({
      ...cvData,
      experience: cvData.experience.map((exp) =>
        exp.id === id ? { ...exp, ...updates } : exp
      ),
    });
  };

  const handleDeleteExperience = (id: string) => {
    onChange({
      ...cvData,
      experience: cvData.experience.filter((exp) => exp.id !== id),
    });
  };

  const handleAddProjectToExperience = (expId: string) => {
    const exp = cvData.experience.find((e) => e.id === expId);
    if (!exp) return;

    const updatedProjects = [
      ...(exp.projects || []),
      {
        name: "New Project: Description",
        highlights: ["Implemented key functionality.", "Collaborated across teams."],
      },
    ];

    handleUpdateExperience(expId, { projects: updatedProjects });
  };

  const handleUpdateProjectName = (expId: string, pIdx: number, newName: string) => {
    const exp = cvData.experience.find((e) => e.id === expId);
    if (!exp || !exp.projects) return;

    const updatedProjects = [...exp.projects];
    updatedProjects[pIdx] = { ...updatedProjects[pIdx], name: newName };
    handleUpdateExperience(expId, { projects: updatedProjects });
  };

  const handleUpdateProjectHighlights = (
    expId: string,
    pIdx: number,
    text: string
  ) => {
    const exp = cvData.experience.find((e) => e.id === expId);
    if (!exp || !exp.projects) return;

    // Preserve newlines so user can press Enter and format freely
    const highlights = text.split("\n");

    const updatedProjects = [...exp.projects];
    updatedProjects[pIdx] = { ...updatedProjects[pIdx], highlights };
    handleUpdateExperience(expId, { projects: updatedProjects });
  };

  const handleDeleteProjectFromExperience = (expId: string, pIdx: number) => {
    const exp = cvData.experience.find((e) => e.id === expId);
    if (!exp || !exp.projects) return;

    const updatedProjects = exp.projects.filter((_, i) => i !== pIdx);
    handleUpdateExperience(expId, { projects: updatedProjects });
  };

  return (
    <Card className="p-5 space-y-5 relative">
      {/* 1. Save Version Modal */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#19191b] rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.saveVersionModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
              {t.cv.saveVersionModalDesc}
            </p>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.versionNameLabel}
              </label>
              <Input
                value={versionNameInput}
                onChange={(e) => setVersionNameInput(e.target.value)}
                placeholder={t.cv.versionNamePlaceholder}
                className="text-xs"
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSaveModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button size="sm" onClick={handleConfirmSaveVersion}>
                <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.cv.saveVersionBtn}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 2. AI Summary Before / After Modal */}
      {isSummaryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#19191b] rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] max-w-2xl w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.summaryModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSummaryModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Tone selector */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#525252] dark:text-[#a1a1a6] font-medium">
                {t.cv.summaryToneLabel}
              </span>
              {[
                { id: "professional", label: t.cv.toneProfessional },
                { id: "leadership", label: t.cv.toneLeadership },
                { id: "technical", label: t.cv.toneTechnical },
              ].map((tOpt) => (
                <button
                  key={tOpt.id}
                  type="button"
                  onClick={() => {
                    setSummaryTone(tOpt.id as any);
                    handleOpenSummaryAI(tOpt.id as any);
                  }}
                  className={`h-8 px-3 rounded-[8px] border text-xs font-medium transition-colors duration-150 ${
                    summaryTone === tOpt.id
                      ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/40 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                      : "border-black/[0.10] dark:border-white/[0.10] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                  }`}
                >
                  {tOpt.label}
                </button>
              ))}
            </div>

            {/* Before / After Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.cv.originalSummary}
                </div>
                <div className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed min-h-[140px] max-h-[220px] overflow-y-auto">
                  {cvData.personal.summary || (
                    <span className="text-[#737373] dark:text-[#85858b]">Empty summary</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                    {t.cv.aiSuggestedSummary}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenSummaryAI(summaryTone)}
                    disabled={isOptimizingSummary}
                    className="text-xs text-[#525252] dark:text-[#a1a1a6] hover:text-[#0f766e] dark:hover:text-[#2dd4bf] flex items-center gap-1 transition-colors duration-150"
                  >
                    <RefreshCw className={`h-3 w-3 stroke-[1.5] ${isOptimizingSummary ? "animate-spin" : ""}`} />
                    <span>{t.cv.regenerateBtn}</span>
                  </button>
                </div>
                <div className="rounded-[12px] border border-[#0f766e]/25 dark:border-[#2dd4bf]/25 bg-[#0f766e]/[0.05] dark:bg-[#2dd4bf]/[0.05] p-4 text-xs text-[#171717] dark:text-[#ededed] leading-relaxed min-h-[140px] max-h-[220px] overflow-y-auto">
                  {isOptimizingSummary ? (
                    <div className="flex items-center justify-center h-full text-[#737373] dark:text-[#85858b] gap-2 py-8">
                      <Loader2 className="h-4 w-4 stroke-[1.5] animate-spin text-[#0f766e] dark:text-[#2dd4bf]" />
                      <span>{t.cv.optimizingBtn}</span>
                    </div>
                  ) : (
                    generatedSummary
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSummaryModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button
                size="sm"
                disabled={isOptimizingSummary || !generatedSummary}
                onClick={handleApplySummary}
              >
                <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.cv.applySummaryBtn}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. AI Bullets Before / After Modal */}
      {bulletsModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#19191b] rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] max-w-3xl w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.bulletsModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBulletsModalTarget(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.bulletsModalDesc}
            </p>

            {/* Before / After Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.cv.originalBullets}
                </div>
                <div className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 text-xs font-mono text-[#525252] dark:text-[#a1a1a6] leading-relaxed min-h-[160px] max-h-[260px] overflow-y-auto whitespace-pre-wrap">
                  {originalBulletsText || (
                    <span className="text-[#737373] dark:text-[#85858b] font-sans">No bullets typed</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                    {t.cv.aiEnhancedBullets}
                  </span>
                </div>
                <div className="rounded-[12px] border border-[#0f766e]/25 dark:border-[#2dd4bf]/25 bg-[#0f766e]/[0.05] dark:bg-[#2dd4bf]/[0.05] p-4 text-xs font-mono text-[#171717] dark:text-[#ededed] leading-relaxed min-h-[160px] max-h-[260px] overflow-y-auto whitespace-pre-wrap">
                  {isEnhancingBullets ? (
                    <div className="flex items-center justify-center h-full text-[#737373] dark:text-[#85858b] gap-2 py-10 font-sans">
                      <Loader2 className="h-4 w-4 stroke-[1.5] animate-spin text-[#0f766e] dark:text-[#2dd4bf]" />
                      <span>{t.cv.enhancingBtn}</span>
                    </div>
                  ) : (
                    generatedBulletsText
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBulletsModalTarget(null)}
              >
                {t.common.cancel}
              </Button>
              <Button
                size="sm"
                disabled={isEnhancingBullets || !generatedBulletsText}
                onClick={handleApplyBullets}
              >
                <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.cv.applyBulletsBtn}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. AI Skills Extractor Modal */}
      {isSkillsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#19191b] rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.skillsModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSkillsModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.skillsModalDesc}
            </p>

            {isExtractingSkills ? (
              <div className="flex items-center justify-center py-10 gap-2 text-xs text-[#737373] dark:text-[#85858b]">
                <Loader2 className="h-4 w-4 stroke-[1.5] animate-spin text-[#0f766e] dark:text-[#2dd4bf]" />
                <span>{t.cv.extractingSkillsBtn}</span>
              </div>
            ) : extractedSkillsList.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#737373] dark:text-[#85858b]">
                {t.cv.noNewSkills}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-[220px] overflow-y-auto p-1">
                {extractedSkillsList.map((skill) => {
                  const isSelected = selectedSkillsToAdd.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedSkillsToAdd(selectedSkillsToAdd.filter((s) => s !== skill));
                        } else {
                          setSelectedSkillsToAdd([...selectedSkillsToAdd, skill]);
                        }
                      }}
                      className={`h-8 text-xs px-3 rounded-[8px] border transition-colors duration-150 inline-flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-[#0f766e] text-white border-[#0f766e] dark:bg-[#2dd4bf] dark:text-[#042f2e] dark:border-[#2dd4bf] font-medium"
                          : "bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-black/[0.08] dark:border-white/[0.08]"
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3 w-3 stroke-[1.5]" />
                      ) : (
                        <Plus className="h-3 w-3 stroke-[1.5]" />
                      )}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSkillsModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button
                size="sm"
                disabled={isExtractingSkills || selectedSkillsToAdd.length === 0}
                onClick={handleApplyExtractedSkills}
              >
                <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>
                  {t.cv.addSelectedSkillsBtn}{" "}
                  <span className="font-mono tabular-nums">({selectedSkillsToAdd.length})</span>
                </span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
        <div className="flex flex-wrap gap-1 text-xs">
          {[
            { id: "personal", label: t.cv.formTabs.personal, icon: User },
            { id: "experience", label: t.cv.formTabs.experience, icon: Briefcase },
            { id: "skills", label: t.cv.formTabs.skills, icon: SlidersHorizontal },
            { id: "languages", label: t.cv.formTabs.languages, icon: Languages },
            { id: "education", label: t.cv.formTabs.education, icon: GraduationCap },
            { id: "gdpr", label: t.cv.formTabs.gdpr, icon: Shield },
          ].map((tab) => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              variant={activeTab === tab.id ? "default" : "ghost"}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className="h-8 px-3 text-xs gap-1.5"
            >
              <tab.icon className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{tab.label}</span>
            </Button>
          ))}
        </div>

        <Button onClick={handleOpenSaveModal} size="sm" variant="accent">
          {saved ? (
            <Check className="h-3.5 w-3.5 stroke-[1.5]" />
          ) : (
            <BookmarkPlus className="h-3.5 w-3.5 stroke-[1.5]" />
          )}
          <span>{saved ? t.cv.savedBtn : t.cv.saveBtn}</span>
        </Button>
      </div>

      {/* Tab: Personal & Summary */}
      {activeTab === "personal" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.fullName}
              </label>
              <Input
                value={cvData.personal.fullName}
                onChange={(e) => handlePersonalChange("fullName", e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.title}
              </label>
              <Input
                value={cvData.personal.title}
                onChange={(e) => handlePersonalChange("title", e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.email}
              </label>
              <Input
                type="email"
                value={cvData.personal.email}
                onChange={(e) => handlePersonalChange("email", e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.phone}
              </label>
              <Input
                value={cvData.personal.phone || ""}
                onChange={(e) => handlePersonalChange("phone", e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.location}
              </label>
              <Input
                value={cvData.personal.location || ""}
                onChange={(e) => handlePersonalChange("location", e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.linkedin}
              </label>
              <Input
                value={cvData.personal.linkedinUrl || ""}
                onChange={(e) => handlePersonalChange("linkedinUrl", e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.github}
              </label>
              <Input
                value={cvData.personal.githubUrl || ""}
                onChange={(e) => handlePersonalChange("githubUrl", e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          {/* Professional Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.personal.summary}
              </label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleOpenSummaryAI()}
              >
                <FileText className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>Optimize summary</span>
              </Button>
            </div>
            <textarea
              rows={6}
              value={cvData.personal.summary || ""}
              onChange={(e) => handlePersonalChange("summary", e.target.value)}
              className="w-full min-h-[152px] rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] leading-relaxed transition-colors duration-150"
              placeholder={t.cv.personal.summaryPlaceholder}
            />
          </div>
        </div>
      )}

      {/* Tab: Experience */}
      {activeTab === "experience" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.experience.subtitle}
            </span>
            <Button type="button" size="sm" onClick={handleAddExperience}>
              <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.cv.experience.addExperience}</span>
            </Button>
          </div>

          {cvData.experience.map((exp) => (
            <div
              key={exp.id}
              className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => handleDeleteExperience(exp.id)}
                className="absolute top-3 right-3 inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] transition-colors duration-150"
                title="Delete company"
              >
                <Trash2 className="h-4 w-4 stroke-[1.5]" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.experience.role}
                  </label>
                  <Input
                    value={exp.role}
                    onChange={(e) => handleUpdateExperience(exp.id, { role: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.experience.dates}
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Start date"
                      value={exp.startDate}
                      onChange={(e) => handleUpdateExperience(exp.id, { startDate: e.target.value })}
                      className="bg-white dark:bg-[#19191b] text-xs h-8"
                    />
                    <Input
                      placeholder="End date / Present"
                      value={exp.current ? "Present" : exp.endDate || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleUpdateExperience(exp.id, {
                          endDate: val,
                          current: val.toLowerCase() === "present",
                        });
                      }}
                      className="bg-white dark:bg-[#19191b] text-xs h-8"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.experience.company}
                  </label>
                  <Input
                    value={exp.company}
                    onChange={(e) => handleUpdateExperience(exp.id, { company: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.experience.location}
                  </label>
                  <Input
                    value={exp.location || ""}
                    onChange={(e) => handleUpdateExperience(exp.id, { location: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs h-8"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.cv.experience.companyDescription}
                </label>
                <Input
                  value={exp.companyDescription || ""}
                  placeholder={t.cv.experience.companyDescPlaceholder}
                  onChange={(e) => handleUpdateExperience(exp.id, { companyDescription: e.target.value })}
                  className="bg-white dark:bg-[#19191b] text-xs h-8"
                />
              </div>

              {/* Projects List under this company */}
              <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                    {t.cv.experience.projectsTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddProjectToExperience(exp.id)}
                    className="text-xs text-[#0f766e] dark:text-[#2dd4bf] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t.cv.experience.addProject}</span>
                  </button>
                </div>

                {exp.projects?.map((proj, pIdx) => (
                  <div
                    key={pIdx}
                    className="rounded-[8px] bg-white dark:bg-[#19191b] p-4 border border-black/[0.08] dark:border-white/[0.08] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        value={proj.name}
                        placeholder={t.cv.experience.projectNamePlaceholder}
                        onChange={(e) => handleUpdateProjectName(exp.id, pIdx, e.target.value)}
                        className="text-xs h-8 font-medium flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteProjectFromExperience(exp.id, pIdx)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] shrink-0 transition-colors duration-150"
                      >
                        <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                      </button>
                    </div>

                    {/* Bullet points with XYZ Formula Enhancer */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-[#525252] dark:text-[#a1a1a6] font-medium">
                          {t.cv.experience.bulletsLabel}
                        </label>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenBulletsAI(exp.id, pIdx)}
                          className="h-7 px-2 text-xs gap-1.5"
                        >
                          <FileText className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>Refine with XYZ formula</span>
                        </Button>
                      </div>
                      <textarea
                        rows={6}
                        value={proj.highlights?.join("\n") || ""}
                        onChange={(e) => handleUpdateProjectHighlights(exp.id, pIdx, e.target.value)}
                        placeholder={t.cv.experience.bulletsPlaceholder}
                        className="w-full min-h-[152px] rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-[#f4f4f5] dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] font-mono leading-relaxed transition-colors duration-150"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <CVSecondaryTabs
        activeTab={activeTab}
        cvData={cvData}
        onChange={onChange}
        onOpenSkillsAI={handleOpenSkillsAI}
      />
    </Card>
  );
}
