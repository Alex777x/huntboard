"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove } from "@dnd-kit/sortable";
import {
  Kanban,
  Table as TableIcon,
  Plus,
  Search,
  Link as LinkIcon,
  AlertCircle,
  Loader2,
  X,
  Clock,
  Repeat,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { KanbanColumn } from "@/components/applications/KanbanColumn";
import { KanbanCard } from "@/components/applications/KanbanCard";
import { ApplicationDialog } from "@/components/applications/ApplicationDialog";
import { JobUrlImportDialog } from "@/components/applications/JobUrlImportDialog";
import { Application, ApplicationStatus } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { detectApplicationReposts } from "@/lib/career-intel/repost-detector";
import {
  computeFollowupCadence,
  type StageTransitionRecord,
} from "@/lib/career-intel/pipeline-analytics";
import type { LivenessCheckResult } from "@/lib/career-intel/link-liveness";

const LIVENESS_STORAGE_KEY = "huntboard_link_liveness";
const TRANSITIONS_STORAGE_KEY = "huntboard_stage_transitions";
const LIVENESS_TTL_MS = 24 * 60 * 60 * 1000;

const columnIds: ApplicationStatus[] = [
  "wishlist",
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
];

export function ApplicationBoard() {
  const { t, locale, fmt } = useI18n();
  const [applications, setApplications] = React.useState<Application[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isCheckingLinks, setIsCheckingLinks] = React.useState(false);
  const [livenessByUrl, setLivenessByUrl] = React.useState<Record<string, LivenessCheckResult>>({});
  const supabase = React.useMemo(() => createClient(), []);

  // Hydrate cached link-liveness verdicts (24h TTL)
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(LIVENESS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, LivenessCheckResult>;
      const cutoff = Date.now() - LIVENESS_TTL_MS;
      const fresh: Record<string, LivenessCheckResult> = {};
      for (const [url, res] of Object.entries(parsed)) {
        if (res && new Date(res.checkedAt).getTime() >= cutoff) {
          fresh[url] = res;
        }
      }
      setLivenessByUrl(fresh);
    } catch {
      // Ignore malformed cache
    }
  }, []);

  const recordStageTransition = React.useCallback(
    async (applicationId: string, fromStatus: string | null, toStatus: string) => {
      if (fromStatus === toStatus) return;
      const timestamp = new Date().toISOString();
      const entry: StageTransitionRecord = {
        applicationId,
        from: fromStatus,
        to: toStatus,
        timestamp,
      };

      // Mirror locally for offline/local-first dashboard velocity
      try {
        const raw = localStorage.getItem(TRANSITIONS_STORAGE_KEY);
        const list = raw ? (JSON.parse(raw) as StageTransitionRecord[]) : [];
        const next = [...list, entry].slice(-500);
        localStorage.setItem(TRANSITIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage limits
      }

      // Persist to application_timeline when authenticated
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("application_timeline").insert({
            application_id: applicationId,
            event_type: "status_change",
            description: fromStatus
              ? `Status changed from ${fromStatus} to ${toStatus}`
              : `Application created in ${toStatus}`,
            metadata: { from: fromStatus, to: toStatus },
          });
        }
      } catch {
        // Do not block UI interaction if timeline logging fails
      }
    },
    [supabase]
  );

  const handleCheckActiveLinks = React.useCallback(async () => {
    const urls = [
      ...new Set(
        applications
          .filter(
            (a) =>
              a.job_url &&
              ["wishlist", "applied", "phone_screen", "interview"].includes(a.status)
          )
          .map((a) => a.job_url!.trim())
          .filter(Boolean)
      ),
    ].slice(0, 15);

    if (urls.length === 0) return;
    setIsCheckingLinks(true);
    try {
      const res = await fetch("/api/jobs/check-liveness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.results) {
        throw new Error(data.error || "Link check failed");
      }
      setLivenessByUrl((prev) => {
        const next = { ...prev, ...data.results };
        try {
          localStorage.setItem(LIVENESS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to check links");
    } finally {
      setIsCheckingLinks(false);
    }
  }, [applications]);

  React.useEffect(() => {
    const fetchApps = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("applications")
          .select("*")
          .eq("profile_id", user.id)
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) throw error;
        if (data) setApplications(data as Application[]);
      } catch (err: unknown) {
        console.error("Failed to fetch applications:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchApps();
  }, [supabase]);

  const [viewMode, setViewMode] = React.useState<"kanban" | "table">("kanban");
  const [search, setSearch] = React.useState("");
  const [activeDragApp, setActiveDragApp] = React.useState<Application | null>(null);

  const columns = React.useMemo(() => {
    return columnIds.map((id) => ({
      id,
      title: (t.applications.stages as Record<string, string>)[id] || id,
    }));
  }, [t]);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = React.useState(false);
  const [editingApp, setEditingApp] = React.useState<Application | null>(null);
  const [targetColumnStatus, setTargetColumnStatus] = React.useState<ApplicationStatus>("wishlist");

  // Sensors for DND
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const filteredApplications = React.useMemo(() => {
    if (!search.trim()) return applications;
    return applications.filter(
      (a) =>
        localeIncludes(a.job_title, search, locale) ||
        (a.company_name && localeIncludes(a.company_name, search, locale)) ||
        (a.company_id && localeIncludes(a.company_id, search, locale)) ||
        (a.notes && localeIncludes(a.notes, search, locale))
    );
  }, [applications, search, locale]);

  const repostAlerts = React.useMemo(
    () => detectApplicationReposts(applications),
    [applications]
  );

  const followupSummary = React.useMemo(
    () => computeFollowupCadence(applications),
    [applications]
  );

  const groupedApplications = React.useMemo(() => {
    const groups = {} as Record<string, Application[]>;
    columnIds.forEach((id) => {
      groups[id] = [];
    });
    filteredApplications.forEach((app) => {
      if (groups[app.status]) {
        groups[app.status].push(app);
      }
    });
    return groups;
  }, [filteredApplications]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const found = applications.find((a) => a.id === active.id);
    if (found) setActiveDragApp(found);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragApp(null);

    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeApp = applications.find((a) => a.id === activeId);
    if (!activeApp) return;

    // Check if dropped directly on a column droppable
    const isColumn = columnIds.includes(overId as ApplicationStatus);

    if (isColumn) {
      const newStatus = overId as ApplicationStatus;
      if (activeApp.status !== newStatus) {
        const previousApps = applications;
        setApplications((prev) =>
          prev.map((app) =>
            app.id === activeId
              ? { ...app, status: newStatus, updated_at: new Date().toISOString() }
              : app
          )
        );
        supabase
          .from("applications")
          .update({ status: newStatus, updated_at: new Date().toISOString() })
          .eq("id", activeId)
          .then(({ error }) => {
            if (error) {
              console.error("Failed to update status in database:", error);
              setApplications(previousApps);
              setErrorMessage(error.message);
            } else {
              void recordStageTransition(activeId, activeApp.status, newStatus);
            }
          });
      }
      return;
    }

    // Dropped on another card
    const overApp = applications.find((a) => a.id === overId);
    if (overApp) {
      if (activeApp.status !== overApp.status) {
        // Move to new column
        const previousApps = applications;
        setApplications((prev) =>
          prev.map((app) =>
            app.id === activeId
              ? { ...app, status: overApp.status, updated_at: new Date().toISOString() }
              : app
          )
        );
        supabase
          .from("applications")
          .update({ status: overApp.status, updated_at: new Date().toISOString() })
          .eq("id", activeId)
          .then(({ error }) => {
            if (error) {
              console.error("Failed to update status in database:", error);
              setApplications(previousApps);
              setErrorMessage(error.message);
            } else {
              void recordStageTransition(activeId, activeApp.status, overApp.status);
            }
          });
      } else {
        // Reorder within the same column
        setApplications((prev) => {
          const oldIndex = prev.findIndex((a) => a.id === activeId);
          const newIndex = prev.findIndex((a) => a.id === overId);
          return arrayMove(prev, oldIndex, newIndex);
        });
      }
    }
  };

  const createApplication = React.useCallback(async (data: Partial<Application>) => {
    const { data: { user } } = await supabase.auth.getUser();
    const profileId = user?.id || "00000000-0000-0000-0000-000000000001";
    const companyName = data.company_name || data.company_id || "Company";

    const newAppPayload = {
      profile_id: profileId,
      company_name: companyName,
      company_id: null,
      cv_id: data.cv_id || null,
      recruiter_job_id: data.recruiter_job_id || null,
      job_title: data.job_title || "Software Engineer",
      job_url: data.job_url || null,
      job_description: data.job_description || null,
      status: data.status || targetColumnStatus,
      custom_status_id: null,
      source: data.source || "linkedin",
      work_format: data.work_format || "remote",
      job_location: data.job_location || "Remote",
      salary_min: data.salary_min || null,
      salary_max: data.salary_max || null,
      salary_currency: data.salary_currency || "USD",
      priority: data.priority || 3,
      notes: data.notes || null,
      cover_letter: data.cover_letter || null,
      applied_at: data.applied_at || new Date().toISOString().split("T")[0],
      next_interview_at: data.next_interview_at || null,
      deadline_at: null,
      ats_score: null,
    };

    if (user) {
      const { data: inserted, error } = await supabase
        .from("applications")
        .insert(newAppPayload)
        .select()
        .single();

      if (error) {
        console.error("Error inserting application into DB:", error);
        setErrorMessage(error.message);
        return;
      }
      if (inserted) {
        setApplications((prev) => [inserted as Application, ...prev]);
        void recordStageTransition(inserted.id, null, inserted.status);
        return;
      }
    }

    // Fallback optimistic local item if offline or unauthenticated preview
    const fallbackApp: Application = {
      ...newAppPayload,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setApplications((prev) => [fallbackApp, ...prev]);
    void recordStageTransition(fallbackApp.id, null, fallbackApp.status);
  }, [supabase, targetColumnStatus, recordStageTransition]);

  const updateApplication = React.useCallback(async (id: string, data: Partial<Application>) => {
    const previousApps = applications;
    const prevStatus = previousApps.find((a) => a.id === id)?.status ?? null;
    const companyName = data.company_name || data.company_id;

    setApplications((prev) =>
      prev.map((a) =>
        a.id === id
          ? ({ ...a, ...data, company_name: companyName || a.company_name, updated_at: new Date().toISOString() } as Application)
          : a
      )
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const updatePayload: Record<string, unknown> = {
        ...data,
        company_name: companyName,
        company_id: null,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("applications")
        .update(updatePayload)
        .eq("id", id);

      if (error) {
        console.error("Error updating application in DB:", error);
        setApplications(previousApps);
        setErrorMessage(error.message);
        return;
      }
    }

    if (data.status && prevStatus && data.status !== prevStatus) {
      void recordStageTransition(id, prevStatus, data.status);
    }
  }, [applications, supabase, recordStageTransition]);

  const handleDelete = React.useCallback(async (id: string) => {
    const previousApps = applications;
    setApplications((prev) => prev.filter((a) => a.id !== id));
    setIsDialogOpen(false);
    setEditingApp(null);
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) {
      console.error("Error deleting application from DB:", error);
      setApplications(previousApps);
      setErrorMessage(error.message);
    }
  }, [applications, supabase]);

  const openAddModal = React.useCallback((status: ApplicationStatus = "wishlist") => {
    setEditingApp(null);
    setTargetColumnStatus(status);
    setIsDialogOpen(true);
  }, []);

  const openEditModal = React.useCallback((app: Application) => {
    setEditingApp(app);
    setIsDialogOpen(true);
  }, []);

  const closeDialog = React.useCallback(() => {
    setIsDialogOpen(false);
    setEditingApp(null);
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
              {t.applications.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              {applications.length} tracked
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.applications.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Switcher */}
          <div className="flex h-9 items-center rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-1 gap-1">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
                viewMode === "kanban"
                  ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                  : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.applications.kanbanView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
                viewMode === "table"
                  ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                  : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
              }`}
            >
              <TableIcon className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.applications.tableView}</span>
            </button>
          </div>

          <Button
            variant="outline"
            disabled={isCheckingLinks}
            onClick={handleCheckActiveLinks}
            className="h-9 text-xs"
          >
            {isCheckingLinks ? (
              <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin text-[#737373] dark:text-[#85858b]" />
            ) : (
              <Activity className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            )}
            <span>
              {isCheckingLinks
                ? t.applications.intel.checkingLinks
                : t.applications.intel.checkLinksBtn}
            </span>
          </Button>

          <Button
            variant="outline"
            onClick={() => setIsImportDialogOpen(true)}
            className="h-9 text-xs"
          >
            <LinkIcon className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            <span>{t.integrations.importJobUrl}</span>
          </Button>

          <Button
            variant="default"
            onClick={() => openAddModal("wishlist")}
            className="h-9 text-xs"
          >
            <Plus className="h-4 w-4 stroke-[1.5]" />
            <span>{t.applications.addCard}</span>
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="rounded-[12px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-4 text-xs font-medium text-[#dc2626] dark:text-[#e5484d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 stroke-[1.5] shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="pl-9 text-xs"
          />
        </div>
        {loading && (
          <span className="inline-flex items-center gap-2 text-xs text-[#737373] dark:text-[#85858b]">
            <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
            <span>{t.common.loading}</span>
          </span>
        )}
      </div>

      {/* DND Kanban View */}
      {viewMode === "kanban" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 items-start min-h-[calc(100vh-220px)]">
            {columns.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                applications={groupedApplications[col.id] || []}
                repostAlerts={repostAlerts}
                followupById={followupSummary.byApplicationId}
                livenessByUrl={livenessByUrl}
                onAddCard={openAddModal}
                onEditCard={openEditModal}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDragApp ? (
              <div className="opacity-95">
                <KanbanCard application={activeDragApp} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        /* Table View */
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  <th className="py-3 px-4 pl-5 font-medium">Job title & company</th>
                  <th className="py-3 px-4 font-medium">Stage</th>
                  <th className="py-3 px-4 font-medium">Target salary</th>
                  <th className="py-3 px-4 font-medium">Format</th>
                  <th className="py-3 px-4 font-medium">ATS match</th>
                  <th className="py-3 px-4 font-medium">Applied date</th>
                  <th className="py-3 px-4 pr-5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {filteredApplications.map((app) => {
                  const formatLabels: Record<string, string> = {
                    remote: t.common.remote,
                    hybrid: t.common.hybrid,
                    onsite: t.common.onsite,
                  };
                  const workFormatLabel = formatLabels[app.work_format || ""] || app.work_format || t.common.remote;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => openEditModal(app)}
                      className="hover:bg-[#f4f4f5] dark:hover:bg-[#232325] cursor-pointer transition-colors duration-150"
                    >
                      <td className="py-3 px-4 pl-5">
                        <div className="font-medium text-[#171717] dark:text-[#ededed]">
                          {app.job_title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                            {app.company_name || app.company_id || "—"}
                          </span>
                          {followupSummary.byApplicationId[app.id] &&
                            followupSummary.byApplicationId[app.id].level !== "ok" && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                                  followupSummary.byApplicationId[app.id].level === "stale"
                                    ? "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]"
                                    : "border-[#b45309]/25 bg-[#f59e0b]/10 text-[#b45309] dark:text-[#f59e0b]"
                                }`}
                              >
                                <Clock className="h-2.5 w-2.5 stroke-[1.5]" />
                                <span>
                                  {t.applications.intel.followUp} ·{" "}
                                  {followupSummary.byApplicationId[app.id].daysElapsed}
                                  {t.dashboard.intel.daysUnit}
                                </span>
                              </span>
                            )}
                          {repostAlerts[app.id] && (
                            <span className="inline-flex items-center gap-1 rounded-[4px] border border-black/[0.08] bg-[#f4f4f5] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]">
                              <Repeat className="h-2.5 w-2.5 stroke-[1.5]" />
                              <span>
                                {t.applications.intel.repost} ×{repostAlerts[app.id].clusterSize}
                              </span>
                            </span>
                          )}
                          {app.job_url &&
                            livenessByUrl[app.job_url] &&
                            livenessByUrl[app.job_url].verdict !== "uncertain" && (
                              <span
                                title={livenessByUrl[app.job_url].reason}
                                className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] ${
                                  livenessByUrl[app.job_url].verdict === "active"
                                    ? "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:text-[#4cc38a]"
                                    : "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]"
                                }`}
                              >
                                {livenessByUrl[app.job_url].verdict === "active"
                                  ? t.applications.intel.linkActive
                                  : t.applications.intel.linkExpired}
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="secondary" className="capitalize">
                          {(t.applications.stages as Record<string, string>)[app.status] || app.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                        {app.salary_min
                          ? fmt.formatSalaryCompact(app.salary_min, app.salary_max, app.salary_currency || "USD")
                          : <span className="font-sans text-[#737373] dark:text-[#85858b]">{t.applications.salaryUnlisted}</span>}
                      </td>
                      <td className="py-3 px-4 text-[#525252] dark:text-[#a1a1a6] capitalize">
                        {workFormatLabel}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {app.ats_score ? (
                          <span className="font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                            {fmt.formatPercent(app.ats_score.score, 0)}
                          </span>
                        ) : (
                          <span className="text-[#737373] dark:text-[#85858b]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        {app.applied_at ? fmt.formatDate(app.applied_at) : "—"}
                      </td>
                      <td className="py-3 px-4 pr-5 text-right">
                        <Button variant="ghost" size="sm">
                          {t.common.edit}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Slide-over / Modal Dialog */}
      <ApplicationDialog
        isOpen={isDialogOpen}
        onClose={closeDialog}
        application={editingApp}
        initialStatus={targetColumnStatus}
        onSave={(data) => {
          if (editingApp) {
            updateApplication(editingApp.id, data);
          } else {
            createApplication(data);
          }
        }}
        onDelete={handleDelete}
      />

      {/* In-App Job URL Importer Modal */}
      <JobUrlImportDialog
        isOpen={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
        onJobImported={(newJob) => {
          setEditingApp(null);
          createApplication(newJob);
        }}
      />
    </div>
  );
}
