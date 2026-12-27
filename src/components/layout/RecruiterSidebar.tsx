"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Users2,
  ShieldCheck,
  Send,
  ArrowLeftRight,
  Globe,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";
import { useI18n } from "@/components/providers/I18nProvider";
import { useMobileNav } from "@/components/providers/MobileNavProvider";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: string;
}

export function RecruiterSidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isOpen, close } = useMobileNav();

  const [activeJobsCount, setActiveJobsCount] = React.useState<number | null>(null);
  const [companyName, setCompanyName] = React.useState<string>("");
  const [isVerified, setIsVerified] = React.useState<boolean>(false);

  React.useEffect(() => {
    async function loadData() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profile } = await supabase
          .from("profiles")
          .select("company_name, is_verified_recruiter")
          .eq("id", user.id)
          .single();

        if (profile) {
          if (profile.company_name) setCompanyName(profile.company_name);
          setIsVerified(Boolean(profile.is_verified_recruiter));
        }

        const { count } = await supabase
          .from("recruiter_jobs")
          .select("id", { count: "exact", head: true })
          .eq("recruiter_id", user.id)
          .eq("status", "active");

        if (typeof count === "number") {
          setActiveJobsCount(count);
        }
      } catch (e) {
        console.error("Failed to load recruiter sidebar data:", e);
      }
    }
    loadData();
  }, []);

  const recruiterNavItems: NavItem[] = [
    {
      title: t.recruiter.jobsTitle,
      href: "/recruiter/jobs",
      icon: Briefcase,
      meta: activeJobsCount !== null ? String(activeJobsCount) : undefined,
    },
    {
      title: t.recruiter.talentTitle,
      href: "/recruiter/talent",
      icon: Users2,
    },
    {
      title: t.recruiter.invitesTitle,
      href: "/recruiter/invites",
      icon: Send,
    },
    {
      title: t.nav.community,
      href: "/recruiter/community",
      icon: Globe,
    },
    {
      title: t.recruiter.verifyTitle,
      href: "/recruiter/verify",
      icon: ShieldCheck,
    },
  ];

  const renderContent = (isMobile = false) => (
    <>
      {/* Brand Header (56px) */}
      <div className="flex h-14 items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] px-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <DossierMark />
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="truncate text-[16px] font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
              HuntBoard
            </span>
            <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">
              recruiter
            </span>
          </div>
        </Link>

        {isMobile && (
          <button
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-black/[0.05] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-white/[0.06] dark:hover:text-[#ededed] transition-colors duration-150"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        )}
      </div>

      {/* Main Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-3 text-xs font-normal text-[#737373] dark:text-[#85858b]">
          {t.nav.hiringPipeline}
        </div>
        <nav className="space-y-0.5">
          {recruiterNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/recruiter/jobs" && pathname?.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (isMobile) close();
                }}
                className={cn(
                  "group flex h-9 items-center justify-between rounded-[8px] border px-3 text-[14px] transition-[background-color,color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isActive
                    ? "bg-white text-[#171717] font-medium border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-[#232325] dark:text-[#ededed] dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "border-transparent font-normal text-[#525252] hover:bg-black/[0.04] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:bg-white/[0.04] dark:hover:text-[#ededed]"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <item.icon
                    className={cn(
                      "h-4 w-4 shrink-0 stroke-[1.5] transition-colors duration-150",
                      isActive
                        ? "text-[#0f766e] dark:text-[#2dd4bf]"
                        : "text-[#737373] group-hover:text-[#525252] dark:text-[#85858b] dark:group-hover:text-[#a1a1a6]"
                    )}
                  />
                  <span className="truncate">{item.title}</span>
                </div>
                {item.meta !== undefined && (
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                    {item.meta}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Quiet Company Verification Card */}
        <div className="mt-6 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 space-y-2">
          <div className="space-y-1">
            <span className="block truncate text-xs font-medium text-[#171717] dark:text-[#ededed]">
              {companyName || t.nav.employerPortal}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#525252] dark:text-[#a1a1a6]">
              <span
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  isVerified ? "bg-[#16a34a] dark:bg-[#4cc38a]" : "bg-[#737373] dark:bg-[#85858b]"
                )}
              />
              <span>{isVerified ? t.common.verified : t.recruiter.pendingStatus}</span>
            </span>
          </div>
          <p className="text-xs text-[#737373] dark:text-[#85858b] leading-snug">
            {isVerified ? t.recruiter.domainVerified : t.recruiter.verificationDesc}
          </p>
        </div>
      </div>

      {/* Switch to Seeker Mode Footer */}
      <div className="border-t border-black/[0.08] dark:border-white/[0.08] p-3">
        <Link
          href="/dashboard"
          onClick={() => {
            if (isMobile) close();
          }}
        >
          <Button variant="secondary" size="sm" className="w-full justify-between text-xs">
            <span className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.nav.switchSeeker}</span>
            </span>
          </Button>
        </Link>
      </div>
    </>
  );

  return (
    <>
      <aside
        data-sidebar
        className={cn(
          "hidden md:flex sticky top-0 h-screen w-60 shrink-0 flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] text-[#171717] dark:text-[#ededed] z-40",
          className
        )}
      >
        {renderContent(false)}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity duration-150"
            onClick={close}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[85vw] flex flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] text-[#171717] dark:text-[#ededed]">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
