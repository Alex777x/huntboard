"use client";

import * as React from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { KanbanCard } from "@/components/applications/KanbanCard";
import { Application, ApplicationStatus } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";
import type { RepostAlert } from "@/lib/career-intel/repost-detector";
import type { FollowupItem } from "@/lib/career-intel/pipeline-analytics";
import type { LivenessCheckResult } from "@/lib/career-intel/link-liveness";

interface KanbanColumnProps {
  id: ApplicationStatus;
  title: string;
  applications: Application[];
  repostAlerts?: Record<string, RepostAlert>;
  followupById?: Record<string, FollowupItem>;
  livenessByUrl?: Record<string, LivenessCheckResult>;
  onAddClick?: (status: ApplicationStatus) => void;
  onAddCard?: (status: ApplicationStatus) => void;
  onEditCard?: (app: Application) => void;
}

function getColumnDotClass(status: ApplicationStatus): string {
  if (status === "offer") {
    return "bg-[#15803d] dark:bg-[#4cc38a]";
  }
  if (status === "interview") {
    return "bg-[#0f766e] dark:bg-[#2dd4bf]";
  }
  return "bg-[#737373] dark:bg-[#85858b]";
}

export const KanbanColumn = React.memo(function KanbanColumn({
  id,
  title,
  applications,
  repostAlerts,
  followupById,
  livenessByUrl,
  onAddClick,
  onAddCard,
  onEditCard,
}: KanbanColumnProps) {
  const { t } = useI18n();
  const handleAdd = () => {
    if (onAddCard) onAddCard(id);
    else if (onAddClick) onAddClick(id);
  };
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-[14px] border p-3 min-w-[272px] max-w-[304px] flex-1 transition-colors duration-150",
        isOver
          ? "border-[#0f766e] bg-[#0f766e]/[0.06] ring-1 ring-[#0f766e]/30 dark:border-[#2dd4bf] dark:bg-[#2dd4bf]/[0.06] dark:ring-[#2dd4bf]/30"
          : "border-black/[0.08] bg-[#f4f4f5] dark:border-white/[0.08] dark:bg-[#0f0f10]"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn("h-2 w-2 shrink-0 rounded-full", getColumnDotClass(id))}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-medium text-[#171717] dark:text-[#ededed]">
            {title}
          </span>
          <span className="shrink-0 rounded-[4px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-1.5 py-0.5 font-mono text-[11px] font-normal tabular-nums text-[#737373] dark:text-[#85858b]">
            {applications.length}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleAdd}
          className="h-7 w-7 text-[#737373] hover:text-[#171717] dark:text-[#85858b] dark:hover:text-[#ededed]"
        >
          <Plus className="h-4 w-4 stroke-[1.5]" />
        </Button>
      </div>

      {/* Cards Container */}
      <div className="mt-3 flex-1 space-y-2 min-h-[160px]">
        <SortableContext
          items={applications.map((a) => a.id)}
          strategy={verticalListSortingStrategy}
        >
          {applications.map((app) => (
            <KanbanCard
              key={app.id}
              application={app}
              onEdit={onEditCard}
              repostAlert={repostAlerts?.[app.id]}
              followupAlert={followupById?.[app.id]}
              liveness={app.job_url ? livenessByUrl?.[app.job_url] : undefined}
            />
          ))}
        </SortableContext>

        {applications.length === 0 && (
          <div
            onClick={handleAdd}
            className="flex h-24 cursor-pointer items-center justify-center rounded-[8px] border border-dashed border-black/[0.10] dark:border-white/[0.10] text-xs text-[#737373] dark:text-[#85858b] hover:border-black/[0.20] dark:hover:border-white/[0.20] hover:bg-white/60 dark:hover:bg-[#19191b]/60 hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            {t.common.newApplication}
          </div>
        )}
      </div>
    </div>
  );
});
