"use client";

import * as React from "react";
import {
  X,
  Copy,
  Check,
  FileText,
  HelpCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Application } from "@/types/database";
import { AIProviderName, DEFAULT_AI_MODELS, InterviewPrepResponse, normalizeModelId } from "@/lib/ai/types";
import { useI18n } from "@/components/providers/I18nProvider";

interface CoverLetterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  application?: Application | null;
}

export function CoverLetterDialog({
  isOpen,
  onClose,
  application,
}: CoverLetterDialogProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = React.useState<"cover-letter" | "interview-prep">("cover-letter");
  const [tone, setTone] = React.useState<"professional" | "enthusiastic" | "concise">("professional");
  const [isGeneratingCL, setIsGeneratingCL] = React.useState(false);
  const [coverLetter, setCoverLetter] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Interview Prep State
  const [isGeneratingPrep, setIsGeneratingPrep] = React.useState(false);
  const [prepData, setPrepData] = React.useState<InterviewPrepResponse | null>(null);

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

  const handleGenerateCoverLetter = async () => {
    if (!application) return;

    setIsGeneratingCL(true);
    setError(null);

    try {
      const { apiKey, provider, model } = getSavedAISettings();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cover-letter",
          apiKey,
          provider,
          model,
          jobTitle: application.job_title,
          companyName: application.company_id,
          jobDescription: application.notes || "",
          tone,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate Cover Letter");
      }

      const data = await res.json();
      setCoverLetter(data.coverLetter || "");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate cover letter. Check your API key in Settings.");
    } finally {
      setIsGeneratingCL(false);
    }
  };

  const handleGenerateInterviewPrep = async () => {
    if (!application) return;

    setIsGeneratingPrep(true);
    try {
      const { apiKey, provider, model } = getSavedAISettings();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "interview-prep",
          apiKey,
          provider,
          model,
          jobTitle: application.job_title,
          companyName: application.company_id,
          jobDescription: application.notes || "",
        }),
      });

      if (!res.ok) throw new Error("Failed to generate Interview Prep");
      const data = await res.json();
      setPrepData(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsGeneratingPrep(false);
    }
  };

  React.useEffect(() => {
    if (isOpen && application) {
      handleGenerateCoverLetter();
      setPrepData(null);
    }
  }, [isOpen, application, tone]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <FileText className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.applications.generateCoverLetter}</span>
            </h2>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {application?.job_title} at{" "}
              <span className="font-medium text-[#171717] dark:text-[#ededed]">
                {application?.company_id}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-black/[0.08] dark:border-white/[0.08] gap-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("cover-letter")}
            className={`pb-3 border-b-2 flex items-center gap-2 transition-colors duration-150 ${
              activeTab === "cover-letter"
                ? "border-[#0f766e] text-[#0f766e] dark:border-[#2dd4bf] dark:text-[#2dd4bf]"
                : "border-transparent text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <FileText className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.applications.coverLetterTab}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("interview-prep");
              if (!prepData) handleGenerateInterviewPrep();
            }}
            className={`pb-3 border-b-2 flex items-center gap-2 transition-colors duration-150 ${
              activeTab === "interview-prep"
                ? "border-[#0f766e] text-[#0f766e] dark:border-[#2dd4bf] dark:text-[#2dd4bf]"
                : "border-transparent text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.applications.interviewPrepTab}</span>
          </button>
        </div>

        {/* Tab 1: Cover Letter */}
        {activeTab === "cover-letter" && (
          <div className="space-y-4">
            {/* Tone Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08]">
              <div className="text-xs text-[#525252] dark:text-[#a1a1a6] font-medium">
                {t.applications.toneLabel}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "professional", label: t.applications.toneProfessional },
                  { id: "enthusiastic", label: t.applications.toneEnthusiastic },
                  { id: "concise", label: t.applications.toneConcise },
                ].map((tOpt) => (
                  <button
                    key={tOpt.id}
                    type="button"
                    onClick={() => {
                      setTone(tOpt.id as any);
                    }}
                    className={`h-8 rounded-[8px] border px-3 text-xs font-medium capitalize transition-colors duration-150 ${
                      tone === tOpt.id
                        ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/40 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                        : "border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                    }`}
                  >
                    {tOpt.label}
                  </button>
                ))}
              </div>
              <Button
                size="sm"
                onClick={handleGenerateCoverLetter}
                disabled={isGeneratingCL}
              >
                {isGeneratingCL ? (
                  <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 stroke-[1.5]" />
                )}
                <span>{isGeneratingCL ? t.applications.generatingCL : t.applications.regenerateCL}</span>
              </Button>
            </div>

            {/* Result Area */}
            <div className="space-y-2">
              {error && (
                <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs text-[#dc2626] dark:text-[#e5484d]">
                  {error}
                </div>
              )}
              <textarea
                rows={12}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="w-full rounded-[12px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-4 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] leading-relaxed font-sans transition-colors duration-150"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
              <span className="text-xs text-[#737373] dark:text-[#85858b]">
                {t.applications.clickToTweak}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onClose}>
                  {t.common.close}
                </Button>
                <Button onClick={handleCopy} size="sm">
                  {copied ? (
                    <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                  )}
                  <span>{copied ? t.applications.copiedClipboard : t.applications.copyClipboard}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Interview Prep */}
        {activeTab === "interview-prep" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08]">
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                {t.applications.prepOverview}
              </p>
              <Button
                size="sm"
                onClick={handleGenerateInterviewPrep}
                disabled={isGeneratingPrep}
              >
                {isGeneratingPrep ? (
                  <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 stroke-[1.5]" />
                )}
                <span>{isGeneratingPrep ? t.applications.preparingPrep : t.applications.regeneratePrep}</span>
              </Button>
            </div>

            {isGeneratingPrep ? (
              <div className="flex items-center justify-center py-12 gap-2 text-xs text-[#737373] dark:text-[#85858b]">
                <Loader2 className="h-4 w-4 stroke-[1.5] animate-spin text-[#0f766e] dark:text-[#2dd4bf]" />
                <span>{t.applications.preparingPrep}</span>
              </div>
            ) : prepData ? (
              <div className="space-y-3 max-h-[50vh] overflow-y-auto">
                {prepData.overview && (
                  <div className="text-xs text-[#171717] dark:text-[#ededed] bg-[#0f766e]/10 dark:bg-[#2dd4bf]/10 p-3 rounded-[12px] border border-[#0f766e]/25 dark:border-[#2dd4bf]/25">
                    {prepData.overview}
                  </div>
                )}

                {prepData.questions?.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={q.category === "technical" ? "accent" : "secondary"}
                        className="capitalize"
                      >
                        {q.category}
                      </Badge>
                      <span className="text-xs font-medium font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        Question {idx + 1}
                      </span>
                    </div>

                    <h4 className="text-xs font-medium text-[#171717] dark:text-[#ededed] leading-snug">
                      &quot;{q.question}&quot;
                    </h4>

                    {q.suggestedTalkingPoints && q.suggestedTalkingPoints.length > 0 && (
                      <div className="pt-1 space-y-1">
                        <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                          {t.applications.suggestedTalkingPoints}
                        </span>
                        <ul className="list-disc ml-4 text-xs text-[#525252] dark:text-[#a1a1a6] space-y-1 leading-relaxed">
                          {q.suggestedTalkingPoints.map((point, pIdx) => (
                            <li key={pIdx}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex justify-end pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button variant="outline" size="sm" onClick={onClose}>
                {t.common.close}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
