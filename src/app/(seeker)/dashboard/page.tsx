"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  Calendar,
  FileText,
  Globe,
  Inbox,
  ChevronRight,
  Clock,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";
import { Application } from "@/types/database";
import {
  computeFollowupCadence,
  computePipelineVelocity,
  computeStageHopVelocity,
  type StageTransitionRecord,
} from "@/lib/career-intel/pipeline-analytics";
import { PipelineIntelRow } from "@/components/dashboard/PipelineIntelRow";

interface PendingInviteRow {
  id: string;
  recruiter_job_id?: {
    company_name?: string | null;
    title?: string | null;
  } | null;
}

export default function SeekerDashboardPage() {
  const { t, fmt } = useI18n();
  const [loading, setLoading] = React.useState(true);
  const [applications, setApplications] = React.useState<Application[]>([]);
  const [transitions, setTransitions] = React.useState<StageTransitionRecord[]>([]);
  const [stats, setStats] = React.useState({
    activeApplications: 0,
    interviewRate: 0,
    offersReceived: 0,
    tokens: 0,
    stages: {
      wishlist: 0,
      applied: 0,
      phone_screen: 0,
      interview: 0,
      offer: 0,
    },
    upcomingInterview: null as Application | null,
    pendingInvite: null as PendingInviteRow | null,
  });

  React.useEffect(() => {
    async function loadDashboard() {
      // Load local transition ledger first so local-first mode works seamlessly
      let localTransitions: StageTransitionRecord[] = [];
      try {
        const raw = localStorage.getItem("huntboard_stage_transitions");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localTransitions = parsed;
        }
      } catch {
        // Ignore storage errors
      }
      setTransitions(localTransitions);

      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setLoading(false);
          return;
        }

        const [appsRes, tokensRes, invitesRes, timelineRes] = await Promise.all([
          supabase
            .from("applications")
            .select(
              "id, status, next_interview_at, job_title, company_id, company_name, applied_at, updated_at, salary_min, salary_max, salary_currency, created_at"
            )
            .eq("profile_id", user.id)
            .limit(200),
          supabase
            .from("ai_token_balance")
            .select("tokens_remaining")
            .eq("profile_id", user.id)
            .single(),
          supabase
            .from("invites")
            .select("*, recruiter_job_id(*)")
            .eq("receiver_id", user.id)
            .eq("status", "pending")
            .limit(1),
          supabase
            .from("application_timeline")
            .select("application_id, metadata, created_at")
            .eq("event_type", "status_change")
            .order("created_at", { ascending: true })
            .limit(500),
        ]);

        const dbTransitions: StageTransitionRecord[] = Array.isArray(timelineRes.data)
          ? timelineRes.data
              .map((row: { application_id: string; metadata: Record<string, unknown> | null; created_at: string }) => ({
                applicationId: row.application_id,
                from: typeof row.metadata?.from === "string" ? row.metadata.from : null,
                to: typeof row.metadata?.to === "string" ? row.metadata.to : "",
                timestamp: row.created_at,
              }))
              .filter((r) => Boolean(r.to))
          : [];
        if (dbTransitions.length > 0) {
          setTransitions(dbTransitions);
        }

        const apps: Application[] = (appsRes.data as Application[]) || [];
        setApplications(apps);
        const activeApps = apps.filter(
          (a) => !["rejected", "withdrawn", "no_response"].includes(a.status)
        );
        const offers = apps.filter((a) => a.status === "offer");

        const stages = {
          wishlist: 0,
          applied: 0,
          phone_screen: 0,
          interview: 0,
          offer: 0,
        };
        apps.forEach((a) => {
          if (stages[a.status as keyof typeof stages] !== undefined) {
            stages[a.status as keyof typeof stages]++;
          }
        });

        const interviews = apps.filter((a) => a.status === "interview");

        setStats({
          activeApplications: activeApps.length,
          interviewRate: computePipelineVelocity(apps).interviewRatePct,
          offersReceived: offers.length,
          tokens: tokensRes.data?.tokens_remaining || 0,
          stages,
          upcomingInterview: interviews.length > 0 ? interviews[0] : null,
          pendingInvite: (invitesRes.data?.[0] as PendingInviteRow) || null,
        });
      } catch (e) {
        console.error("Dashboard error:", e);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const totalFunnel = Object.values(stats.stages).reduce((a, b) => a + b, 0);

  const velocity = React.useMemo(
    () => computePipelineVelocity(applications),
    [applications]
  );

  const followups = React.useMemo(
    () => computeFollowupCadence(applications),
    [applications]
  );

  const hopVelocity = React.useMemo(
    () => computeStageHopVelocity(transitions),
    [transitions]
  );

  // Neutral graphite steps for early stages; single signal accent for active conversion (Interview / Offer)
  const funnelStages = [
    {
      stage: t.applications.stages.wishlist,
      count: stats.stages.wishlist,
      percentage: totalFunnel ? (stats.stages.wishlist / totalFunnel) * 100 : 0,
      barClass: "bg-[#d4d4d8] dark:bg-[#343438]",
      isSignal: false,
    },
    {
      stage: t.applications.stages.applied,
      count: stats.stages.applied,
      percentage: totalFunnel ? (stats.stages.applied / totalFunnel) * 100 : 0,
      barClass: "bg-[#a1a1aa] dark:bg-[#4a4a50]",
      isSignal: false,
    },
    {
      stage: t.applications.stages.phone_screen,
      count: stats.stages.phone_screen,
      percentage: totalFunnel ? (stats.stages.phone_screen / totalFunnel) * 100 : 0,
      barClass: "bg-[#71717a] dark:bg-[#63636b]",
      isSignal: false,
    },
    {
      stage: t.applications.stages.interview,
      count: stats.stages.interview,
      percentage: totalFunnel ? (stats.stages.interview / totalFunnel) * 100 : 0,
      barClass: "bg-[#0f766e] dark:bg-[#2dd4bf]",
      isSignal: true,
    },
    {
      stage: t.applications.stages.offer,
      count: stats.stages.offer,
      percentage: totalFunnel ? (stats.stages.offer / totalFunnel) * 100 : 0,
      barClass: "bg-[#16a34a] dark:bg-[#4cc38a]",
      isSignal: true,
    },
  ];

  const quickLinks = [
    {
      href: "/applications",
      icon: Briefcase,
      title: t.dashboard.kanbanCardTitle,
      subtitle: t.dashboard.kanbanCardSubtitle,
    },
    {
      href: "/cv",
      icon: FileText,
      title: t.dashboard.cvCardTitle,
      subtitle: t.dashboard.cvCardSubtitle,
    },
    {
      href: "/community",
      icon: Globe,
      title: t.dashboard.communityCardTitle,
      subtitle: t.dashboard.communityCardSubtitle,
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Page Header — context title, no greeting emoji */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.dashboard.welcome}
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/cv">
            <Button variant="secondary" size="default">
              <span>{t.dashboard.heroBtn1}</span>
            </Button>
          </Link>
          <Link href="/applications">
            <Button size="default">
              <span>{t.applications.kanbanView}</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards — numbers only, uniform padding, sentence case, tabular figures */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            {t.dashboard.activeApplications}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
            {loading ? "—" : stats.activeApplications}
          </div>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
            {loading ? "—" : `${totalFunnel} total`}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            {t.dashboard.interviewRate}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
            {loading ? "—" : fmt.formatPercent(stats.interviewRate, 1)}
          </div>
          <span className="text-xs text-[#737373] dark:text-[#85858b]">
            {t.dashboard.avgBenchmark}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            {t.dashboard.offersReceived}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
            {loading ? "—" : stats.offersReceived}
          </div>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
            {loading ? "—" : `${stats.stages.interview} in interview`}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            {t.dashboard.aiTokens}
          </span>
          <div className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
            {loading ? "—" : stats.tokens}
          </div>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1 text-xs text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
          >
            <span>{t.common.addKey}</span>
            <ChevronRight className="h-3.5 w-3.5 stroke-[1.5]" />
          </Link>
        </Card>
      </div>

      {/* Main Data Hierarchy: 8-col Primary Funnel Chart + 4-col Action & Schedule Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Chart (2/3 width) */}
        <div className="lg:col-span-8">
          <Card className="p-6 space-y-6">
            <div className="flex items-baseline justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.dashboard.funnelTitle}
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                {loading ? "—" : `${totalFunnel} tracked`}
              </span>
            </div>

            {!loading && totalFunnel === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325]">
                  <Inbox className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                    No applications recorded
                  </h3>
                  <p className="text-xs text-[#737373] dark:text-[#85858b] max-w-[260px]">
                    Add open roles to your pipeline to track stage conversion here
                  </p>
                </div>
                <Link href="/applications" className="pt-1">
                  <Button variant="secondary" size="sm">
                    <span>{t.applications.kanbanView}</span>
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Muted scale header */}
                <div className="grid grid-cols-12 items-center text-[11px] font-mono text-[#737373] dark:text-[#85858b]">
                  <div className="col-span-4 sm:col-span-3">{t.common.status}</div>
                  <div className="col-span-5 sm:col-span-7 flex justify-between px-1">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right">Count</div>
                </div>

                <div className="space-y-3">
                  {funnelStages.map((f) => (
                    <div
                      key={f.stage}
                      className="grid grid-cols-12 items-center gap-3"
                    >
                      <div className="col-span-4 sm:col-span-3 truncate text-sm text-[#525252] dark:text-[#a1a1a6]">
                        {f.stage}
                      </div>

                      <div className="col-span-5 sm:col-span-7">
                        <div className="relative h-6 w-full overflow-hidden rounded-[4px] bg-[#f4f4f5] dark:bg-[#232325]">
                          {/* Muted 50% reference hairline */}
                          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-black/[0.06] dark:bg-white/[0.06]" />
                          <div
                            className={`h-full rounded-[4px] transition-[opacity] duration-200 ${f.barClass}`}
                            style={{ width: `${Math.max(f.count > 0 ? 3 : 0, f.percentage)}%` }}
                          />
                        </div>
                      </div>

                      <div className="col-span-3 sm:col-span-2 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            f.isSignal && f.count > 0
                              ? "font-medium text-[#0f766e] dark:text-[#2dd4bf]"
                              : "text-[#171717] dark:text-[#ededed]"
                          }
                        >
                          {f.count}
                        </span>
                        <span className="ml-1.5 text-[#737373] dark:text-[#85858b]">
                          {fmt.formatPercent(f.percentage, 0)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (1/3 width): Schedule, Invites & Workbench Index */}
        <div className="lg:col-span-4 space-y-4">
          {/* Upcoming Interview Card */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                <Clock className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{t.dashboard.upcomingInterview}</span>
              </span>
              <Link
                href="/calendar"
                className="text-xs text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
              >
                {t.nav.calendar}
              </Link>
            </div>

            {!loading && stats.upcomingInterview ? (
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e] dark:bg-[#2dd4bf]" />
                  <h3 className="truncate text-sm font-medium text-[#171717] dark:text-[#ededed]">
                    {stats.upcomingInterview.job_title}
                  </h3>
                </div>
                {stats.upcomingInterview.company_name && (
                  <p className="pl-3.5 text-xs text-[#525252] dark:text-[#a1a1a6]">
                    {stats.upcomingInterview.company_name}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#737373] dark:text-[#85858b] leading-relaxed">
                {t.dashboard.noUpcomingInterviews}
              </p>
            )}
          </Card>

          {/* Pending Recruiter Invite */}
          {!loading && stats.pendingInvite && (
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.dashboard.recruiterInvite}
                </span>
                <Badge variant="default">{t.common.badgeNew}</Badge>
              </div>
              <div>
                <h3 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                  {stats.pendingInvite.recruiter_job_id?.company_name || "Company"}
                </h3>
                <p className="text-xs text-[#525252] dark:text-[#a1a1a6] mt-0.5">
                  {stats.pendingInvite.recruiter_job_id?.title || "Direct invitation"}
                </p>
              </div>
              <Link href="/invites">
                <Button variant="secondary" size="sm" className="w-full">
                  <span>{t.dashboard.reviewInvite}</span>
                </Button>
              </Link>
            </Card>
          )}

          {/* Workbench Index Ledger (nested radius: 12px card - 4px padding = 8px rows) */}
          <Card className="p-1 divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between rounded-[8px] px-3 py-3 transition-colors duration-150 hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 stroke-[1.5] text-[#737373] group-hover:text-[#0f766e] dark:text-[#85858b] dark:group-hover:text-[#2dd4bf] transition-colors duration-150" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#171717] dark:text-[#ededed]">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-[#737373] dark:text-[#85858b]">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 stroke-[1.5] text-[#737373] group-hover:text-[#171717] dark:text-[#85858b] dark:group-hover:text-[#ededed] transition-colors duration-150" />
                </Link>
              );
            })}
          </Card>

          {/* Quiet Calendar Link Row */}
          <Link
            href="/calendar"
            className="flex h-10 items-center justify-between rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-4 text-xs text-[#525252] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <span className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.dashboard.heroBtn2}</span>
            </span>
            <ChevronRight className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          </Link>
        </div>
      </div>

      {/* Career Intelligence Row: Cadence/Velocity & All-in Compensation */}
      <PipelineIntelRow
        velocity={velocity}
        followups={followups}
        hopVelocity={hopVelocity}
      />
    </div>
  );
}
