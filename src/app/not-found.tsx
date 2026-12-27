"use client";

import * as React from "react";
import Link from "next/link";
import { Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";
import { useI18n } from "@/components/providers/I18nProvider";

export default function NotFound() {
  const { locale } = useI18n();

  const text = {
    en: {
      code: "404",
      title: "Page not found",
      description:
        "The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.",
      home: "Return to dashboard",
      search: "Browse community jobs",
    },
    ru: {
      code: "404",
      title: "Страница не найдена",
      description:
        "Страница, которую вы ищете, возможно, была удалена, переименована или временно недоступна.",
      home: "Вернуться на дашборд",
      search: "Посмотреть вакансии сообщества",
    },
    pl: {
      code: "404",
      title: "Nie znaleziono strony",
      description:
        "Strona, której szukasz, mogła zostać usunięta, zmieniła nazwę lub jest tymczasowo niedostępna.",
      home: "Wróć do pulpitu",
      search: "Przeglądaj oferty społeczności",
    },
  }[locale] || {
    code: "404",
    title: "Page not found",
    description: "The page you are looking for does not exist.",
    home: "Return to dashboard",
    search: "Browse community jobs",
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] p-6">
      <div className="max-w-md w-full rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DossierMark />
            <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
              HuntBoard
            </span>
          </Link>
          <span className="rounded-[6px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-[#525252] dark:text-[#a1a1a6]">
            {text.code}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-[22px] leading-[1.2] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            {text.title}
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
            {text.description}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/dashboard">
              <Home className="h-4 w-4 stroke-[1.5]" />
              <span>{text.home}</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href="/community">
              <Search className="h-4 w-4 stroke-[1.5]" />
              <span>{text.search}</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
