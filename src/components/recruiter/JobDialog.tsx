"use client";

import * as React from "react";
import {
  X,
  Briefcase,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RecruiterJob, WorkFormat } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";

export type { RecruiterJob };

interface JobDialogProps {
  isOpen: boolean;
  onClose: () => void;
  job?: RecruiterJob | null;
  onSave: (job: Partial<RecruiterJob>) => void;
  onDelete?: (id: string) => void;
}

export function JobDialog({
  isOpen,
  onClose,
  job,
  onSave,
  onDelete,
}: JobDialogProps) {
  const { t } = useI18n();
  const [formData, setFormData] = React.useState<Partial<RecruiterJob>>({
    title: "",
    company_name: "",
    department: "Engineering",
    work_format: "remote",
    location: "Remote (EU / US)",
    salary_min: 140000,
    salary_max: 180000,
    description: "",
    requirements: "",
    status: "active",
    published_to_community: true,
  });

  React.useEffect(() => {
    if (job) {
      setFormData(job);
    } else {
      setFormData({
        title: "",
        company_name: "",
        department: "Engineering",
        work_format: "remote",
        location: "Remote (EU / US)",
        salary_min: 140000,
        salary_max: 180000,
        description: "",
        requirements: "",
        status: "active",
        published_to_community: true,
      });
    }
  }, [job, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.title || !formData.company_name) return;
    onSave(formData);
    onClose();
  };

  const selectClassName =
    "flex h-9 w-full rounded-[8px] border border-black/[0.10] bg-white px-3 py-1 text-sm text-[#171717] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]";

  const textareaClassName =
    "w-full rounded-[8px] border border-black/[0.10] bg-white p-3 text-sm leading-relaxed text-[#171717] placeholder:text-[#737373] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:placeholder:text-[#85858b] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-black/[0.08] bg-white p-6 text-[#171717] shadow-xl dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#ededed]">
        <div className="flex items-start justify-between border-b border-black/[0.08] pb-4 dark:border-white/[0.08]">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-medium text-[#171717] dark:text-[#ededed]">
              <Briefcase className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>
                {job ? t.recruiter.dialog.editTitle : t.recruiter.dialog.postNewTitle}
              </span>
            </h2>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.recruiter.dialog.dialogSubtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.jobTitle}
              </label>
              <Input
                required
                value={formData.title || ""}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Senior Frontend Engineer"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.companyName}
              </label>
              <Input
                required
                value={formData.company_name || ""}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                placeholder="e.g. Adyen"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.workFormat}
              </label>
              <select
                value={formData.work_format || "remote"}
                onChange={(e) => setFormData({ ...formData, work_format: e.target.value as WorkFormat })}
                className={selectClassName}
              >
                <option value="remote">{t.common.remote}</option>
                <option value="hybrid">{t.common.hybrid}</option>
                <option value="onsite">{t.common.onsite}</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.location}
              </label>
              <Input
                value={formData.location || ""}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Warsaw, Berlin, or Remote"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.status}
              </label>
              <select
                value={formData.status || "active"}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as "active" | "paused" | "closed" })}
                className={`${selectClassName} capitalize`}
              >
                <option value="active">{t.common.active}</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed / Filled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.salaryMin}
              </label>
              <Input
                type="number"
                value={formData.salary_min || ""}
                onChange={(e) => setFormData({ ...formData, salary_min: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="e.g. 140000"
                className="font-mono tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.dialog.salaryMax}
              </label>
              <Input
                type="number"
                value={formData.salary_max || ""}
                onChange={(e) => setFormData({ ...formData, salary_max: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="e.g. 180000"
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              {t.recruiter.dialog.description}
            </label>
            <textarea
              rows={3}
              value={formData.description || ""}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Team context and key responsibilities"
              className={`${textareaClassName} font-sans`}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              {t.recruiter.dialog.requirements}
            </label>
            <textarea
              rows={3}
              value={formData.requirements || ""}
              onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
              placeholder="- Required experience, stack, competencies"
              className={`${textareaClassName} font-mono text-xs`}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="pub"
              checked={formData.published_to_community}
              onChange={(e) => setFormData({ ...formData, published_to_community: e.target.checked })}
              className="h-4 w-4 rounded-[4px] border-black/[0.15] bg-white accent-[#0f766e] dark:border-white/[0.15] dark:bg-[#232325] dark:accent-[#2dd4bf]"
            />
            <label htmlFor="pub" className="cursor-pointer text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.recruiter.dialog.publishCommunity}
            </label>
          </div>

          <div className="flex items-center justify-between border-t border-black/[0.08] pt-4 dark:border-white/[0.08]">
            {job && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDelete(job.id)}
              >
                <Trash2 className="h-4 w-4 stroke-[1.5]" />
                <span>{t.common.delete}</span>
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
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                variant="default"
                size="sm"
              >
                <Save className="h-4 w-4 stroke-[1.5]" />
                <span>{job ? t.common.saveChanges : t.recruiter.dialog.publishBtn}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
