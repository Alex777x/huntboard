"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Building2,
  Users,
  Calendar,
  Globe,
  Settings,
  ChevronRight,
  MessageSquare,
  Inbox,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useI18n } from "@/components/providers/I18nProvider";
import { useMobileNav } from "@/components/providers/MobileNavProvider";

export function DossierMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7 shrink-0", className)}
    >
      <rect
        width="28"
        height="28"
        rx="6"
        className="fill-[#171717] dark:fill-[#232325]"
      />
      <rect
        x="0.5"
        y="0.5"
        width="27"
        height="27"
        rx="5.5"
        className="stroke-black/10 dark:stroke-white/12"
      />
      <path
        d="M7 8.5h14v2H7zM7 13h14v2H7z"
        className="fill-[#fafafa] dark:fill-[#ededed]"
      />
      <path
        d="M7 17.5h9v2H7z"
        className="fill-[#2dd4bf]"
      />
    </svg>
  );
}

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isOpen, close } = useMobileNav();

  const [appsCount, setAppsCount] = React.useState<number | null>(null);
  const [tokensRemaining, setTokensRemaining] = React.useState<number | null>(null);
  const [userName, setUserName] = React.useState<string>("Candidate");
  const [userRole, setUserRole] = React.useState<string>("Software Engineer");
  const [userInitials, setUserInitials] = React.useState<string>("U");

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
          .select("full_name, current_role")
          .eq("id", user.id)
          .single();

        if (profile?.full_name) {
          setUserName(profile.full_name);
          const parts = profile.full_name.trim().split(" ");
          setUserInitials(
            parts.length >= 2
              ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
              : parts[0].slice(0, 2).toUpperCase()
          );
        } else if (user.email) {
          const fallback = user.email.split("@")[0];
          setUserName(fallback);
          setUserInitials(fallback.slice(0, 2).toUpperCase());
        }

        if (profile?.current_role) {
          setUserRole(profile.current_role);
        }

        const { count } = await supabase
          .from("applications")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", user.id);

        if (typeof count === "number") {
          setAppsCount(count);
        }

        const { data: tokenData } = await supabase
          .from("ai_token_balance")
          .select("tokens_remaining")
          .eq("profile_id", user.id)
          .single();

        if (tokenData && typeof tokenData.tokens_remaining === "number") {
          setTokensRemaining(tokenData.tokens_remaining);
        }
      } catch (e) {
        console.error("Failed to load sidebar user data:", e);
      }
    }
    loadData();
  }, []);

  const seekerNavItems = [
    {
      title: t.nav.dashboard,
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: t.nav.applications,
      href: "/applications",
      icon: Briefcase,
      count: appsCount !== null ? String(appsCount) : undefined,
    },
    {
      title: t.nav.cv,
      href: "/cv",
      icon: FileText,
    },
    {
      title: t.nav.companies,
      href: "/companies",
      icon: Building2,
    },
    {
      title: t.nav.contacts,
      href: "/contacts",
      icon: Users,
    },
    {
      title: t.nav.calendar,
      href: "/calendar",
      icon: Calendar,
    },
    {
      title: t.nav.community,
      href: "/community",
      icon: Globe,
    },
    {
      title: t.nav.invites,
      href: "/invites",
      icon: Inbox,
    },
    {
      title: t.nav.profile,
      href: "/profile",
      icon: User,
    },
    {
      title: t.nav.settings,
      href: "/settings",
      icon: Settings,
    },
    {
      title: t.nav.feedback,
      href: "/feedback",
      icon: MessageSquare,
    },
  ];

  const renderContent = (isMobile = false) => (
    <>
      {/* Brand Header (56px, aligned with top Header) */}
      <div className="flex h-14 items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] px-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <DossierMark />
          <span className="truncate text-[16px] font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
            HuntBoard
          </span>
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
          {t.nav.navigation}
        </div>
        <nav className="space-y-0.5">
          {seekerNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname?.startsWith(`${item.href}/`));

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
                {item.count !== undefined && (
                  <span
                    className={cn(
                      "shrink-0 font-mono text-xs tabular-nums",
                      isActive
                        ? "text-[#171717] dark:text-[#ededed]"
                        : "text-[#737373] dark:text-[#85858b]"
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Quiet Token Balance Ledger */}
        <div className="mt-6 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.dashboard.aiTokens}
            </span>
            <Link
              href="/settings"
              onClick={() => {
                if (isMobile) close();
              }}
              className="inline-flex items-center gap-0.5 text-xs text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
            >
              <span>{t.common.addKey}</span>
              <ChevronRight className="h-3.5 w-3.5 stroke-[1.5]" />
            </Link>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-medium tabular-nums text-[#171717] dark:text-[#ededed]">
              {tokensRemaining !== null ? tokensRemaining : "0"}
            </span>
            <span className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.common.tokens.toLowerCase()}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#737373] dark:text-[#85858b] leading-snug">
            {t.common.aiTokensReady}
          </p>
        </div>
      </div>

      {/* Footer / Portal Switch & Profile */}
      <div className="border-t border-black/[0.08] dark:border-white/[0.08] p-3 space-y-1">
        <Link
          href="/recruiter/jobs"
          onClick={() => {
            if (isMobile) close();
          }}
          className="flex h-9 items-center justify-between rounded-[8px] px-3 text-xs font-medium text-[#525252] hover:bg-black/[0.04] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:bg-white/[0.04] dark:hover:text-[#ededed] transition-colors duration-150"
        >
          <span>{t.nav.recruiterPortal}</span>
          <ChevronRight className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
        </Link>

        <Link
          href="/profile"
          onClick={() => {
            if (isMobile) close();
          }}
          className="group flex items-center justify-between rounded-[8px] p-2 transition-colors duration-150 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar className="h-8 w-8 rounded-[6px] border border-black/[0.08] dark:border-white/[0.08]">
              <AvatarImage src="" />
              <AvatarFallback className="rounded-[6px] bg-white dark:bg-[#232325] font-mono text-xs font-medium text-[#171717] dark:text-[#ededed]">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="truncate text-xs font-medium text-[#171717] dark:text-[#ededed]">
                {userName}
              </span>
              <span className="truncate text-xs text-[#737373] dark:text-[#85858b]">
                {userRole}
              </span>
            </div>
          </div>
          <Settings className="h-4 w-4 shrink-0 stroke-[1.5] text-[#737373] group-hover:text-[#171717] dark:text-[#85858b] dark:group-hover:text-[#ededed] transition-colors duration-150" />
        </Link>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Static Sidebar (240px) */}
      <aside
        data-sidebar
        className={cn(
          "hidden md:flex sticky top-0 h-screen w-60 shrink-0 flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] text-[#171717] dark:text-[#ededed] z-40",
          className
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer */}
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
