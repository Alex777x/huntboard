"use client";

import * as React from "react";
import {
  X,
  Link as LinkIcon,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Application } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";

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
  const [url, setUrl] = React.useState("");
  const [isParsing, setIsParsing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const handleParseAndImport = async (e: React.FormEvent) => {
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
    } catch (err: any) {
      setError(t.integrations.importedError);
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
              {t.integrations.importJobUrl}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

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
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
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
      </div>
    </div>
  );
}
