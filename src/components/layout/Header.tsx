"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Menu, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/components/providers/I18nProvider";
import { useMobileNav } from "@/components/providers/MobileNavProvider";
import { usePwa } from "@/components/pwa/PwaProvider";

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useI18n();
  const { toggle } = useMobileNav();
  const { canInstall, isInstalled, installApp } = usePwa();

  const isRecruiter = pathname?.startsWith("/recruiter");
  const isAdmin = pathname?.startsWith("/admin");
  const [initials, setInitials] = React.useState(isRecruiter ? "R" : "U");

  React.useEffect(() => {
    async function fetchUser() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const name = user.user_metadata?.full_name || user.email?.split("@")[0] || "";
          if (name) {
            const parts = name.trim().split(" ");
            const init =
              parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : parts[0].slice(0, 2);
            setInitials(init.toUpperCase());
          }
        }
      } catch {
        // Fallback initials already set
      }
    }
    fetchUser();
  }, [isRecruiter]);

  const modeLabel = isRecruiter
    ? t.nav.employerMode
    : isAdmin
      ? t.nav.adminMode
      : t.nav.seekerMode;

  const modeDotColor = isAdmin
    ? "bg-[#dc2626] dark:bg-[#e5484d]"
    : "bg-[#0f766e] dark:bg-[#2dd4bf]";

  return (
    <header
      data-header
      className="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa]/95 dark:bg-[#141415]/95 px-4 md:px-6 backdrop-blur-md gap-4"
    >
      {/* Left: Mobile Menu & Search with Signature Keycap */}
      <div className="flex w-full max-w-sm items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          className="md:hidden h-8 w-8 shrink-0"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-4 w-4 stroke-[1.5]" />
        </Button>

        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            placeholder={t.common.searchPlaceholder}
            className="h-8 pl-9 pr-12 text-xs bg-[#f4f4f5] dark:bg-[#19191b] border-black/[0.08] dark:border-white/[0.08]"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center rounded-[4px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-1.5 py-0.5 font-mono text-[11px] leading-none text-[#737373] dark:text-[#85858b]">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Quiet Mode Status */}
        <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 text-xs text-[#525252] dark:text-[#a1a1a6]">
          <span className={`h-1.5 w-1.5 rounded-full ${modeDotColor}`} />
          <span>{modeLabel}</span>
        </div>

        {/* Language Selector (no flag emojis) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 px-2.5 font-mono text-xs">
              {locale.toUpperCase()}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36 text-xs">
            <DropdownMenuItem
              onClick={() => setLocale("en")}
              className="flex items-center justify-between cursor-pointer"
            >
              <span>English</span>
              <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">EN</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLocale("ru")}
              className="flex items-center justify-between cursor-pointer"
            >
              <span>Русский</span>
              <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">RU</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLocale("pl")}
              className="flex items-center justify-between cursor-pointer"
            >
              <span>Polski</span>
              <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">PL</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {canInstall && !isInstalled && (
          <Button
            size="sm"
            variant="secondary"
            onClick={installApp}
            className="hidden sm:inline-flex h-8 px-2.5 text-xs gap-1.5"
            title={t.pwa.installApp}
          >
            <Download className="h-4 w-4 stroke-[1.5]" />
            <span className="hidden md:inline">{t.pwa.installApp}</span>
          </Button>
        )}

        <ThemeToggle />

        {/* Flat Monospaced User Tile */}
        <Link href={isRecruiter ? "/recruiter/verify" : "/profile"}>
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] font-mono text-xs font-medium text-[#171717] dark:text-[#ededed] hover:border-[#0f766e] dark:hover:border-[#2dd4bf] transition-colors duration-150 cursor-pointer">
            {initials}
          </div>
        </Link>
      </div>
    </header>
  );
}
