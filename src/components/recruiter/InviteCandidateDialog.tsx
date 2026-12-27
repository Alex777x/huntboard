"use client";

import * as React from "react";
import {
  X,
  Send,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

interface CandidateRecord {
  id: string;
  name: string;
  currentRole: string;
  desiredRole: string;
  location: string;
  skills: string[];
}

interface InviteCandidateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  candidate?: CandidateRecord | null;
  onInviteSent?: (candidateId: string, jobId: string, message: string) => void;
}

export function InviteCandidateDialog({
  isOpen,
  onClose,
  candidate,
  onInviteSent,
}: InviteCandidateDialogProps) {
  const { t } = useI18n();
  const [jobs, setJobs] = React.useState<
    Array<{
      id: string;
      title: string;
      company_name: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
    }>
  >([]);
  const [selectedJob, setSelectedJob] = React.useState("");
  const [message, setMessage] = React.useState(
    "Hi, we came across your profile on HuntBoard and appreciated your engineering background. We would like to invite you for an initial conversation regarding our open position."
  );
  const [sent, setSent] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    async function fetchJobs() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
          const { data } = await supabase
            .from("recruiter_jobs")
            .select("id, title, company_name, salary_min, salary_max, salary_currency")
            .eq("recruiter_id", user.id)
            .eq("status", "active")
            .limit(50);

          if (data && data.length > 0) {
            setJobs(data as any);
            setSelectedJob(data[0].id);
            return;
          }
        }

        // Fallback: load any active platform jobs
        const { data: anyJobs } = await supabase
          .from("recruiter_jobs")
          .select("id, title, company_name, salary_min, salary_max, salary_currency")
          .eq("status", "active")
          .limit(20);

        if (anyJobs && anyJobs.length > 0) {
          setJobs(anyJobs as any);
          setSelectedJob(anyJobs[0].id);
        }
      } catch (err) {
        console.error("Failed to fetch jobs for invite dialog:", err);
      }
    }

    if (isOpen) {
      fetchJobs();
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (candidate) {
      setMessage(
        `Hi ${candidate.name}, we came across your profile on HuntBoard and appreciated your background in ${candidate.skills.slice(0, 3).join(", ") || "software engineering"}. We would like to invite you for a conversation regarding our engineering opening.`
      );
      setSent(false);
      setErrorMessage(null);
    }
  }, [candidate, isOpen]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!isOpen || !candidate) return null;

  const handleSend = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedJob) {
      setErrorMessage("Please select a target vacancy");
      return;
    }

    onInviteSent?.(candidate.id, selectedJob, message);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error: inviteErr } = await supabase.from("invites").insert({
          sender_id: user.id,
          receiver_id: candidate.id,
          recruiter_job_id: selectedJob,
          message,
          status: "pending",
        });

        if (inviteErr) {
          console.error("DB invite dispatch error:", inviteErr);
          setErrorMessage(inviteErr.message);
          return;
        }

        // Dispatch candidate Telegram notification via server API route
        fetch("/api/recruiter/invites/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            receiverId: candidate.id,
            jobId: selectedJob,
            message,
          }),
        }).catch((err) => console.error("Notification dispatch error:", err));
      }
    } catch (dbErr: any) {
      console.error("DB invite dispatch error:", dbErr);
      setErrorMessage(dbErr?.message || "Failed to dispatch invite");
      return;
    }

    setSent(true);
    timerRef.current = setTimeout(() => {
      setSent(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg rounded-[16px] border border-black/[0.08] bg-white p-6 text-[#171717] shadow-xl space-y-5 dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#ededed]">
        <div className="flex items-start justify-between border-b border-black/[0.08] pb-4 dark:border-white/[0.08]">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-medium text-[#171717] dark:text-[#ededed]">
              <Send className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.recruiter.sendInvite}</span>
            </h2>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              Inviting{" "}
              <span className="font-medium text-[#171717] dark:text-[#ededed]">
                {candidate.name}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        {errorMessage && (
          <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs text-[#dc2626] dark:text-[#e5484d]">
            {errorMessage}
          </div>
        )}

        {sent ? (
          <div className="py-8 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:border-[#4cc38a]/25 dark:bg-[#4cc38a]/10 dark:text-[#4cc38a]">
              <Check className="h-5 w-5 stroke-[1.5]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.recruiter.inviteDialog.sentTitle}
              </h3>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.inviteDialog.sentDesc}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.inviteDialog.targetVacancy}
              </label>
              <select
                value={selectedJob}
                onChange={(e) => setSelectedJob(e.target.value)}
                className="flex h-9 w-full rounded-[8px] border border-black/[0.10] bg-white px-3 py-1 text-sm text-[#171717] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
              >
                {jobs.length > 0 ? (
                  jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} — {j.company_name}{" "}
                      {j.salary_min && j.salary_max
                        ? `(${j.salary_currency || "USD"} ${Math.round(j.salary_min / 1000)}k–${Math.round(j.salary_max / 1000)}k)`
                        : ""}
                    </option>
                  ))
                ) : (
                  <option value="">No active vacancies found</option>
                )}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.inviteDialog.personalizedNote}
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-[8px] border border-black/[0.10] bg-white p-3 text-sm leading-relaxed text-[#171717] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] font-sans"
              />
            </div>

            <div className="flex items-center justify-between border-t border-black/[0.08] pt-4 dark:border-white/[0.08]">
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
                <Send className="h-4 w-4 stroke-[1.5]" />
                <span>{t.recruiter.sendInvite}</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
