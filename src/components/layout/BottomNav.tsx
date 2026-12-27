"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  KanbanSquare,
  FileText,
  Calendar,
  User,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const navItems = [
    {
      href: "/dashboard",
      label: t.pwa.bottomNav.dashboard,
      icon: LayoutDashboard,
      isActive: pathname === "/dashboard",
    },
    {
      href: "/applications",
      label: t.pwa.bottomNav.applications,
      icon: KanbanSquare,
      isActive: pathname.startsWith("/applications"),
    },
    {
      href: "/cv",
      label: t.pwa.bottomNav.cv,
      icon: FileText,
      isActive: pathname.startsWith("/cv"),
    },
    {
      href: "/calendar",
      label: t.pwa.bottomNav.calendar,
      icon: Calendar,
      isActive: pathname.startsWith("/calendar"),
    },
    {
      href: "/profile",
      label: t.pwa.bottomNav.profile,
      icon: User,
      isActive: pathname.startsWith("/profile") || pathname.startsWith("/settings"),
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fafafa]/95 dark:bg-[#0f0f10]/95 backdrop-blur-md border-t border-black/[0.08] dark:border-white/[0.08] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      aria-label="Mobile Bottom Navigation"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-w-[3.5rem] py-1 px-2 rounded-[8px] transition-colors duration-150 ${
                item.isActive
                  ? "text-[#0f766e] dark:text-[#2dd4bf] font-medium"
                  : "text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] font-normal"
              }`}
            >
              <Icon className="h-4 w-4 stroke-[1.5]" />
              <span className="text-[11px] leading-4 mt-1 truncate max-w-[4.5rem]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
