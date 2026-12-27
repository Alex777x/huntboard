"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Check,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

interface SeekerInvite {
  id: string;
  recruiterJobId?: string | null;
  recruiterName: string;
  companyName: string;
  isVerifiedCompany: boolean;
  jobTitle: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  message: string;
  date: string;
  status: "pending" | "accepted" | "declined";
}

export default function SeekerInvitesPage() {
  const { t, fmt } = useI18n();
  const [invites, setInvites] = React.useState<SeekerInvite[]>([]);
  const [toastMessage, setToastMessage] = React.useState("");
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      const { data: rpcData, error: rpcErr } = await supabase.rpc("get_seeker_invites");

      if (rpcData && !rpcErr && Array.isArray(rpcData)) {
        setInvites(
          rpcData.map((d: any) => ({
            id: d.id,
            recruiterJobId: d.recruiter_job_id,
            recruiterName: d.recruiter_name || "Recruiter",
            companyName: d.company_name || "Company",
            isVerifiedCompany: Boolean(d.is_verified_company),
            jobTitle: d.job_title || "Open Role",
            location: d.location || "Remote",
            salaryMin: d.salary_min || 0,
            salaryMax: d.salary_max || 0,
            message: d.message || "",
            date: new Date(d.created_at).toLocaleDateString(),
            status: d.status,
          }))
        );
        return;
      }

      const { data, error } = await supabase
        .from("invites")
        .select(`
          id,
          message,
          status,
          created_at,
          recruiter_job_id,
          sender:profiles!sender_id (full_name),
          job:recruiter_jobs!recruiter_job_id (title, company_name, location, salary_min, salary_max)
        `)
        .eq("receiver_id", user.id)
        .limit(50);

      if (data && !error) {
        setInvites(data.map((d: any) => ({
          id: d.id,
          recruiterJobId: d.recruiter_job_id,
          recruiterName: d.sender?.full_name || "Unknown Recruiter",
          companyName: d.job?.company_name || "Unknown Company",
          isVerifiedCompany: true,
          jobTitle: d.job?.title || "Unknown Job",
          location: d.job?.location || "Remote",
          salaryMin: d.job?.salary_min || 0,
          salaryMax: d.job?.salary_max || 0,
          message: d.message,
          date: new Date(d.created_at).toLocaleDateString(),
          status: d.status,
        })));
      }
    }
    fetchData();
  }, [supabase]);

  const handleAccept = async (invite: SeekerInvite) => {
    const previousInvites = invites;
    setInvites((prev) =>
      prev.map((i) => (i.id === invite.id ? { ...i, status: "accepted" } : i))
    );
    setToastMessage(
      `Invitation accepted. An application card for "${invite.jobTitle}" at ${invite.companyName} has been added to your Kanban pipeline.`
    );
    setTimeout(() => setToastMessage(""), 5000);

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from("invites").update({ status: "accepted" }).eq("id", invite.id);

    if (error) {
      setInvites(previousInvites);
      return;
    }

    if (user) {
      const { error: insertErr } = await supabase.from("applications").insert({
        profile_id: user.id,
        company_name: invite.companyName,
        recruiter_job_id: invite.recruiterJobId || null,
        job_title: invite.jobTitle,
        status: "interview",
        source: "referral",
        salary_min: invite.salaryMin || null,
        salary_max: invite.salaryMax || null,
        salary_currency: "USD",
        notes: `Accepted invite from ${invite.recruiterName}. Message: ${invite.message}`,
      });

      if (insertErr) {
        console.error("Failed to insert application card for accepted invite:", insertErr);
        setInvites(previousInvites);
        setToastMessage("");
        return;
      }
    }
  };

  const handleDecline = async (id: string) => {
    const previousInvites = invites;
    setInvites((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: "declined" } : i))
    );
    const { error } = await supabase.from("invites").update({ status: "declined" }).eq("id", id);
    if (error) {
      setInvites(previousInvites);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.invites.title}
          </h1>
          <Badge variant="accent" className="font-mono tabular-nums">
            {invites.filter((i) => i.status === "pending").length} {t.invites.pendingReview}
          </Badge>
        </div>
        <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.invites.subtitle}
        </p>
      </div>

      {/* Success Banner */}
      {toastMessage && (
        <div className="rounded-[12px] border border-[#16a34a]/25 bg-[#16a34a]/10 p-4 text-xs font-medium text-[#15803d] dark:text-[#4cc38a] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 stroke-[1.5] shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <Link href="/applications" className="shrink-0">
            <Button size="sm" variant="outline" className="h-8">
              <span>{t.invites.viewKanban}</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
            </Button>
          </Link>
        </div>
      )}

      {/* Invites List */}
      <div className="space-y-4">
        {invites.map((invite) => (
          <Card
            key={invite.id}
            className={`p-6 space-y-4 transition-colors duration-150 ${
              invite.status === "pending"
                ? "border-[#0f766e]/40 dark:border-[#2dd4bf]/35"
                : "border-black/[0.08] dark:border-white/[0.08]"
            }`}
          >
            {/* Top Bar: Company & Role */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {invite.companyName}
                  </span>
                  {invite.isVerifiedCompany && (
                    <Badge variant="accent" className="gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{t.community.verifiedEmployer}</span>
                    </Badge>
                  )}
                  <span className="text-xs text-[#737373] dark:text-[#85858b] font-mono tabular-nums">
                    · {fmt.formatDate(invite.date)}
                  </span>
                </div>
                <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {invite.jobTitle}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525252] dark:text-[#a1a1a6] pt-0.5">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                    <span>{invite.location}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed] font-medium">
                    {fmt.formatSalaryCompact(invite.salaryMin, invite.salaryMax)}
                  </span>
                </div>
              </div>

              {/* Status or Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {invite.status === "pending" ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDecline(invite.id)}
                    >
                      {t.invites.decline}
                    </Button>
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => handleAccept(invite)}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{t.invites.acceptAndAddToKanban}</span>
                    </Button>
                  </>
                ) : invite.status === "accepted" ? (
                  <Badge variant="success" className="gap-1 py-1 px-3">
                    <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t.invites.acceptedAndTracked}</span>
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="py-1 px-3">
                    {t.invites.declined}
                  </Badge>
                )}
              </div>
            </div>

            {/* Recruiter Message */}
            <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 space-y-1 text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
              <div className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                {t.invites.messageFrom} {invite.recruiterName}
              </div>
              <p>&quot;{invite.message}&quot;</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
