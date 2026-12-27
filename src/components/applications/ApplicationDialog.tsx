"use client";

import * as React from "react";
import {
  X,
  Building2,
  Briefcase,
  Link as LinkIcon,
  DollarSign,
  MapPin,
  Star,
  FileText,
  Save,
  Trash2,
  Loader2,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/providers/I18nProvider";
import { Application, ApplicationStatus, WorkFormat, ApplicationSource } from "@/types/database";
import type { LivenessCheckResult } from "@/lib/career-intel/link-liveness";

interface ApplicationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  application?: Application | null;
  initialStatus?: ApplicationStatus;
  onSave: (app: Partial<Application>) => void;
  onDelete?: (id: string) => void;
}

export function ApplicationDialog({
  isOpen,
  onClose,
  application,
  initialStatus = "wishlist",
  onSave,
  onDelete,
}: ApplicationDialogProps) {
  const { t } = useI18n();
  const [isCheckingLink, setIsCheckingLink] = React.useState(false);
  const [linkResult, setLinkResult] = React.useState<LivenessCheckResult | null>(null);
  const [formData, setFormData] = React.useState<Partial<Application>>({
    job_title: "",
    company_name: "",
    company_id: null,
    job_url: "",
    job_description: "",
    status: initialStatus,
    work_format: "remote",
    job_location: "",
    salary_min: null,
    salary_max: null,
    salary_currency: "USD",
    priority: 3,
    notes: "",
    cover_letter: "",
    applied_at: "",
    source: "linkedin",
  });

  React.useEffect(() => {
    if (application) {
      setFormData({
        ...application,
        company_name: application.company_name || application.company_id || "",
      });
    } else {
      setFormData({
        job_title: "",
        company_name: "",
        company_id: null,
        job_url: "",
        job_description: "",
        status: initialStatus,
        work_format: "remote",
        job_location: "",
        salary_min: null,
        salary_max: null,
        salary_currency: "USD",
        priority: 3,
        notes: "",
        cover_letter: "",
        applied_at: new Date().toISOString().split("T")[0],
        source: "linkedin",
      });
    }
  }, [application, initialStatus, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.job_title || !formData.company_name?.trim()) return;
    onSave({
      ...formData,
      company_name: formData.company_name.trim(),
      company_id: null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <Briefcase className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{application ? t.common.edit : t.common.newApplication}</span>
            </h2>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              Track hiring stages, compensation, and interview dates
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Company & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Company name *</span>
              </label>
              <Input
                required
                value={formData.company_name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, company_name: e.target.value })
                }
                placeholder="e.g. Stripe, Vercel, Linear"
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Job title *</span>
              </label>
              <Input
                required
                value={formData.job_title || ""}
                onChange={(e) =>
                  setFormData({ ...formData, job_title: e.target.value })
                }
                placeholder="e.g. Senior Fullstack Engineer"
                className="text-xs"
              />
            </div>
          </div>

          {/* Job URL & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Job vacancy URL</span>
              </label>
              <div className="flex gap-1.5">
                <Input
                  type="url"
                  value={formData.job_url || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, job_url: e.target.value });
                    setLinkResult(null);
                  }}
                  placeholder="https://..."
                  className="text-xs flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!formData.job_url?.trim() || isCheckingLink}
                  onClick={async () => {
                    const target = formData.job_url?.trim();
                    if (!target) return;
                    setIsCheckingLink(true);
                    setLinkResult(null);
                    try {
                      const res = await fetch("/api/jobs/check-liveness", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ urls: [target] }),
                      });
                      const data = await res.json();
                      if (res.ok && data.ok && data.results?.[target]) {
                        setLinkResult(data.results[target]);
                      } else {
                        setLinkResult({
                          url: target,
                          verdict: "uncertain",
                          reason: data.error || "Check unavailable",
                          method: "http-html",
                          checkedAt: new Date().toISOString(),
                        });
                      }
                    } catch {
                      setLinkResult({
                        url: target,
                        verdict: "uncertain",
                        reason: "Check unavailable",
                        method: "http-html",
                        checkedAt: new Date().toISOString(),
                      });
                    } finally {
                      setIsCheckingLink(false);
                    }
                  }}
                  className="h-9 px-2.5 text-xs shrink-0"
                >
                  {isCheckingLink ? (
                    <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                  ) : (
                    <Activity className="h-3.5 w-3.5 stroke-[1.5]" />
                  )}
                  <span className="hidden sm:inline">{t.applications.intel.checkLinkSingle}</span>
                </Button>
              </div>
              {linkResult && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span
                    className={`rounded-[4px] border px-1.5 py-0.5 font-mono ${
                      linkResult.verdict === "active"
                        ? "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:text-[#4cc38a]"
                        : linkResult.verdict === "expired"
                        ? "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]"
                        : "border-black/[0.08] bg-[#f4f4f5] text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]"
                    }`}
                  >
                    {linkResult.verdict === "active"
                      ? t.applications.intel.linkActive
                      : linkResult.verdict === "expired"
                      ? t.applications.intel.linkExpired
                      : t.applications.intel.linkUncertain}
                  </span>
                  <span className="text-[#737373] dark:text-[#85858b] truncate">
                    {linkResult.reason}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Source
              </label>
              <select
                value={formData.source || "linkedin"}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    source: e.target.value as ApplicationSource,
                  })
                }
                className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
              >
                <option value="linkedin">LinkedIn</option>
                <option value="indeed">Indeed</option>
                <option value="referral">Referral / Warm intro</option>
                <option value="company_site">Company careers page</option>
                <option value="community">Community board</option>
                <option value="platform">Platform recruiter invite</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Status & Work Format */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Pipeline status
              </label>
              <select
                value={formData.status || "wishlist"}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as ApplicationStatus,
                  })
                }
                className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
              >
                <option value="wishlist">Wishlist (planning)</option>
                <option value="applied">Applied (resume sent)</option>
                <option value="phone_screen">Phone screen / HR</option>
                <option value="interview">Technical interview</option>
                <option value="offer">Offer received</option>
                <option value="rejected">Rejected / archived</option>
                <option value="withdrawn">Withdrawn</option>
                <option value="no_response">No response</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Work format & location</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["remote", "hybrid", "onsite"] as WorkFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormData({ ...formData, work_format: fmt })}
                    className={`h-9 rounded-[8px] border text-center text-xs font-medium capitalize transition-colors duration-150 ${
                      formData.work_format === fmt
                        ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/40 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                        : "border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#2c2c2f]"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Salary Min / Max & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Salary min</span>
              </label>
              <Input
                type="number"
                value={formData.salary_min || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    salary_min: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                placeholder="e.g. 130000"
                className="text-xs font-mono tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Salary max</span>
              </label>
              <Input
                type="number"
                value={formData.salary_max || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    salary_max: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                placeholder="e.g. 160000"
                className="text-xs font-mono tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Priority rating
              </label>
              <div className="flex h-9 items-center justify-center gap-1 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFormData({ ...formData, priority: star })}
                    className="p-1 rounded-[4px] transition-colors duration-150"
                  >
                    <Star
                      className={`h-4 w-4 stroke-[1.5] ${
                        star <= (formData.priority || 3)
                          ? "fill-[#0f766e] text-[#0f766e] dark:fill-[#2dd4bf] dark:text-[#2dd4bf]"
                          : "text-[#737373]/40 dark:text-[#85858b]/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notes & Cover Letter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Personal notes & interview feedback
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (formData.job_title && formData.company_id) {
                    setFormData({
                      ...formData,
                      notes:
                        (formData.notes ? formData.notes + "\n\n" : "") +
                        `[Tailored notes for ${formData.job_title} at ${formData.company_id}]`,
                    });
                  }
                }}
                className="h-7 px-2 text-xs gap-1.5"
              >
                <FileText className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>Auto-draft notes</span>
              </Button>
            </div>
            <textarea
              rows={3}
              value={formData.notes || ""}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Key notes, interview impressions, referral name, questions to ask..."
              className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
            />
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
            {application && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDelete(application.id)}
              >
                <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>Delete</span>
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{application ? t.common.saveChanges : t.common.newApplication}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
