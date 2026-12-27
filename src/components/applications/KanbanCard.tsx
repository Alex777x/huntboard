"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  Star,
  ExternalLink,
  GripVertical,
  Clock,
  Repeat,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Application } from "@/types/database";
import { safeHref } from "@/lib/utils";
import { useI18n } from "@/components/providers/I18nProvider";
import type { RepostAlert } from "@/lib/career-intel/repost-detector";
import type { FollowupItem } from "@/lib/career-intel/pipeline-analytics";
import type { LivenessCheckResult } from "@/lib/career-intel/link-liveness";

interface KanbanCardProps {
  application: Application;
  onEdit?: (app: Application) => void;
  repostAlert?: RepostAlert;
  followupAlert?: FollowupItem;
  liveness?: LivenessCheckResult;
}

export const KanbanCard = React.memo(function KanbanCard({
  application,
  onEdit,
  repostAlert,
  followupAlert,
  liveness,
}: KanbanCardProps) {
  const { t, fmt } = useI18n();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: application.id });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    cursor: "grab",
  };

  const atsScore = application.ats_score?.score;
  const priorityValue = application.priority || 3;
  const hasSalary = Boolean(application.salary_min);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="touch-none select-none"
    >
      <Card
        onClick={() => {
          if (!isDragging) {
            onEdit?.(application);
          }
        }}
        className="group relative border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 transition-colors duration-150 hover:bg-[#f4f4f5] dark:hover:bg-[#232325] active:cursor-grabbing"
      >
        {/* Top Row: Company & ATS Match */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[#737373] dark:text-[#85858b] group-hover:text-[#171717] dark:group-hover:text-[#ededed] p-0.5 -ml-1 rounded-[4px] transition-colors duration-150">
              <GripVertical className="h-3.5 w-3.5 stroke-[1.5]" />
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] truncate">
                {application.company_name || application.company_id || "Company"}
              </span>
              {application.job_url && (
                <a
                  href={safeHref(application.job_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-[#737373] hover:text-[#0f766e] dark:text-[#85858b] dark:hover:text-[#2dd4bf] transition-colors duration-150"
                >
                  <ExternalLink className="h-3.5 w-3.5 stroke-[1.5]" />
                </a>
              )}
            </div>
          </div>

          {atsScore != null && (
            <div className="flex items-center rounded-[4px] bg-[#0f766e]/10 border border-[#0f766e]/25 dark:bg-[#2dd4bf]/10 dark:border-[#2dd4bf]/25 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#0f766e] dark:text-[#2dd4bf] shrink-0">
              <span>{fmt.formatPercent(atsScore, 0)}</span>
            </div>
          )}
        </div>

        {/* Role Title */}
        <h4 className="mt-1 text-[13px] leading-snug font-medium text-[#171717] dark:text-[#ededed] group-hover:text-[#0f766e] dark:group-hover:text-[#2dd4bf] transition-colors duration-150 line-clamp-1">
          {application.job_title}
        </h4>

        {/* Middle Metadata: Salary & Location */}
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span
            className={
              hasSalary
                ? "font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]"
                : "text-[#737373] dark:text-[#85858b]"
            }
          >
            {application.salary_min && application.salary_max
              ? fmt.formatSalaryCompact(application.salary_min, application.salary_max, application.salary_currency || "USD")
              : application.salary_min
              ? fmt.formatSalaryCompact(application.salary_min, null, application.salary_currency || "USD")
              : t.applications.salaryUnlisted}
          </span>
          <span className="text-[#737373] dark:text-[#85858b] truncate max-w-[96px]">
            {application.job_location || application.work_format}
          </span>
        </div>

        {/* Quiet Intelligence Pills: Follow-up Due, Repost Guard & Link Liveness */}
        {(repostAlert ||
          (followupAlert && followupAlert.level !== "ok") ||
          (liveness && liveness.verdict !== "uncertain")) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {followupAlert && followupAlert.level !== "ok" && (
              <span
                className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  followupAlert.level === "stale"
                    ? "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]"
                    : "border-[#b45309]/25 bg-[#f59e0b]/10 text-[#b45309] dark:text-[#f59e0b]"
                }`}
              >
                <Clock className="h-3 w-3 stroke-[1.5]" />
                <span>
                  {t.applications.intel.followUp} · {followupAlert.daysElapsed}
                  {t.dashboard.intel.daysUnit}
                </span>
              </span>
            )}
            {repostAlert && (
              <span
                className="inline-flex items-center gap-1 rounded-[4px] border border-black/[0.08] bg-[#f4f4f5] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]"
                title={`${repostAlert.sourceHost} · ${repostAlert.spanDays}d span`}
              >
                <Repeat className="h-3 w-3 stroke-[1.5]" />
                <span>
                  {t.applications.intel.repost} ×{repostAlert.clusterSize}
                </span>
              </span>
            )}
            {liveness && liveness.verdict !== "uncertain" && (
              <span
                title={liveness.reason}
                className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[11px] ${
                  liveness.verdict === "active"
                    ? "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:text-[#4cc38a]"
                    : "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]"
                }`}
              >
                {liveness.verdict === "active"
                  ? t.applications.intel.linkActive
                  : t.applications.intel.linkExpired}
              </span>
            )}
          </div>
        )}

        {/* Bottom: Priority & dates */}
        <div className="mt-3 flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-2 text-[11px] text-[#737373] dark:text-[#85858b]">
          {/* Priority */}
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3 w-3 stroke-[1.5] ${
                    i < priorityValue
                      ? "fill-[#525252] text-[#525252] dark:fill-[#a1a1a6] dark:text-[#a1a1a6]"
                      : "text-black/[0.14] dark:text-white/[0.14]"
                  }`}
                />
              ))}
            </div>
            <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
              {priorityValue}/5
            </span>
          </div>

          {/* Date info */}
          {application.next_interview_at ? (
            <span className="font-medium text-[#0f766e] dark:text-[#2dd4bf] flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.applications.stages.interview}</span>
            </span>
          ) : application.applied_at ? (
            <span className="tabular-nums">
              {t.applications.stages.applied}{" "}
              <span className="font-mono tabular-nums">
                {fmt.formatRelativeTime(application.applied_at)}
              </span>
            </span>
          ) : (
            <span className="text-[#737373] dark:text-[#85858b]">
              {t.applications.stages.wishlist}
            </span>
          )}
        </div>
      </Card>
    </div>
  );
});
