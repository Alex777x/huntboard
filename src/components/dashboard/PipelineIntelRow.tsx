"use client";

import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/providers/I18nProvider";
import {
  CompCurrency,
  computeAllInComp,
  type FollowupSummary,
  type PipelineVelocityReport,
  type StageHopVelocityReport,
} from "@/lib/career-intel/pipeline-analytics";

interface PipelineIntelRowProps {
  velocity: PipelineVelocityReport;
  followups: FollowupSummary;
  hopVelocity: StageHopVelocityReport;
}

export function PipelineIntelRow({ velocity, followups, hopVelocity }: PipelineIntelRowProps) {
  const { t, fmt } = useI18n();
  const [compCurrency, setCompCurrency] = React.useState<CompCurrency>("EUR");
  const [compBase, setCompBase] = React.useState("95000");
  const [compBonus, setCompBonus] = React.useState("10");
  const [compPension, setCompPension] = React.useState("4");
  const [compBenefits, setCompBenefits] = React.useState("2400");
  const [compEquity, setCompEquity] = React.useState("12000");
  const [compCommute, setCompCommute] = React.useState("120");

  const compResult = React.useMemo(
    () =>
      computeAllInComp({
        currency: compCurrency,
        baseAnnual: Number(compBase) || 0,
        bonusPct: Number(compBonus) || 0,
        pensionMatchPct: Number(compPension) || 0,
        benefitsAnnual: Number(compBenefits) || 0,
        equityAnnual: Number(compEquity) || 0,
        commuteMonthly: Number(compCommute) || 0,
      }),
    [compCurrency, compBase, compBonus, compPension, compBenefits, compEquity, compCommute]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Pipeline Cadence & Velocity */}
      <Card className="lg:col-span-6 p-6 space-y-5">
        <div className="flex items-baseline justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
            {t.dashboard.intel.velocityTitle}
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
            {velocity.waitingCount} {t.dashboard.intel.waitingNote}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 p-3 space-y-1">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.dashboard.intel.responseRate}
            </span>
            <div className="font-mono text-xl font-medium tabular-nums text-[#171717] dark:text-[#ededed]">
              {fmt.formatPercent(velocity.responseRatePct, 1)}
            </div>
          </div>
          <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 p-3 space-y-1">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.dashboard.intel.medianWait}
            </span>
            <div className="font-mono text-xl font-medium tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
              {velocity.medianWaitingDays !== null
                ? `${velocity.medianWaitingDays}${t.dashboard.intel.daysUnit}`
                : "—"}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
            <span>{t.dashboard.intel.followUpsNeeded}</span>
            <span className="font-mono tabular-nums">{followups.overdueList.length}</span>
          </div>

          {followups.overdueList.length === 0 ? (
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.dashboard.intel.noFollowUps}
            </p>
          ) : (
            <div className="space-y-1.5">
              {followups.overdueList.slice(0, 3).map((item) => (
                <Link
                  key={item.applicationId}
                  href="/applications"
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 px-3 py-2 text-xs hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#171717] dark:text-[#ededed] truncate">
                      {item.jobTitle}
                    </div>
                    <div className="text-[11px] text-[#737373] dark:text-[#85858b] truncate">
                      {item.companyName}
                    </div>
                  </div>
                  <Badge variant={item.level === "stale" ? "destructive" : "warning"}>
                    {item.daysElapsed}
                    {t.dashboard.intel.daysUnit}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        {velocity.isSmallSample && (
          <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
            {t.dashboard.intel.smallSample}
          </p>
        )}

        {/* Hop-by-hop Stage Transition Velocity Ledger */}
        <div className="space-y-2 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
            <span>{t.dashboard.intel.stageHopsTitle}</span>
            <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
              {hopVelocity.totalTransitions}
            </span>
          </div>

          {hopVelocity.hops.every((h) => h.count === 0) ? (
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.dashboard.intel.stageHopsEmpty}
            </p>
          ) : (
            <div className="space-y-1.5">
              {hopVelocity.hops.map((h) => {
                const labelMap: Record<string, string> = {
                  "applied->phone_screen": t.dashboard.intel.hopAppliedToScreen,
                  "phone_screen->interview": t.dashboard.intel.hopScreenToInterview,
                  "interview->offer": t.dashboard.intel.hopInterviewToOffer,
                  "applied->rejected": t.dashboard.intel.hopAppliedToRejected,
                };
                return (
                  <div
                    key={h.hop}
                    className="flex items-center justify-between gap-2 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 px-3 py-1.5 text-xs"
                  >
                    <span className="text-[#525252] dark:text-[#a1a1a6] truncate">
                      {labelMap[h.hop] || h.hop}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                      <span className="text-[#171717] dark:text-[#ededed]">
                        {t.dashboard.intel.medianLabel}:{" "}
                        {h.medianDays !== null
                          ? `${h.medianDays}${t.dashboard.intel.daysUnit}`
                          : "—"}
                      </span>
                      <span className="text-[#737373] dark:text-[#85858b]">
                        {t.dashboard.intel.p75Label}:{" "}
                        {h.p75Days !== null ? `${h.p75Days}${t.dashboard.intel.daysUnit}` : "—"}
                      </span>
                      <span className="text-[#737373] dark:text-[#85858b]">
                        {t.dashboard.intel.samplesLabel}={h.count}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* All-in Compensation Calculator (locale-aware via fmt.formatCurrency) */}
      <Card className="lg:col-span-6 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <div>
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
              {t.dashboard.intel.compTitle}
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.dashboard.intel.compSubtitle}
            </p>
          </div>
          <select
            value={compCurrency}
            onChange={(e) => setCompCurrency(e.target.value as CompCurrency)}
            aria-label={t.dashboard.intel.currency}
            className="h-8 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono text-xs text-[#171717] dark:text-[#ededed]"
          >
            <option value="EUR">EUR</option>
            <option value="PLN">PLN</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.baseSalary}</span>
            <input
              type="number"
              min="0"
              value={compBase}
              onChange={(e) => setCompBase(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.bonusPct}</span>
            <input
              type="number"
              min="0"
              value={compBonus}
              onChange={(e) => setCompBonus(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.pensionPct}</span>
            <input
              type="number"
              min="0"
              value={compPension}
              onChange={(e) => setCompPension(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.benefitsAnnual}</span>
            <input
              type="number"
              min="0"
              value={compBenefits}
              onChange={(e) => setCompBenefits(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.equityAnnual}</span>
            <input
              type="number"
              min="0"
              value={compEquity}
              onChange={(e) => setCompEquity(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#525252] dark:text-[#a1a1a6]">{t.dashboard.intel.commuteMonthly}</span>
            <input
              type="number"
              min="0"
              value={compCommute}
              onChange={(e) => setCompCommute(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-black/[0.08] dark:border-white/[0.08]">
          <div className="space-y-0.5">
            <span className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.dashboard.intel.cashTotal}
            </span>
            <div className="font-mono text-lg font-medium tabular-nums text-[#171717] dark:text-[#ededed]">
              {fmt.formatCurrency(compResult.cashTotal, compCurrency)}
            </div>
          </div>
          <div className="space-y-0.5 text-right">
            <span className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.dashboard.intel.allInAnnual}
            </span>
            <div className="font-mono text-xl font-medium tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
              {fmt.formatCurrency(compResult.allInTotal, compCurrency)}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
