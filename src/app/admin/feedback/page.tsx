"use client";

import * as React from "react";
import {
  Bug,
  Lightbulb,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackTicket } from "@/types/feedback";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export default function AdminFeedbackPage() {
  const { t, locale } = useI18n();
  const [tickets, setTickets] = React.useState<FeedbackTicket[]>([]);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<"all" | "feature" | "bug" | "general">("all");
  const [loading, setLoading] = React.useState(true);
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchTickets() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("feedback_tickets")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (data) {
        setTickets(
          data.map((tk: any) => ({
            id: tk.id,
            type: tk.ticket_type || tk.type || "general",
            title: tk.title,
            description: tk.description || "",
            severity: tk.priority || tk.severity || "medium",
            status: tk.status === "open" ? "pending" : tk.status,
            userEmail: tk.user_email || "",
            userName: tk.user_name || "User",
            createdAt: tk.created_at,
            adminNotes: tk.admin_notes || "",
          }))
        );
      }
      setLoading(false);
    }
    fetchTickets();
  }, [supabase]);

  const updateStatus = async (id: string, newStatus: FeedbackTicket["status"]) => {
    const prevTickets = tickets;
    setTickets(
      tickets.map((tk) => (tk.id === id ? { ...tk, status: newStatus } : tk))
    );
    const dbStatus = newStatus === "pending" ? "open" : newStatus;
    const { error } = await supabase.from("feedback_tickets").update({ status: dbStatus }).eq("id", id);
    if (error) {
      console.error("Failed to update status:", error);
      setTickets(prevTickets);
    }
  };

  const handleNoteChange = (id: string, notes: string) => {
    setTickets((prev) =>
      prev.map((tk) => (tk.id === id ? { ...tk, adminNotes: notes } : tk))
    );
  };

  const persistNotes = async (id: string, notes: string) => {
    const { error } = await supabase
      .from("feedback_tickets")
      .update({ admin_notes: notes })
      .eq("id", id);
    if (error) {
      console.error("Failed to update notes:", error);
    }
  };

  const filtered = tickets.filter((tk) => {
    const matchesSearch =
      localeIncludes(tk.title, search, locale) ||
      localeIncludes(tk.description, search, locale) ||
      localeIncludes(tk.userEmail, search, locale) ||
      localeIncludes(tk.userName, search, locale);
    const matchesType = typeFilter === "all" ? true : tk.type === typeFilter;
    return matchesSearch && matchesType;
  });

  if (loading) {
    return (
      <div className="py-12 text-sm text-[#737373] dark:text-[#85858b]">
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            {t.admin.feedbackTitle}
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {tickets.length} {t.common.active.toLowerCase()}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.admin.feedbackSubtitle}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets by user, title, or keyword"
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] p-1">
          {(["all", "feature", "bug", "general"] as const).map((tp) => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`h-7 rounded-[6px] px-3 text-xs capitalize transition-colors duration-150 ${
                typeFilter === tp
                  ? "bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-[#232325] dark:text-[#ededed]"
                  : "font-normal text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
              }`}
            >
              {tp}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      <div className="space-y-4">
        {filtered.map((ticket) => (
          <Card
            key={ticket.id}
            className="p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {ticket.type === "feature" ? (
                    <Badge variant="accent" className="gap-1">
                      <Lightbulb className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{t.feedback.typeFeature}</span>
                    </Badge>
                  ) : ticket.type === "bug" ? (
                    <Badge variant="destructive" className="gap-1">
                      <Bug className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>
                        {t.feedback.typeBug} ({ticket.severity})
                      </span>
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      {t.feedback.typeGeneral}
                    </Badge>
                  )}

                  <span className="text-xs text-[#737373] dark:text-[#85858b]">
                    From{" "}
                    <span className="font-medium text-[#171717] dark:text-[#ededed]">
                      {ticket.userName}
                    </span>{" "}
                    ({ticket.userEmail}) ·{" "}
                    <span className="font-mono tabular-nums">
                      {ticket.createdAt}
                    </span>
                  </span>
                </div>

                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {ticket.title}
                </h3>
              </div>

              {/* Status Selector */}
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs text-[#737373] dark:text-[#85858b]">
                  Status
                </label>
                <select
                  value={ticket.status}
                  onChange={(e) => updateStatus(ticket.id, e.target.value as FeedbackTicket["status"])}
                  className="h-8 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                >
                  <option value="pending">{t.feedback.statusPending}</option>
                  <option value="in_review">In review</option>
                  <option value="planned">{t.feedback.statusPlanned}</option>
                  <option value="resolved">{t.feedback.statusResolved}</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
            </div>

            <p className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] leading-relaxed">
              {ticket.description}
            </p>

            {/* Team note editor */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Team response note
              </label>
              <Input
                value={ticket.adminNotes || ""}
                onChange={(e) => handleNoteChange(ticket.id, e.target.value)}
                onBlur={(e) => persistNotes(ticket.id, e.target.value)}
                placeholder="Scheduled for next release or under active investigation"
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
