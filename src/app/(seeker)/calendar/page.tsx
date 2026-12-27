"use client";

import * as React from "react";
import {
  Calendar as CalendarIcon,
  Plus,
  Clock,
  Video,
  X,
  Save,
  Trash2,
  Download,
  CalendarPlus,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/providers/I18nProvider";
import { safeHref } from "@/lib/utils";
import {
  CalendarEventItem,
  generateGoogleCalendarUrl,
  generateIcsContent,
  downloadIcsFile,
} from "@/lib/calendar/ical";
import { createClient } from "@/lib/supabase/client";
import { Event as DbEvent } from "@/types/database";

export default function CalendarPage() {
  const { t, fmt } = useI18n();
  const [events, setEvents] = React.useState<CalendarEventItem[]>([]);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<CalendarEventItem | null>(null);

  React.useEffect(() => {
    const fetchEvents = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          return;
        }

        const { data, error } = await supabase
          .from("events")
          .select("*").limit(100)
          .eq("profile_id", user.id)
          .order("event_date", { ascending: true });

        if (error) throw error;
        if (data) {
          const mapped: CalendarEventItem[] = (data as DbEvent[]).map((ev) => ({
            id: ev.id,
            title: ev.title,
            companyName: ev.company_name || "",
            type: ev.event_type || "",
            date: ev.event_date,
            time: ev.time_range || "",
            meetUrl: ev.video_link || undefined,
            interviewers: ev.interviewers || undefined,
            notes: ev.notes || undefined,
          }));
          setEvents(mapped);
        }
      } catch (err) {
        console.error("Failed to fetch events:", err);
      }
    };
    fetchEvents();
  }, []);

  // Form State
  const [title, setTitle] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [type, setType] = React.useState<string>("Technical Interview");
  const [date, setDate] = React.useState("2026-08-30");
  const [time, setTime] = React.useState("15:00 (CET)");
  const [meetUrl, setMeetUrl] = React.useState("");
  const [interviewers, setInterviewers] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setTitle("");
    setCompanyName("");
    setType("Technical Interview");
    setDate(new Date().toISOString().split("T")[0]);
    setTime("15:00 (CET)");
    setMeetUrl("");
    setInterviewers("");
    setNotes("");
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (ev: CalendarEventItem) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setCompanyName(ev.companyName);
    setType(ev.type);
    setDate(ev.date);
    setTime(ev.time);
    setMeetUrl(ev.meetUrl || "");
    setInterviewers(ev.interviewers || "");
    setNotes(ev.notes || "");
    setIsDialogOpen(true);
  };

  const handleSave = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title || !companyName) return;

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const previousEvents = events;

    if (editingEvent) {
      const updated = events.map((ev) =>
        ev.id === editingEvent.id
          ? { ...ev, title, companyName, type, date, time, meetUrl, interviewers, notes }
          : ev
      );
      setEvents(updated);
      setIsDialogOpen(false);
      if (user) {
        const { error } = await supabase
          .from("events")
          .update({
            title,
            company_name: companyName,
            event_type: type,
            event_date: date,
            time_range: time,
            video_link: meetUrl || null,
            interviewers: interviewers || null,
            notes: notes || null,
          })
          .eq("id", editingEvent.id);
        if (error) {
          console.error("Error updating event:", error);
          setEvents(previousEvents);
          setErrorMessage(error.message);
        }
      }
    } else {
      const profileId = user?.id || "00000000-0000-0000-0000-000000000001";
      const payload = {
        profile_id: profileId,
        title,
        company_name: companyName,
        event_type: type,
        event_date: date,
        time_range: time,
        video_link: meetUrl || null,
        interviewers: interviewers || "Hiring Team",
        notes: notes || null,
        status: "pending",
      };

      if (user) {
        const { data: inserted, error } = await supabase
          .from("events")
          .insert(payload)
          .select()
          .single();

        if (error) {
          console.error("Error inserting event:", error);
          setErrorMessage(error.message);
          return;
        }

        if (inserted) {
          const newEv: CalendarEventItem = {
            id: inserted.id,
            title: inserted.title,
            companyName: inserted.company_name || "",
            type: (inserted.event_type as any) || "Technical Interview",
            date: inserted.event_date,
            time: inserted.time_range || "",
            meetUrl: inserted.video_link || undefined,
            interviewers: inserted.interviewers || undefined,
            notes: inserted.notes || undefined,
          };
          setEvents([newEv, ...events]);
          setIsDialogOpen(false);
          return;
        }
      }

      const fallbackEv: CalendarEventItem = {
        id: crypto.randomUUID(),
        title,
        companyName,
        type: type as any,
        date,
        time,
        meetUrl: meetUrl || undefined,
        interviewers: interviewers || "Hiring Team",
        notes,
      };
      setEvents([fallbackEv, ...events]);
      setIsDialogOpen(false);
    }
  };

  const handleDelete = async (id: string) => {
    const previousEvents = events;
    setEvents(events.filter((ev) => ev.id !== id));
    setIsDialogOpen(false);
    const supabase = createClient();
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) {
      console.error("Error deleting event:", error);
      setEvents(previousEvents);
      setErrorMessage(error.message);
    }
  };

  const handleExportAllIcs = () => {
    const icsContent = generateIcsContent(events);
    downloadIcsFile("huntboard_interviews.ics", icsContent);
  };

  return (
    <div className="w-full space-y-6">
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
            className="text-[#dc2626] dark:text-[#e5484d] hover:opacity-80 transition-opacity duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              {t.calendar.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {events.length} {t.common.active}
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.calendar.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleExportAllIcs}
            size="sm"
            variant="outline"
          >
            <Download className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.calendar.exportIcs}</span>
          </Button>

          <Button
            onClick={handleOpenAdd}
            size="sm"
          >
            <Plus className="h-4 w-4 stroke-[1.5]" />
            <span>{t.calendar.addEvent}</span>
          </Button>
        </div>
      </div>

      {/* Events Timeline */}
      <div className="space-y-4">
        {events.map((ev) => {
          const gCalUrl = generateGoogleCalendarUrl(ev);

          return (
            <Card
              key={ev.id}
              onClick={() => handleOpenEdit(ev)}
              className="cursor-pointer p-5 space-y-4 hover:border-[#0f766e]/40 dark:hover:border-[#2dd4bf]/35 transition-colors duration-150"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                      {ev.companyName}
                    </span>
                    <Badge
                      variant={
                        ev.type === "Offer Deadline"
                          ? "success"
                          : ev.type === "Follow-up Reminder"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {ev.type}
                    </Badge>
                  </div>
                  <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                    {ev.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525252] dark:text-[#a1a1a6] pt-1">
                    <span className="flex items-center gap-1.5 font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                      <CalendarIcon className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                      {fmt.formatDate(ev.date)}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono tabular-nums">
                      <Clock className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                      {ev.time}
                    </span>
                    {ev.interviewers && (
                      <>
                        <span className="text-[#737373] dark:text-[#85858b]">·</span>
                        <span>
                          {t.calendar.interviewers} {ev.interviewers}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Google Calendar 1-Click Link */}
                  <a
                    href={gCalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t.calendar.addToGoogleCalendar}
                  >
                    <Button
                      size="sm"
                      variant="outline"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{t.calendar.addToGoogleCalendar}</span>
                    </Button>
                  </a>

                  {ev.meetUrl && (
                    <a
                      href={safeHref(ev.meetUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        size="sm"
                        variant="accent"
                      >
                        <Video className="h-3.5 w-3.5 stroke-[1.5]" />
                        <span>{t.calendar.joinMeeting}</span>
                      </Button>
                    </a>
                  )}
                </div>
              </div>

              {ev.notes && (
                <div className="text-xs text-[#525252] dark:text-[#a1a1a6] bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] leading-relaxed">
                  <span className="font-medium text-[#171717] dark:text-[#ededed] block mb-1">
                    {t.calendar.notes}
                  </span>
                  {ev.notes}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="relative w-full max-w-lg rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-[0_16px_48px_rgba(0,0,0,0.14)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{editingEvent ? "Edit interview event" : "Schedule interview event"}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Company name *
                  </label>
                  <Input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Event title *
                  </label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. System Design Panel"
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Stage type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                  >
                    <option value="HR Screen">HR Screen</option>
                    <option value="Technical Interview">Technical Interview</option>
                    <option value="System Design">System Design</option>
                    <option value="Follow-up Reminder">Follow-up Reminder</option>
                    <option value="Offer Deadline">Offer Deadline</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Date (YYYY-MM-DD)
                  </label>
                  <Input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="text-xs font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Time / timezone
                  </label>
                  <Input
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="16:00 (CET)"
                    className="text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Video call URL
                  </label>
                  <Input
                    type="url"
                    value={meetUrl}
                    onChange={(e) => setMeetUrl(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Interviewers / contacts
                  </label>
                  <Input
                    value={interviewers}
                    onChange={(e) => setInterviewers(e.target.value)}
                    placeholder="Marek Kowalski, Anna Nowak"
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Preparation notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Questions to ask, architecture topics to review..."
                  className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
                {editingEvent ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(editingEvent.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t.common.delete}</span>
                  </Button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    {t.common.cancel}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                  >
                    <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{editingEvent ? t.common.saveChanges : "Save event"}</span>
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
