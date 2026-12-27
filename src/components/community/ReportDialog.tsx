"use client";

import * as React from "react";
import { X, Flag, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/I18nProvider";

interface ReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  postTitle?: string;
  onReportSubmitted?: (reason: string) => void;
}

export function ReportDialog({
  isOpen,
  onClose,
  postTitle,
  onReportSubmitted,
}: ReportDialogProps) {
  const { t } = useI18n();
  const [reason, setReason] = React.useState("Misleading salary or job requirements");
  const [details, setDetails] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const timerRef = React.useRef<NodeJS.Timeout>(undefined);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    onReportSubmitted?.(`${reason}: ${details}`);
    setSubmitted(true);
    timerRef.current = setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 stroke-[1.5] text-[#dc2626] dark:text-[#e5484d]" />
            <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
              Report job listing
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

        {submitted ? (
          <div className="py-6 text-center space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:text-[#4cc38a] mx-auto">
              <Check className="h-5 w-5 stroke-[1.5]" />
            </div>
            <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
              Report received
            </h4>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              Thank you for keeping the community board accurate and free of spam.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.community.reportDialogFields}:{" "}
              <span className="font-medium text-[#171717] dark:text-[#ededed]">
                {postTitle}
              </span>
            </p>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Reason *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
              >
                <option value="Broken link or expired vacancy">Broken link or expired vacancy</option>
                <option value="Misleading salary or job requirements">Misleading salary or requirements</option>
                <option value="Spam / Scammer / Suspicious recruiter">Spam or suspicious posting</option>
                <option value="Duplicate post">Duplicate post</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Additional context
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Details on what is inaccurate..."
                className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
              />
            </div>

            <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="destructive" size="sm">
                Submit report
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
