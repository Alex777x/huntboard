"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Users2,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { JobDialog } from "@/components/recruiter/JobDialog";
import { RecruiterJob } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export default function RecruiterJobsPage() {
  const { t, locale, fmt } = useI18n();
  const [jobs, setJobs] = React.useState<RecruiterJob[]>([]);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "paused" | "closed">("all");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingJob, setEditingJob] = React.useState<RecruiterJob | null>(null);
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return;
      }
      
      const { data, error } = await supabase
        .from("recruiter_jobs")
        .select("*")
        .eq("recruiter_id", user.id)
        .limit(50)
        .order("created_at", { ascending: false });
        
      if (data && !error) {
        setJobs(data as RecruiterJob[]);
      }
    }
    fetchData();
  }, [supabase]);

  const filteredJobs = React.useMemo(() => {
    return jobs.filter((j) => {
      const matchesSearch =
        localeIncludes(j.title, search, locale) ||
        localeIncludes(j.description, search, locale) ||
        localeIncludes(j.location, search, locale);
      const matchesStatus = statusFilter === "all" ? true : j.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [jobs, search, statusFilter]);

  const handleSave = async (data: Partial<RecruiterJob>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.error("User not authenticated");
      return;
    }

    if (editingJob) {
      const previousJobs = jobs;
      setJobs((prev) =>
        prev.map((j) => (j.id === editingJob.id ? ({ ...j, ...data } as RecruiterJob) : j))
      );
      const { error } = await supabase
        .from("recruiter_jobs")
        .update(data)
        .eq("id", editingJob.id)
        .eq("recruiter_id", user.id);

      if (error) {
        console.error("Failed to update recruiter job:", error);
        setJobs(previousJobs);
      }
    } else {
      const newJobPayload = {
        recruiter_id: user.id,
        title: data.title || "Software Engineer",
        company_name: data.company_name || "Company",
        description: data.description || "",
        requirements: data.requirements || "",
        work_format: data.work_format || "remote",
        location: data.location || "Remote",
        salary_min: data.salary_min || 140000,
        salary_max: data.salary_max || 180000,
        salary_currency: data.salary_currency || "USD",
        status: data.status || "active",
        view_count: 0,
        published_to_community: data.published_to_community ?? true,
      };

      const { data: inserted, error } = await supabase
        .from("recruiter_jobs")
        .insert(newJobPayload)
        .select()
        .single();

      if (!error && inserted) {
        setJobs((prev) => [inserted as RecruiterJob, ...prev]);
      } else {
        console.error("Failed to insert job:", error);
      }
    }
  };

  const handleDelete = async (id: string) => {
    const previousJobs = jobs;
    setJobs((prev) => prev.filter((j) => j.id !== id));
    setIsDialogOpen(false);
    const { error } = await supabase.from("recruiter_jobs").delete().eq("id", id);
    if (error) {
      console.error("Failed to delete job:", error);
      setJobs(previousJobs);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              {t.recruiter.jobsTitle}
            </h1>
            <Badge variant="secondary" className="gap-1">
              <span className="font-mono tabular-nums">{jobs.length}</span>
              <span>{t.common.active}</span>
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.recruiter.jobsSubtitle}
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingJob(null);
            setIsDialogOpen(true);
          }}
          variant="default"
          size="default"
        >
          <Plus className="h-4 w-4 stroke-[1.5]" />
          <span>{t.recruiter.postNewJob}</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2">
          <span className="block text-xs font-normal text-[#525252] dark:text-[#a1a1a6]">
            {t.recruiter.totalApplicants}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
            {jobs.reduce((acc, j) => acc + j.applicants_count, 0)}
          </div>
          <span className="block text-xs text-[#737373] dark:text-[#85858b]">
            {t.recruiter.newThisWeek}
          </span>
        </Card>

        <Card className="p-5 space-y-2">
          <span className="block text-xs font-normal text-[#525252] dark:text-[#a1a1a6]">
            {t.recruiter.activeListings}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
            {jobs.filter((j) => j.status === "active").length}
          </div>
          <span className="block text-xs text-[#737373] dark:text-[#85858b]">
            {t.recruiter.communityBoardLive}
          </span>
        </Card>

        <Card className="p-5 space-y-2">
          <span className="block text-xs font-normal text-[#525252] dark:text-[#a1a1a6]">
            {t.recruiter.totalViews}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
            {jobs.reduce((acc, j) => acc + j.view_count, 0)}
          </div>
          <span className="block text-xs text-[#737373] dark:text-[#85858b]">
            {t.recruiter.highDiscovery}
          </span>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1 rounded-[10px] border border-black/[0.08] bg-[#f4f4f5] p-1 dark:border-white/[0.08] dark:bg-[#0f0f10]">
          {(["all", "active", "paused", "closed"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`h-7 rounded-[6px] px-3 text-xs font-medium capitalize transition-colors duration-150 ${
                statusFilter === st
                  ? "border border-black/[0.08] bg-white text-[#171717] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#ededed]"
                  : "border border-transparent text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
              }`}
            >
              {st === "all" ? t.common.all : st}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="space-y-4">
        {filteredJobs.map((job) => (
          <Card
            key={job.id}
            className="p-5 space-y-4 transition-colors duration-150 hover:border-black/[0.14] dark:hover:border-white/[0.14]"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                    {job.title}
                  </h3>
                  <Badge
                    variant={job.status === "active" ? "success" : "secondary"}
                    className="capitalize"
                  >
                    {job.status === "active" ? t.common.active : job.status}
                  </Badge>
                  {job.published_to_community && (
                    <Badge variant="accent">
                      {t.recruiter.communityBoardLive}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#525252] dark:text-[#a1a1a6]">
                  <span className="font-medium text-[#171717] dark:text-[#ededed]">
                    {job.company_name}
                  </span>
                  <span className="text-[#737373] dark:text-[#85858b]">·</span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                    <span>
                      {job.location} ({job.work_format})
                    </span>
                  </span>
                  <span className="text-[#737373] dark:text-[#85858b]">·</span>
                  <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                    {fmt.formatSalaryCompact(job.salary_min, job.salary_max, job.salary_currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  onClick={() => {
                    setEditingJob(job);
                    setIsDialogOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                >
                  {t.recruiter.editVacancy}
                </Button>

                <Link href={`/recruiter/jobs/${job.id}/applicants`}>
                  <Button variant="secondary" size="sm">
                    <Users2 className="h-4 w-4 stroke-[1.5]" />
                    <span>{t.recruiter.viewAtsFunnel}</span>
                    <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                      ({job.applicants_count})
                    </span>
                    <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                  </Button>
                </Link>
              </div>
            </div>

            <p className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-3 text-xs leading-relaxed text-[#525252] dark:border-white/[0.08] dark:bg-[#0f0f10] dark:text-[#a1a1a6]">
              {job.description}
            </p>
          </Card>
        ))}
      </div>

      {/* Dialog */}
      <JobDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        job={editingJob}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
