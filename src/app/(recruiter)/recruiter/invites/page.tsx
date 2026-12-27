"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

interface SentInvite {
  id: string;
  candidateName: string;
  candidateRole: string;
  jobTitle: string;
  companyName: string;
  sentDate: string;
  status: "pending" | "accepted" | "declined";
  message: string;
}

export default function RecruiterInvitesPage() {
  const { t } = useI18n();
  const [invites, setInvites] = React.useState<SentInvite[]>([]);
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    async function fetchData() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return;
      }
      
      const { data, error } = await supabase
        .from("invites")
        .select(`
          id,
          message,
          status,
          created_at,
          receiver:profiles!receiver_id (full_name, current_role),
          job:recruiter_jobs!recruiter_job_id (title, company_name)
        `)
        .eq("sender_id", user.id)
        .order("created_at", { ascending: false });
        
      if (data && !error) {
        setInvites(data.map((d: any) => ({
          id: d.id,
          candidateName: d.receiver?.full_name || "Unknown Candidate",
          candidateRole: d.receiver?.current_role || "Candidate",
          jobTitle: d.job?.title || "Unknown Job",
          companyName: d.job?.company_name || "Unknown Company",
          sentDate: new Date(d.created_at).toLocaleDateString(),
          status: d.status,
          message: d.message,
        })));
      }
    }
    fetchData();
  }, []);

  const filtered = invites.filter((inv) =>
    inv.candidateName.toLowerCase().includes(search.toLowerCase()) ||
    inv.jobTitle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.recruiter.invitesTitle}
          </h1>
          <Badge variant="secondary" className="gap-1">
            <span className="font-mono tabular-nums">{invites.length}</span>
            <span>{t.recruiter.sentInvitesCount}</span>
          </Badge>
        </div>
        <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.recruiter.trackResponses}
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.recruiter.searchInvitesPlaceholder}
          className="pl-9"
        />
      </div>

      <div className="space-y-4">
        {filtered.map((inv) => (
          <Card
            key={inv.id}
            className="p-5 space-y-4 transition-colors duration-150 hover:border-black/[0.14] dark:hover:border-white/[0.14]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border border-black/[0.08] dark:border-white/[0.08]">
                  <AvatarFallback className="bg-[#f4f4f5] text-xs font-medium text-[#171717] dark:bg-[#232325] dark:text-[#ededed]">
                    {inv.candidateName.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                    {inv.candidateName}
                  </h3>
                  <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                    {inv.candidateRole}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                  {t.recruiter.forVacancy}{" "}
                  <span className="font-medium text-[#171717] dark:text-[#ededed]">
                    {inv.jobTitle}
                  </span>
                </span>
                {inv.status === "accepted" && (
                  <Badge variant="success" className="gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t.recruiter.acceptedStatus}</span>
                  </Badge>
                )}
                {inv.status === "pending" && (
                  <Badge variant="secondary" className="gap-1.5">
                    <Clock className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t.recruiter.pendingStatus}</span>
                  </Badge>
                )}
              </div>
            </div>

            <div className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-3 text-xs leading-relaxed text-[#525252] dark:border-white/[0.08] dark:bg-[#0f0f10] dark:text-[#a1a1a6]">
              &quot;{inv.message}&quot;
            </div>

            <div className="flex items-center justify-between border-t border-black/[0.08] pt-3 text-xs text-[#737373] dark:border-white/[0.08] dark:text-[#85858b]">
              <span>
                {t.recruiter.sentInvitesCount}{" "}
                <span className="font-mono tabular-nums">{inv.sentDate}</span>
              </span>
              <span>
                {inv.status === "accepted"
                  ? t.recruiter.candidateConnected
                  : t.recruiter.awaitingResponse}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
