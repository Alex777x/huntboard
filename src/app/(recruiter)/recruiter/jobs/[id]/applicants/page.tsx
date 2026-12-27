"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Search,
  FileText,
  MessageSquare,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

import { ApplicationStatus } from "@/types/database";

type ApplicantStage = ApplicationStatus;

interface JobApplicant {
  id: string;
  name: string;
  email: string;
  currentRole: string;
  matchScore: number;
  stage: ApplicantStage;
  appliedDate: string;
  coverLetterSnippet: string;
  recruiterNotes: string;
  skills: string[];
}

export default function JobApplicantsPage() {
  const params = useParams();
  const { t, locale } = useI18n();
  const [applicants, setApplicants] = React.useState<JobApplicant[]>([]);
  const [search, setSearch] = React.useState("");
  const [selectedApplicant, setSelectedApplicant] =
    React.useState<JobApplicant | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [jobTitle, setJobTitle] = React.useState("Loading");
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: jobData, error: jobError } = await supabase
        .from("recruiter_jobs")
        .select("title")
        .eq("id", params.id)
        .eq("recruiter_id", user.id)
        .single();

      if (jobError || !jobData) {
        setJobTitle("Access denied or job not found");
        setLoading(false);
        return;
      }

      setJobTitle(jobData.title);

      const { data: rpcApps, error: rpcErr } = await supabase.rpc(
        "get_job_applicants_with_profiles",
        { p_job_id: params.id }
      );

      if (!rpcErr && Array.isArray(rpcApps)) {
        const formatted: JobApplicant[] = rpcApps.map((app: any) => ({
          id: app.id,
          name: app.full_name || "Unknown",
          email: app.email || "candidate@huntboard.app",
          currentRole: app.current_role || "Candidate",
          matchScore: app.ats_score?.score || 0,
          stage: app.status as ApplicantStage,
          appliedDate: new Date(app.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          coverLetterSnippet:
            app.cover_letter || app.notes || "No cover letter provided.",
          recruiterNotes: app.recruiter_notes || "",
          skills: (Array.isArray(app.skills) ? app.skills : []).map((s: any) =>
            typeof s === "string" ? s : s.name
          ),
        }));
        setApplicants(formatted);
      } else {
        const { data: appsData } = await supabase
          .from("applications")
          .select("*")
          .eq("recruiter_job_id", params.id)
          .limit(100);

        if (appsData) {
          const formatted: JobApplicant[] = appsData.map((app: any) => ({
            id: app.id,
            name: "Candidate",
            email: "candidate@huntboard.app",
            currentRole: app.job_title || "Candidate",
            matchScore: app.ats_score?.score || 0,
            stage: app.status as ApplicantStage,
            appliedDate: new Date(app.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            coverLetterSnippet:
              app.cover_letter || app.notes || "No cover letter provided.",
            recruiterNotes: app.recruiter_notes || "",
            skills: [],
          }));
          setApplicants(formatted);
        }
      }
      setLoading(false);
    }
    loadData();
  }, [params.id, supabase]);

  const pipelineStages: { id: ApplicantStage; title: string; dotColor: string }[] =
    [
      {
        id: "applied",
        title: t.recruiter.stages.new,
        dotColor: "bg-[#737373] dark:bg-[#85858b]",
      },
      {
        id: "phone_screen",
        title: t.recruiter.stages.reviewed,
        dotColor: "bg-[#525252] dark:bg-[#a1a1a6]",
      },
      {
        id: "interview",
        title: t.recruiter.stages.interview,
        dotColor: "bg-[#0f766e] dark:bg-[#2dd4bf]",
      },
      {
        id: "offer",
        title: t.recruiter.stages.offer,
        dotColor: "bg-[#15803d] dark:bg-[#4cc38a]",
      },
      {
        id: "rejected",
        title: t.recruiter.stages.rejected,
        dotColor: "bg-[#dc2626] dark:bg-[#e5484d]",
      },
    ];

  const moveStage = async (applicantId: string, newStage: ApplicantStage) => {
    const previousApplicants = applicants;
    const previousSelected = selectedApplicant;

    setApplicants((prev) =>
      prev.map((a) => (a.id === applicantId ? { ...a, stage: newStage } : a)),
    );
    if (selectedApplicant?.id === applicantId) {
      setSelectedApplicant({ ...selectedApplicant, stage: newStage });
    }

    const { error } = await supabase
      .from("applications")
      .update({ status: newStage })
      .eq("id", applicantId);

    if (error) {
      console.error("Failed to update pipeline stage:", error);
      setApplicants(previousApplicants);
      if (previousSelected) {
        setSelectedApplicant(previousSelected);
      }
    }
  };

  const filteredApplicants = applicants.filter(
    (a) =>
      localeIncludes(a.name, search, locale) ||
      localeIncludes(a.currentRole, search, locale),
  );

  if (loading) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/recruiter/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.recruiter.backToJobs}</span>
          </Link>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
                {jobTitle}
              </h1>
              <Badge variant="secondary">
                {t.recruiter.atsPipeline}
              </Badge>
            </div>
            <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
              <span className="font-mono tabular-nums">{applicants.length}</span>{" "}
              {t.recruiter.applicantsSubtitle}
            </p>
          </div>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="pl-9"
          />
        </div>
      </div>

      {/* Kanban Pipeline Columns */}
      <div className="flex gap-4 overflow-x-auto pb-6 pt-1">
        {pipelineStages.map((stage) => {
          const stageApplicants = filteredApplicants.filter(
            (a) => a.stage === stage.id,
          );

          return (
            <div
              key={stage.id}
              className="flex flex-1 min-w-[272px] max-w-[296px] flex-col rounded-[12px] border border-black/[0.08] bg-[#f4f4f5] p-3 dark:border-white/[0.08] dark:bg-[#0f0f10]"
            >
              {/* Stage Header */}
              <div className="flex items-center justify-between border-b border-black/[0.08] pb-3 dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${stage.dotColor}`} />
                  <span className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                    {stage.title}
                  </span>
                </div>
                <span className="rounded-[6px] border border-black/[0.08] bg-white px-2 py-0.5 font-mono text-xs tabular-nums text-[#525252] dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#a1a1a6]">
                  {stageApplicants.length}
                </span>
              </div>

              {/* Cards */}
              <div className="mt-3 flex-1 space-y-2 min-h-[120px]">
                {stageApplicants.map((app) => (
                  <Card
                    key={app.id}
                    onClick={() => setSelectedApplicant(app)}
                    className="cursor-pointer rounded-[8px] p-3 space-y-3 transition-colors duration-150 hover:border-[#0f766e]/40 dark:hover:border-[#2dd4bf]/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 border border-black/[0.08] dark:border-white/[0.08]">
                          <AvatarFallback className="bg-[#f4f4f5] text-xs font-medium text-[#171717] dark:bg-[#232325] dark:text-[#ededed]">
                            {app.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="text-xs font-medium leading-snug text-[#171717] dark:text-[#ededed]">
                            {app.name}
                          </h4>
                          <span className="block max-w-[128px] truncate text-xs text-[#525252] dark:text-[#a1a1a6]">
                            {app.currentRole}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 rounded-[6px] border border-[#0f766e]/25 bg-[#0f766e]/10 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]">
                        {app.matchScore}%
                      </div>
                    </div>

                    {app.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {app.skills.slice(0, 3).map((s, idx) => (
                          <span
                            key={idx}
                            className="rounded-[4px] border border-black/[0.08] bg-[#f4f4f5] px-1.5 py-0.5 text-[11px] text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-black/[0.08] pt-2 text-[11px] text-[#737373] dark:border-white/[0.08] dark:text-[#85858b]">
                      <span>
                        {t.recruiter.applied}{" "}
                        <span className="font-mono tabular-nums">
                          {app.appliedDate}
                        </span>
                      </span>
                      <span className="font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                        {t.recruiter.review}
                      </span>
                    </div>
                  </Card>
                ))}

                {stageApplicants.length === 0 && (
                  <div className="flex h-20 items-center justify-center rounded-[8px] border border-dashed border-black/[0.10] text-xs text-[#737373] dark:border-white/[0.10] dark:text-[#85858b]">
                    {t.recruiter.noCandidates}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Candidate Inspector Modal */}
      {selectedApplicant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-black/[0.08] bg-white p-6 text-[#171717] shadow-xl space-y-5 dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#ededed]">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-black/[0.08] pb-4 dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11 border border-black/[0.08] dark:border-white/[0.08]">
                  <AvatarFallback className="bg-[#f4f4f5] text-sm font-medium text-[#171717] dark:bg-[#232325] dark:text-[#ededed]">
                    {selectedApplicant.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                      {selectedApplicant.name}
                    </h3>
                    <Badge variant="accent" className="font-mono tabular-nums">
                      {selectedApplicant.matchScore}% {t.recruiter.matchScore}
                    </Badge>
                  </div>
                  <p className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {selectedApplicant.currentRole}
                  </p>
                  <p className="text-xs text-[#737373] dark:text-[#85858b]">
                    {selectedApplicant.email}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedApplicant(null)}
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Quick Move Stage Bar */}
            <div className="space-y-2 rounded-[12px] border border-black/[0.08] bg-[#f4f4f5] p-4 dark:border-white/[0.08] dark:bg-[#0f0f10]">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.updatePipelineStage}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {pipelineStages.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => moveStage(selectedApplicant.id, s.id)}
                    className={`h-8 rounded-[8px] px-2 text-xs font-medium capitalize transition-colors duration-150 ${
                      selectedApplicant.stage === s.id
                        ? "bg-[#0f766e] text-white dark:bg-[#2dd4bf] dark:text-[#042f2e]"
                        : "border border-black/[0.08] bg-white text-[#525252] hover:bg-[#e4e4e7] hover:text-[#171717] dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#a1a1a6] dark:hover:bg-[#232325] dark:hover:text-[#ededed]"
                    }`}
                  >
                    {s.title.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Cover Letter / Pitch */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                <FileText className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{t.recruiter.coverLetterTitle}</span>
              </label>
              <div className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-4 text-xs leading-relaxed text-[#171717] dark:border-white/[0.08] dark:bg-[#0f0f10] dark:text-[#ededed]">
                {selectedApplicant.coverLetterSnippet}
              </div>
            </div>

            {/* Recruiter Private Notes */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                <MessageSquare className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{t.recruiter.notesTitle}</span>
              </label>
              <textarea
                rows={3}
                value={selectedApplicant.recruiterNotes}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedApplicant({
                    ...selectedApplicant,
                    recruiterNotes: val,
                  });
                  setApplicants((prev) =>
                    prev.map((a) =>
                      a.id === selectedApplicant.id
                        ? { ...a, recruiterNotes: val }
                        : a,
                    ),
                  );
                }}
                placeholder={t.recruiter.notesPlaceholder}
                className="w-full rounded-[8px] border border-black/[0.10] bg-white p-3 text-xs leading-relaxed text-[#171717] placeholder:text-[#737373] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:placeholder:text-[#85858b] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between border-t border-black/[0.08] pt-4 dark:border-white/[0.08]">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedApplicant(null)}
              >
                {t.common.close}
              </Button>
              <Button
                onClick={async () => {
                  if (selectedApplicant) {
                    const previousApplicants = applicants;
                    const applicantId = selectedApplicant.id;
                    const newNotes = selectedApplicant.recruiterNotes;
                    const { error } = await supabase
                      .from("applications")
                      .update({ recruiter_notes: newNotes })
                      .eq("id", applicantId);
                    if (error) {
                      console.error("Failed to save applicant notes:", error);
                      setApplicants(previousApplicants);
                    }
                  }
                  setSelectedApplicant(null);
                }}
                variant="default"
                size="sm"
              >
                {t.recruiter.saveAndClose}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
