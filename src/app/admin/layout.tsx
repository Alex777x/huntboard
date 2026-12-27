"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Coins,
  Flag,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useI18n } from "@/components/providers/I18nProvider";
import { useMobileNav } from "@/components/providers/MobileNavProvider";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isOpen, close, toggle } = useMobileNav();

  const navItems = [
    { title: t.admin.navUsers, href: "/admin/users", icon: Users },
    { title: t.admin.navBalances, href: "/admin/balance", icon: Coins },
    { title: t.admin.navFeedback, href: "/admin/feedback", icon: Flag },
  ];

  const renderContent = (isMobile = false) => (
    <>
      {/* Brand Header (56px, aligned with Sidebar.tsx) */}
      <div className="flex h-14 items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] px-4">
        <Link href="/admin/users" className="flex items-center gap-2.5 min-w-0">
          <DossierMark />
          <span className="truncate text-[16px] font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
            HuntBoard
          </span>
          <span className="shrink-0 rounded-[4px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-1.5 py-0.5 text-[11px] font-normal text-[#525252] dark:text-[#a1a1a6]">
            Admin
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
          {t.nav.adminConsole}
        </div>
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (isMobile) close();
                }}
                className={cn(
                  "group flex h-9 items-center gap-2.5 rounded-[8px] border px-3 text-[14px] transition-[background-color,color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isActive
                    ? "bg-white text-[#171717] font-medium border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-[#232325] dark:text-[#ededed] dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "border-transparent font-normal text-[#525252] hover:bg-black/[0.04] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:bg-white/[0.04] dark:hover:text-[#ededed]"
                )}
              >
                <item.icon
                  className={cn(
                    "h-4 w-4 shrink-0 stroke-[1.5] transition-colors duration-150",
                    isActive
                      ? "text-[#0f766e] dark:text-[#2dd4bf]"
                      : "text-[#737373] group-hover:text-[#525252] dark:text-[#85858b] dark:group-hover:text-[#a1a1a6]"
                  )}
                />
                <span className="truncate">{item.title}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="border-t border-black/[0.08] dark:border-white/[0.08] p-3 space-y-2">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="w-full justify-start"
        >
          <Link
            href="/dashboard"
            onClick={() => {
              if (isMobile) close();
            }}
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
            <span>{t.common.backToApp}</span>
          </Link>
        </Button>
        <div className="flex items-center justify-between px-2 pt-1 text-xs text-[#737373] dark:text-[#85858b]">
          <span className="font-mono tabular-nums">Admin v1.0</span>
          <ThemeToggle />
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] flex-col md:flex-row">
      {/* Mobile Topbar for Admin */}
      <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] px-4 md:hidden">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label="Menu"
          >
            <Menu className="h-4 w-4 stroke-[1.5]" />
          </Button>
          <DossierMark className="h-6 w-6" />
          <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
            {t.nav.adminConsole}
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* 1. Desktop Sticky Admin Sidebar (240px) */}
      <aside className="hidden md:flex sticky top-0 h-screen w-60 shrink-0 flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] text-[#171717] dark:text-[#ededed] z-40">
        {renderContent(false)}
      </aside>

      {/* 2. Mobile Drawer */}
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

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
