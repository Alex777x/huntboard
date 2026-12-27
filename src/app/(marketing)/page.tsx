"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Kanban,
  FileCheck2,
  ShieldCheck,
  Check,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useI18n } from "@/components/providers/I18nProvider";

const PREVIEW_PIPELINE = [
  {
    company: "Allegro",
    role: "Staff Java Engineer",
    location: "Warsaw · Hybrid",
    stage: "Interview · Thu 14:00",
    salary: "€9,500",
    active: true,
  },
  {
    company: "Linear",
    role: "Product Engineer",
    location: "Remote EU",
    stage: "Offer",
    salary: "€11,200",
    active: false,
  },
  {
    company: "Adyen",
    role: "Senior Backend Engineer",
    location: "Amsterdam",
    stage: "Applied",
    salary: "€8,800",
    active: false,
  },
] as const;

const PREVIEW_AUDIT_ROWS = [
  { term: "Java 21 & Spring Boot", status: "matched", matched: true },
  { term: "PostgreSQL query tuning", status: "matched", matched: true },
  { term: "Apache Kafka streams", status: "in prose", matched: true },
  { term: "Kubernetes operators", status: "missing", matched: false },
] as const;

export default function LandingPage() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed]">
      {/* Quiet Navigation (64px) */}
      <header className="sticky top-0 z-40 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa]/95 dark:bg-[#141415]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 md:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <DossierMark />
              <span className="text-[16px] font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
                HuntBoard
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm text-[#525252] dark:text-[#a1a1a6]">
              <Link
                href="/community"
                className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                {t.nav.community}
              </Link>
              <Link
                href="/recruiter/jobs"
                className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                {t.nav.recruiterPortal}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden sm:inline-flex px-2 py-1.5 text-sm text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed] transition-colors duration-150"
            >
              {t.auth.login}
            </Link>
            <Link href="/dashboard">
              <Button size="default">
                <span>{t.landing.getStarted}</span>
                <ArrowRight className="h-4 w-4 stroke-[1.5]" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* First Screen: Asymmetric Split Hero */}
      <section className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[1440px] items-center px-6 py-12 md:px-8 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Calm Copy & Two Actions */}
          <div className="lg:col-span-5 space-y-6">
            <h1 className="text-[36px] sm:text-[44px] lg:text-[52px] font-medium leading-[1.06] tracking-[-0.025em] text-[#171717] dark:text-[#ededed]">
              {t.landing.heroTitle}
            </h1>

            <p className="max-w-[34rem] text-[17px] leading-[28px] text-[#525252] dark:text-[#a1a1a6]">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/dashboard">
                <Button size="lg">
                  <span>{t.landing.getStarted}</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                </Button>
              </Link>
              <Link href="/community">
                <Button size="lg" variant="secondary">
                  <span>{t.nav.community}</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Column: The Moment — Live Workbench & ATS Dossier Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-none">
              {/* Workbench Window Bar */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2 font-mono text-xs text-[#737373] dark:text-[#85858b]">
                  <span className="h-2 w-2 rounded-full bg-[#0f766e] dark:bg-[#2dd4bf]" />
                  <span>huntboard / pipeline · q4</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                    3 active
                  </span>
                  <kbd className="inline-flex items-center rounded-[4px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#19191b] px-1.5 py-0.5 font-mono text-[11px] leading-none text-[#737373] dark:text-[#85858b]">
                    ⌘K
                  </kbd>
                </div>
              </div>

              {/* Nested Radius Panels (outer 16px - 8px step = inner 8px) */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {/* Left Panel: Pipeline Dossier */}
                <div className="md:col-span-7 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
                    <span className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                      {t.nav.applications}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b]">
                      EUR / mo
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {PREVIEW_PIPELINE.map((row) => (
                      <div
                        key={row.company}
                        className={`flex items-center justify-between gap-3 rounded-[6px] px-3 py-2.5 transition-colors ${
                          row.active
                            ? "bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08]"
                            : "border border-transparent"
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                row.active
                                  ? "bg-[#0f766e] dark:bg-[#2dd4bf]"
                                  : "bg-[#737373]/50 dark:bg-[#85858b]/60"
                              }`}
                            />
                            <span className="truncate text-sm font-medium text-[#171717] dark:text-[#ededed]">
                              {row.company}
                            </span>
                            <span className="truncate text-xs text-[#737373] dark:text-[#85858b]">
                              {row.location}
                            </span>
                          </div>
                          <p className="truncate pl-3.5 text-xs text-[#525252] dark:text-[#a1a1a6]">
                            {row.role}
                          </p>
                        </div>

                        <div className="shrink-0 text-right space-y-0.5">
                          <div className="font-mono text-xs font-medium tabular-nums text-[#171717] dark:text-[#ededed]">
                            {row.salary}
                          </div>
                          <div
                            className={`font-mono text-[11px] tabular-nums ${
                              row.active
                                ? "text-[#0f766e] dark:text-[#2dd4bf]"
                                : "text-[#737373] dark:text-[#85858b]"
                            }`}
                          >
                            {row.stage}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Panel: ATS Parse & Match Sheet */}
                <div className="md:col-span-5 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
                      <span className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                        {t.landing.feature1Title}
                      </span>
                      <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">
                        A4 · 1p
                      </span>
                    </div>

                    {/* Focal Metric */}
                    <div className="mt-3 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-[30px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
                          92
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                          /100
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#0f766e] dark:text-[#2dd4bf]">
                        Allegro · JD
                      </span>
                    </div>

                    {/* Single Signal Bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[4px] bg-[#f4f4f5] dark:bg-[#232325]">
                      <div
                        className="h-full rounded-[4px] bg-[#0f766e] dark:bg-[#2dd4bf]"
                        style={{ width: "92%" }}
                      />
                    </div>

                    {/* Requirement Rows */}
                    <div className="mt-4 space-y-2">
                      {PREVIEW_AUDIT_ROWS.map((item) => (
                        <div
                          key={item.term}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.matched ? (
                              <Check className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-[#0f766e] dark:text-[#2dd4bf]" />
                            ) : (
                              <Minus className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                            )}
                            <span className="truncate text-[#525252] dark:text-[#a1a1a6]">
                              {item.term}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#737373] dark:text-[#85858b]">
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Below-the-fold Architectural Ledger (Varied Column Widths: 5 / 4 / 3) */}
      <section className="border-t border-black/[0.08] dark:border-white/[0.08] py-20">
        <div className="mx-auto max-w-[1440px] px-6 md:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                  01
                </span>
                <Kanban className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </div>
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.dashboard.kanbanCardTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#525252] dark:text-[#a1a1a6]">
                {t.applications.subtitle}
              </p>
            </div>

            <div className="lg:col-span-4 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                  02
                </span>
                <FileCheck2 className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </div>
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.landing.feature1Title}
              </h2>
              <p className="text-sm leading-relaxed text-[#525252] dark:text-[#a1a1a6]">
                {t.landing.feature1Desc}
              </p>
            </div>

            <div className="lg:col-span-3 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                  03
                </span>
                <ShieldCheck className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </div>
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.nav.recruiterPortal}
              </h2>
              <p className="text-sm leading-relaxed text-[#525252] dark:text-[#a1a1a6]">
                {t.landing.feature3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-black/[0.08] dark:border-white/[0.08] py-8">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-4 px-6 md:px-8 text-xs text-[#737373] dark:text-[#85858b]">
          <div className="flex items-center gap-2.5">
            <DossierMark className="h-5 w-5" />
            <span className="font-medium text-[#171717] dark:text-[#ededed]">HuntBoard</span>
            <span className="font-mono">· MIT</span>
          </div>
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
            >
              {t.nav.dashboard}
            </Link>
            <Link
              href="/community"
              className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
            >
              {t.nav.community}
            </Link>
            <Link
              href="/recruiter/jobs"
              className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
            >
              {t.nav.recruiterPortal}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
