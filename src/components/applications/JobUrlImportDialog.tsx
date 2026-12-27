"use client";

import * as React from "react";
import {
  X,
  Link as LinkIcon,
  ArrowRight,
  Loader2,
  Building2,
  Search,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Application } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";
import {
  AtsBoardJob,
  CURATED_ATS_EMPLOYERS,
} from "@/lib/career-intel/ats-boards";

interface JobUrlImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onJobImported: (job: Application) => void;
}

export function JobUrlImportDialog({
  isOpen,
  onClose,
  onJobImported,
}: JobUrlImportDialogProps) {
  const { t } = useI18n();
  const titleId = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [mode, setMode] = React.useState<"url" | "ats">("url");

  // Single URL state
  const [url, setUrl] = React.useState("");
  const [isParsing, setIsParsing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // ATS Board scanner state
  const [selectedSlug, setSelectedSlug] = React.useState(CURATED_ATS_EMPLOYERS[0].slug);
  const [customBoardUrl, setCustomBoardUrl] = React.useState("");
  const [roleQuery, setRoleQuery] = React.useState("");
  const [isScanning, setIsScanning] = React.useState(false);
  const [boardJobs, setBoardJobs] = React.useState<AtsBoardJob[] | null>(null);
  const [scanError, setScanError] = React.useState<string | null>(null);

  // Sync open state with native modal <dialog>
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Progressive-enhancement fallback for Safari where `closedby="any"` is not yet supported
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const handleParseAndImport = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsParsing(true);
    setError(null);

    try {
      const res = await fetch("/api/integrations/extension", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "parse-url",
          url: url.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed to parse URL");
      const data = await res.json();

      if (data.ok && data.job) {
        onJobImported(data.job);
        onClose();
      } else {
        throw new Error(data.error || "Failed to extract job");
      }
    } catch {
      setError(t.integrations.importedError);
    } finally {
      setIsParsing(false);
    }
  };

  const handleScanBoard = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsScanning(true);
    setScanError(null);

    try {
      const employer = CURATED_ATS_EMPLOYERS.find((item) => item.slug === selectedSlug);
      const payload = customBoardUrl.trim()
        ? { boardUrl: customBoardUrl.trim(), query: roleQuery.trim(), limit: 30 }
        : {
            provider: employer?.provider || "greenhouse",
            slug: employer?.slug || selectedSlug,
            company: employer?.company,
            query: roleQuery.trim(),
            limit: 30,
          };

      const res = await fetch("/api/jobs/ats-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to scan ATS board");
      }

      setBoardJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : "Failed to scan ATS board");
      setBoardJobs(null);
    } finally {
      setIsScanning(false);
    }
  };

  const handleImportBoardJob = (job: AtsBoardJob) => {
    const nowIso = new Date().toISOString();
    const mapped: Application = {
      id: `app-${Date.now()}`,
      profile_id: "",
      company_id: job.company,
      company_name: job.company,
      cv_id: null,
      recruiter_job_id: null,
      job_title: job.title,
      job_url: job.url,
      job_description: null,
      status: "wishlist",
      custom_status_id: null,
      source: "company_site",
      work_format: job.workFormat,
      job_location: job.location,
      salary_min: null,
      salary_max: null,
      salary_currency: "EUR",
      priority: 3,
      notes: job.department ? `Department: ${job.department}` : null,
      cover_letter: null,
      applied_at: null,
      next_interview_at: null,
      deadline_at: null,
      ats_score: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    onJobImported(mapped);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen) onClose();
      }}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl backdrop:bg-black/50 dark:backdrop:bg-black/70 backdrop:backdrop-blur-[2px]"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            {mode === "url" ? (
              <LinkIcon className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            ) : (
              <Building2 className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            )}
            <h2
              id={titleId}
              className="text-base font-medium text-[#171717] dark:text-[#ededed]"
            >
              {t.integrations.importJobUrl}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex h-9 items-center rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-1 gap-1">
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`flex-1 inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
              mode === "url"
                ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <LinkIcon className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.applications.intel.tabJobUrl}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("ats")}
            className={`flex-1 inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
              mode === "ats"
                ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <Building2 className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.applications.intel.tabAtsBoards}</span>
          </button>
        </div>

        {mode === "url" ? (
          <>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.integrations.importJobUrlDesc}
            </p>

            <form onSubmit={handleParseAndImport} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Job URL (LinkedIn / Indeed / Glassdoor) *
                </label>
                <Input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/jobs/view/..."
                  className="text-xs"
                  autoFocus
                />
              </div>

              {error && (
                <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs text-[#dc2626] dark:text-[#e5484d]">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => dialogRef.current?.close()}
                >
                  {t.common.cancel}
                </Button>
                <Button type="submit" size="sm" disabled={isParsing}>
                  {isParsing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                      <span>{t.integrations.parsingUrl}</span>
                    </>
                  ) : (
                    <>
                      <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{t.integrations.parseUrlBtn}</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.applications.intel.scanHint}
            </p>

            <form onSubmit={handleScanBoard} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.applications.intel.selectEmployer}
                </label>
                <select
                  value={selectedSlug}
                  onChange={(e) => {
                    setSelectedSlug(e.target.value);
                    setCustomBoardUrl("");
                  }}
                  className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                >
                  {CURATED_ATS_EMPLOYERS.map((emp) => (
                    <option key={`${emp.provider}-${emp.slug}`} value={emp.slug}>
                      {emp.company} — {emp.region} ({emp.provider})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.applications.intel.customBoardUrl}
                </label>
                <Input
                  type="url"
                  value={customBoardUrl}
                  onChange={(e) => setCustomBoardUrl(e.target.value)}
                  placeholder="https://boards.greenhouse.io/company"
                  className="text-xs"
                />
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
                  <Input
                    value={roleQuery}
                    onChange={(e) => setRoleQuery(e.target.value)}
                    placeholder={t.applications.intel.roleFilter}
                    className="pl-8 text-xs h-9"
                  />
                </div>
                <Button type="submit" size="sm" disabled={isScanning} className="h-9 shrink-0">
                  {isScanning ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                      <span>{t.applications.intel.scanning}</span>
                    </>
                  ) : (
                    <span>{t.applications.intel.scanBtn}</span>
                  )}
                </Button>
              </div>
            </form>

            {scanError && (
              <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs text-[#dc2626] dark:text-[#e5484d]">
                {scanError}
              </div>
            )}

            {boardJobs && (
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {boardJobs.length === 0 ? (
                  <div className="rounded-[8px] border border-dashed border-black/[0.08] dark:border-white/[0.08] p-6 text-center text-xs text-[#737373] dark:text-[#85858b]">
                    {t.applications.intel.noBoardJobs}
                  </div>
                ) : (
                  boardJobs.map((job) => (
                    <div
                      key={job.id}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-medium text-[#171717] dark:text-[#ededed] truncate">
                          {job.title}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#737373] dark:text-[#85858b]">
                          <span className="truncate">{job.location}</span>
                          <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                            {job.workFormat}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleImportBoardJob(job)}
                        className="h-7 px-2.5 text-xs shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
                        <span>{t.applications.intel.importRole}</span>
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => dialogRef.current?.close()}
              >
                {t.common.cancel}
              </Button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
