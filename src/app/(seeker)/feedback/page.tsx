"use client";

import * as React from "react";
import {
  MessageSquarePlus,
  Bug,
  Lightbulb,
  MessageCircle,
  CheckCircle2,
  Clock,
  Send,
  Layers,
  ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackTicket } from "@/types/feedback";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

const ROADMAP_PHASES = [
  {
    phase: "Phase 1",
    title: "Seeker Core MVP",
    desc: "Kanban pipeline, structured CV editor, PDF export & writing copilot",
    status: "Completed",
    badge: "success" as const,
  },
  {
    phase: "Phase 2",
    title: "Recruiter Portal & ATS-Lite",
    desc: "Job vacancies, talent discovery, stage pipeline & direct invites",
    status: "Completed",
    badge: "success" as const,
  },
  {
    phase: "Phase 3",
    title: "Community, Feedback & i18n",
    desc: "Community job board, upvotes, EN/RU/PL localization & dark/light themes",
    status: "Completed",
    badge: "success" as const,
  },
  {
    phase: "Phase 4",
    title: "Integrations & Automation",
    desc: "LinkedIn Chrome extension, Google Calendar & ICS sync, Telegram bot alerts",
    status: "Active",
    badge: "accent" as const,
  },
];

export default function FeedbackPage() {
  const { t } = useI18n();
  const [tickets, setTickets] = React.useState<FeedbackTicket[]>([]);
  const [activeTab, setActiveTab] = React.useState<"roadmap" | "form">("roadmap");
  const [feedbackType, setFeedbackType] = React.useState<"feature" | "bug" | "general">("feature");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [severity, setSeverity] = React.useState<"low" | "medium" | "high" | "critical">("medium");
  const [userEmail, setUserEmail] = React.useState("");
  const [isSuccess, setIsSuccess] = React.useState(false);
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      if (user.email) {
        setUserEmail(user.email);
      }

      const { data, error } = await supabase
        .from("feedback_tickets")
        .select("*").limit(50)
        .order("created_at", { ascending: false });

      if (data && !error) {
        setTickets(data.map((d: any) => ({
          id: d.id,
          type: d.ticket_type as any,
          title: d.title,
          description: d.description || "",
          severity: d.priority as any,
          status: d.status as any,
          userEmail: d.user_email || "",
          userName: d.user_name || "",
          createdAt: new Date(d.created_at).toLocaleDateString(),
          upvotes: d.upvotes || 0,
          adminNotes: d.admin_notes || "",
        })));
      }
    }
    fetchData();
  }, [supabase]);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title || !description) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const authorEmail = user.email || userEmail || "";
    const authorName = user.user_metadata?.full_name || "HuntBoard User";

    const { data: inserted, error } = await supabase.from("feedback_tickets").insert({
      profile_id: user.id,
      ticket_type: feedbackType,
      type: feedbackType,
      title,
      description,
      status: "open",
      priority: severity,
      severity,
      user_email: authorEmail,
      user_name: authorName,
    }).select().single();

    if (!error && inserted) {
      const newTicket: FeedbackTicket = {
        id: inserted.id,
        type: inserted.ticket_type as any,
        title: inserted.title,
        description: inserted.description || "",
        severity: inserted.priority as any,
        status: inserted.status as any,
        userEmail: authorEmail,
        userName: authorName,
        createdAt: t.common.justNow,
        upvotes: 1,
      };
      setTickets((prev) => [newTicket, ...prev]);
      setIsSuccess(true);
      setTitle("");
      setDescription("");
      setTimeout(() => setIsSuccess(false), 4000);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.feedback.title}
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.feedback.subtitle}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-1 self-start gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("roadmap")}
            className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
              activeTab === "roadmap"
                ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <Layers className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.feedback.tabRoadmap}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("form")}
            className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-3 text-xs font-medium transition-colors duration-150 ${
              activeTab === "form"
                ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#19191b] dark:text-[#ededed]"
                : "text-[#525252] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:text-[#ededed]"
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>{t.feedback.tabSubmit}</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Roadmap & Timeline */}
      {activeTab === "roadmap" && (
        <div className="space-y-8">
          {/* Official Roadmap Phases Grid */}
          <div className="space-y-4">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <Layers className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>Platform development phases</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ROADMAP_PHASES.map((p, idx) => (
                <Card
                  key={idx}
                  className={`p-5 space-y-2 transition-colors duration-150 ${
                    p.badge === "accent"
                      ? "border-[#0f766e]/40 dark:border-[#2dd4bf]/35"
                      : "border-black/[0.08] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                      {p.phase}
                    </span>
                    <Badge variant={p.badge} className="gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>{p.status}</span>
                    </Badge>
                  </div>
                  <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                    {p.title}
                  </h3>
                  <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
                    {p.desc}
                  </p>
                </Card>
              ))}
            </div>
          </div>

          {/* Community Feedback Tickets */}
          <div className="space-y-4">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <MessageCircle className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>Community feature requests & tickets</span>
            </h2>

            <div className="space-y-3">
              {tickets.map((ticket) => (
                <Card
                  key={ticket.id}
                  className="p-5 space-y-3 hover:border-[#0f766e]/40 dark:hover:border-[#2dd4bf]/35 transition-colors duration-150"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {ticket.type === "feature" ? (
                          <Badge variant="accent" className="gap-1">
                            <Lightbulb className="h-3.5 w-3.5 stroke-[1.5]" />
                            <span>Feature</span>
                          </Badge>
                        ) : ticket.type === "bug" ? (
                          <Badge variant="destructive" className="gap-1">
                            <Bug className="h-3.5 w-3.5 stroke-[1.5]" />
                            <span>Bug</span>
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            Feedback
                          </Badge>
                        )}

                        <span className="text-xs text-[#737373] dark:text-[#85858b]">
                          <span className="font-mono tabular-nums">{ticket.createdAt}</span>
                          {ticket.userName ? ` · ${ticket.userName}` : ""}
                        </span>
                      </div>

                      <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                        {ticket.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {typeof ticket.upvotes === "number" && (
                        <span className="inline-flex items-center gap-1 rounded-[6px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-2 py-0.5 text-xs font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                          <ThumbsUp className="h-3 w-3 stroke-[1.5]" />
                          <span>{ticket.upvotes}</span>
                        </span>
                      )}
                      {ticket.status === "planned" && (
                        <Badge variant="accent" className="gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>{t.feedback.statusPlanned}</span>
                        </Badge>
                      )}
                      {ticket.status === "in_review" && (
                        <Badge variant="secondary" className="gap-1">
                          <Clock className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>{t.feedback.statusPending}</span>
                        </Badge>
                      )}
                      {ticket.status === "resolved" && (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>{t.feedback.statusResolved}</span>
                        </Badge>
                      )}
                      {ticket.status === "pending" && (
                        <Badge variant="secondary">
                          New submission
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#525252] dark:text-[#a1a1a6] bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] leading-relaxed">
                    {ticket.description}
                  </p>

                  {ticket.adminNotes && (
                    <div className="text-xs text-[#0f766e] dark:text-[#2dd4bf] bg-[#0f766e]/[0.08] dark:bg-[#2dd4bf]/[0.08] border border-[#0f766e]/25 dark:border-[#2dd4bf]/25 p-3 rounded-[8px] flex items-start gap-2">
                      <MessageCircle className="h-4 w-4 stroke-[1.5] shrink-0 mt-0.5" />
                      <span>
                        <span className="font-medium">Team response:</span> {ticket.adminNotes}
                      </span>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Submit Form */}
      {activeTab === "form" && (
        <Card className="p-6">
          {isSuccess && (
            <div className="mb-5 rounded-[8px] border border-[#16a34a]/25 bg-[#16a34a]/10 p-4 text-xs text-[#15803d] dark:text-[#4cc38a] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>Feedback logged to the public roadmap</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Feedback Type Buttons */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Ticket category *
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "feature", label: t.feedback.typeFeature },
                  { id: "bug", label: t.feedback.typeBug },
                  { id: "general", label: t.feedback.typeGeneral },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFeedbackType(cat.id as any)}
                    className={`rounded-[8px] border p-3 text-xs font-medium text-center transition-colors duration-150 ${
                      feedbackType === cat.id
                        ? "border-[#0f766e] bg-[#0f766e]/[0.08] text-[#0f766e] dark:border-[#2dd4bf] dark:bg-[#2dd4bf]/[0.08] dark:text-[#2dd4bf]"
                        : "border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Title & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {feedbackType === "bug" ? "Issue summary / bug title *" : "Feature name / summary *"}
                </label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    feedbackType === "bug"
                      ? "e.g. Export PDF cuts off second page on Safari"
                      : "e.g. Add theme toggle in mobile header"
                  }
                  className="text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Email for status updates *
                </label>
                <Input
                  type="email"
                  required
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Severity (only for bugs) */}
            {feedbackType === "bug" && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Severity level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as typeof severity)}
                  className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                >
                  <option value="low">Low (minor visual issue)</option>
                  <option value="medium">Medium (workaround exists)</option>
                  <option value="high">High (feature broken)</option>
                  <option value="critical">Critical (blocks application flow)</option>
                </select>
              </div>
            )}

            {/* Detailed Description */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Detailed description & steps to reproduce *
              </label>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  feedbackType === "bug"
                    ? "1. Go to '/cv'\n2. Select 'Print / Save as PDF'\n3. Check the header margin...\n(Expected vs actual behavior)"
                    : "Describe what problem this solves and how the workflow should behave..."
                }
                className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] leading-relaxed"
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
              <Button type="submit" size="sm">
                <Send className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.feedback.submit}</span>
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
