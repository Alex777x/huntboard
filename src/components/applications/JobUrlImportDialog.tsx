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
  AtsProvider,
  CURATED_ATS_EMPLOYERS,
} from "@/lib/career-intel/ats-boards";

interface EmployerOption {
  company: string;
  provider: AtsProvider;
  slug: string;
  region: "eu" | "us" | "global";
  regionHost: "eu" | "global";
}

const FALLBACK_OPTIONS: EmployerOption[] = CURATED_ATS_EMPLOYERS.map((emp) => ({
  company: emp.company,
  provider: emp.provider,
  slug: emp.slug,
  region: emp.eu ? "eu" : "global",
  regionHost: "global",
}));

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

  // Searchable employer catalog state (server-side 13k+ directory with client fallback)
  const [employerQuery, setEmployerQuery] = React.useState("");
  const [providerFilter, setProviderFilter] = React.useState<"all" | AtsProvider>("all");
  const [euOnly, setEuOnly] = React.useState(false);
  const [employerOptions, setEmployerOptions] = React.useState<EmployerOption[]>(FALLBACK_OPTIONS);
  const [catalogSize, setCatalogSize] = React.useState<number>(FALLBACK_OPTIONS.length);
  const [isLoadingEmployers, setIsLoadingEmployers] = React.useState(false);
  const [selectedEmployer, setSelectedEmployer] = React.useState<EmployerOption>(FALLBACK_OPTIONS[0]);

  // Board scan state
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

  // Debounced server-side search against /api/jobs/ats-employers
  React.useEffect(() => {
    if (!isOpen || mode !== "ats") return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoadingEmployers(true);
      try {
        const params = new URLSearchParams({
          q: employerQuery.trim(),
          provider: providerFilter,
          region: euOnly ? "eu" : "all",
          limit: "25",
        });
        const res = await fetch(`/api/jobs/ats-employers?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Directory unavailable");
        const data = await res.json();
        if (data.ok && Array.isArray(data.items)) {
          setEmployerOptions(data.items);
          setCatalogSize(typeof data.totalCatalogSize === "number" ? data.totalCatalogSize : data.items.length);
          return;
        }
        throw new Error("Invalid directory response");
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        // Graceful fallback to curated starter list when backend auth/env is offline
        const q = employerQuery.trim().toLowerCase();
        const filtered = FALLBACK_OPTIONS.filter((item) => {
          if (providerFilter !== "all" && item.provider !== providerFilter) return false;
          if (euOnly && item.region !== "eu") return false;
          if (q && !item.company.toLowerCase().includes(q) && !item.slug.toLowerCase().includes(q)) {
            return false;
          }
          return true;
        });
        setEmployerOptions(filtered);
        setCatalogSize(FALLBACK_OPTIONS.length);
      } finally {
        setIsLoadingEmployers(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, mode, employerQuery, providerFilter, euOnly]);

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
      const payload = customBoardUrl.trim()
        ? { boardUrl: customBoardUrl.trim(), query: roleQuery.trim(), limit: 30 }
        : {
            provider: selectedEmployer.provider,
            slug: selectedEmployer.slug,
            regionHost: selectedEmployer.regionHost,
            company: selectedEmployer.company,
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

  const providerButtons: Array<{ value: "all" | AtsProvider; label: string }> = [
    { value: "all", label: t.applications.intel.allProviders },
    { value: "greenhouse", label: "Greenhouse" },
    { value: "ashby", label: "Ashby" },
    { value: "lever", label: "Lever" },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen) onClose();
      }}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl backdrop:bg-black/50 dark:backdrop:bg-black/70 backdrop:backdrop-blur-[2px]"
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
                  Job URL (LinkedIn / Indeed / Glassdoor / ATS) *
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
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#525252] dark:text-[#a1a1a6]">
              <span>{t.applications.intel.scanHint}</span>
              <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b] shrink-0">
                {catalogSize.toLocaleString()} {t.applications.intel.catalogCount}
              </span>
            </div>

            <form onSubmit={handleScanBoard} className="space-y-3">
              {/* Searchable Company Directory */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
                  <Input
                    value={employerQuery}
                    onChange={(e) => setEmployerQuery(e.target.value)}
                    placeholder={t.applications.intel.searchEmployers}
                    className="pl-8 text-xs h-9"
                  />
                  {isLoadingEmployers && (
                    <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 stroke-[1.5] -translate-y-1/2 animate-spin text-[#737373]" />
                  )}
                </div>

                {/* Provider filter pills + EU toggle */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {providerButtons.map((btn) => (
                      <button
                        key={btn.value}
                        type="button"
                        onClick={() => setProviderFilter(btn.value)}
                        className={`rounded-[6px] border px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                          providerFilter === btn.value
                            ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/40 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                            : "border-black/[0.08] bg-[#f4f4f5]/60 text-[#525252] hover:bg-[#f4f4f5] dark:border-white/[0.08] dark:bg-[#232325]/60 dark:text-[#a1a1a6] dark:hover:bg-[#232325]"
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setEuOnly((v) => !v)}
                    className={`rounded-[6px] border px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                      euOnly
                        ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/40 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                        : "border-black/[0.08] bg-[#f4f4f5]/60 text-[#525252] hover:bg-[#f4f4f5] dark:border-white/[0.08] dark:bg-[#232325]/60 dark:text-[#a1a1a6] dark:hover:bg-[#232325]"
                    }`}
                  >
                    {t.applications.intel.euOnly}
                  </button>
                </div>

                {/* Employer result selector */}
                <div className="max-h-36 overflow-y-auto rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {employerOptions.length === 0 ? (
                    <div className="p-3 text-center text-xs text-[#737373] dark:text-[#85858b]">
                      {t.applications.intel.noBoardJobs}
                    </div>
                  ) : (
                    employerOptions.map((emp) => {
                      const isSelected =
                        !customBoardUrl.trim() &&
                        selectedEmployer.provider === emp.provider &&
                        selectedEmployer.slug === emp.slug;
                      return (
                        <button
                          key={`${emp.provider}:${emp.slug}`}
                          type="button"
                          onClick={() => {
                            setSelectedEmployer(emp);
                            setCustomBoardUrl("");
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors duration-150 ${
                            isSelected
                              ? "bg-[#0f766e]/[0.08] text-[#171717] dark:bg-[#2dd4bf]/[0.10] dark:text-[#ededed]"
                              : "text-[#525252] hover:bg-[#f4f4f5] dark:text-[#a1a1a6] dark:hover:bg-[#232325]"
                          }`}
                        >
                          <span className="font-medium text-[#171717] dark:text-[#ededed] truncate">
                            {emp.company}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {emp.region === "eu" && (
                              <span className="font-mono text-[10px] uppercase text-[#0f766e] dark:text-[#2dd4bf]">
                                EU
                              </span>
                            )}
                            <span className="font-mono text-[10px] text-[#737373] dark:text-[#85858b]">
                              {emp.provider}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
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
                  className="text-xs h-9"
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
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {boardJobs.length === 0 ? (
                  <div className="rounded-[8px] border border-dashed border-black/[0.08] dark:border-white/[0.08] p-5 text-center text-xs text-[#737373] dark:text-[#85858b]">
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
