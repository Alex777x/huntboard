"use client";

import * as React from "react";
import {
  X,
  Building2,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Company } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";

interface CompanyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  company?: Company | null;
  onSave: (company: Partial<Company>) => void;
  onDelete?: (id: string) => void;
}

export function CompanyDialog({
  isOpen,
  onClose,
  company,
  onSave,
  onDelete,
}: CompanyDialogProps) {
  const { t } = useI18n();
  const [formData, setFormData] = React.useState<Partial<Company>>({
    name: "",
    website: "",
    industry: "",
    size: "Mid-size (100-1,000)",
    location: "Remote",
    notes: "",
  });

  React.useEffect(() => {
    if (company) {
      setFormData(company);
    } else {
      setFormData({
        name: "",
        website: "",
        industry: "Technology & Software",
        size: "Mid-size (100-1,000)",
        location: "Remote",
        notes: "",
      });
    }
  }, [company, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name) return;
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-[0_16px_48px_rgba(0,0,0,0.14)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
            <Building2 className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            <span>{company ? t.common.edit : t.companies.addCompany}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Company name *
            </label>
            <Input
              required
              value={formData.name || ""}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Stripe, Adyen, Allegro"
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Website URL
              </label>
              <Input
                type="url"
                value={formData.website || ""}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                placeholder="https://..."
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Industry / domain
              </label>
              <Input
                value={formData.industry || ""}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                placeholder="e.g. Fintech, Developer Tools"
                className="text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Company size
              </label>
              <select
                value={formData.size || "Mid-size (100-1,000)"}
                onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
              >
                <option value="Seed / Early (<20)">Seed / Early (&lt;20)</option>
                <option value="Startup (20-100)">Startup (20-100)</option>
                <option value="Mid-size (100-1,000)">Mid-size (100-1,000)</option>
                <option value="Enterprise (1,000+) / FAANG">Enterprise (1,000+) / FAANG</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Location / HQ
              </label>
              <Input
                value={formData.location || ""}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Warsaw, Berlin, Remote"
                className="text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Engineering notes & culture
            </label>
            <textarea
              rows={3}
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Hiring process insights, architecture stack, referral connections..."
              className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
            />
          </div>

          <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
            {company && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDelete(company.id)}
              >
                <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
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
                size="sm"
              >
                <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{company ? t.common.saveChanges : t.companies.addCompany}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
