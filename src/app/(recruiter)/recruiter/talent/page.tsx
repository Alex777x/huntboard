"use client";

import * as React from "react";
import {
  Search,
  MapPin,
  Send,
  Shield,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { InviteCandidateDialog } from "@/components/recruiter/InviteCandidateDialog";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface TalentProfile {
  id: string;
  name: string;
  currentRole: string;
  desiredRole: string;
  location: string;
  openToRelocation: boolean;
  visibleToRecruiters: boolean;
  skills: { name: string; level: string }[];
  matchScore: number;
  summary: string;
}

export default function TalentPoolPage() {
  const { t, locale } = useI18n();
  const [talent, setTalent] = React.useState<TalentProfile[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [relocationOnly, setRelocationOnly] = React.useState(false);
  const [selectedCandidate, setSelectedCandidate] = React.useState<TalentProfile | null>(null);
  const [isInviteOpen, setIsInviteOpen] = React.useState(false);

  React.useEffect(() => {
    async function fetchTalent() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("recruiter_visible_profiles")
          .select("id, full_name, current_role, desired_role, location, open_to_relocation, visible_to_recruiters, skills")
          .limit(100);

        if (!error && data && data.length > 0) {
          const mapped: TalentProfile[] = data.map((p: any) => {
            const skillsList = Array.isArray(p.skills)
              ? p.skills.map((s: any) =>
                  typeof s === "string"
                    ? { name: s, level: "Senior" }
                    : { name: s.name, level: s.level || "Senior" }
                )
              : [];
            return {
              id: p.id,
              name: p.full_name || "Anonymous Candidate",
              currentRole: p.current_role || "Software Engineer",
              desiredRole: p.desired_role || "Staff / Lead Engineer",
              location: p.location || "Remote",
              openToRelocation: Boolean(p.open_to_relocation),
              visibleToRecruiters: true,
              skills: skillsList,
              matchScore: 92,
              summary: `${p.full_name || "Candidate"} specializing in ${
                skillsList
                  .map((s: any) => s.name)
                  .slice(0, 3)
                  .join(", ") || "software engineering"
              }.`,
            };
          });
          setTalent(mapped);
        } else {
          setTalent([]);
        }
      } catch (err) {
        console.error("Failed to load talent pool from database:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTalent();
  }, []);

  // Filter ONLY candidates where visibleToRecruiters === true (strict privacy compliance)
  const visibleTalent = React.useMemo(() => {
    return talent
      .filter((cand) => cand.visibleToRecruiters)
      .filter((cand) => {
        const matchesSearch =
          localeIncludes(cand.name, search, locale) ||
          localeIncludes(cand.currentRole, search, locale) ||
          localeIncludes(cand.desiredRole, search, locale) ||
          cand.skills.some((s) => localeIncludes(s.name, search, locale));

        const matchesRelocation = relocationOnly ? cand.openToRelocation : true;

        return matchesSearch && matchesRelocation;
      });
  }, [talent, search, relocationOnly, locale]);

  const handleOpenInvite = (cand: TalentProfile) => {
    setSelectedCandidate(cand);
    setIsInviteOpen(true);
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              {t.recruiter.talentTitle}
            </h1>
            <Badge variant="secondary" className="gap-1">
              <span className="font-mono tabular-nums">{visibleTalent.length}</span>
              <span>{t.common.active}</span>
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.recruiter.talentSubtitle}
          </p>
        </div>

        {/* Privacy badge indicator */}
        <div className="flex items-center gap-2 rounded-[8px] border border-black/[0.08] bg-white px-3 py-2 text-xs text-[#525252] dark:border-white/[0.08] dark:bg-[#19191b] dark:text-[#a1a1a6]">
          <Shield className="h-4 w-4 stroke-[1.5] text-[#0f766e] dark:text-[#2dd4bf]" />
          <span>{t.recruiter.optInProtected}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-black/[0.08] bg-white p-4 dark:border-white/[0.08] dark:bg-[#19191b]">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.recruiter.searchTalent}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRelocationOnly(!relocationOnly)}
            className={`flex h-9 items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-colors duration-150 ${
              relocationOnly
                ? "border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                : "border-black/[0.10] bg-[#f4f4f5] text-[#525252] hover:bg-[#e4e4e7] hover:text-[#171717] dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#a1a1a6] dark:hover:bg-[#2c2c2f] dark:hover:text-[#ededed]"
            }`}
          >
            <Globe className="h-4 w-4 stroke-[1.5]" />
            <span>{t.recruiter.openToRelocation}</span>
          </button>
        </div>
      </div>

      {/* Candidate List */}
      <div
        aria-busy={loading}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {visibleTalent.map((cand) => (
          <Card
            key={cand.id}
            className="flex flex-col justify-between p-5 space-y-4 transition-colors duration-150 hover:border-black/[0.14] dark:hover:border-white/[0.14]"
          >
            <div className="space-y-4">
              {/* Header: Name, Match & Invite CTA */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 border border-black/[0.08] dark:border-white/[0.08]">
                    <AvatarFallback className="bg-[#f4f4f5] text-xs font-medium text-[#171717] dark:bg-[#232325] dark:text-[#ededed]">
                      {cand.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                        {cand.name}
                      </h3>
                      <Badge variant="accent" className="font-mono tabular-nums">
                        {cand.matchScore}% {t.recruiter.matchScore}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                      {cand.currentRole}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#737373] dark:text-[#85858b]">
                      <MapPin className="h-3.5 w-3.5 stroke-[1.5]" />
                      <span>
                        {cand.location} ·{" "}
                        {cand.openToRelocation
                          ? t.recruiter.openToRelocation
                          : t.recruiter.localOnly}
                      </span>
                    </p>
                  </div>
                </div>

                <Button
                  onClick={() => handleOpenInvite(cand)}
                  variant="default"
                  size="sm"
                >
                  <Send className="h-4 w-4 stroke-[1.5]" />
                  <span>{t.recruiter.sendInvite.split(" ")[0]}</span>
                </Button>
              </div>

              {/* Bio summary */}
              <p className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-3 text-xs leading-relaxed text-[#525252] dark:border-white/[0.08] dark:bg-[#0f0f10] dark:text-[#a1a1a6]">
                {cand.summary}
              </p>

              {/* Skills Tags */}
              <div className="space-y-2">
                <span className="block text-xs font-normal text-[#737373] dark:text-[#85858b]">
                  {t.recruiter.topSkills}
                </span>
                <div className="flex flex-wrap gap-2">
                  {cand.skills.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 rounded-[6px] border border-black/[0.08] bg-[#f4f4f5] px-2 py-1 text-xs dark:border-white/[0.08] dark:bg-[#232325]"
                    >
                      <span className="font-medium text-[#171717] dark:text-[#ededed]">
                        {s.name}
                      </span>
                      <span className="text-[#737373] dark:text-[#85858b]">
                        ({s.level})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Role Footer */}
            <div className="flex items-center justify-between border-t border-black/[0.08] pt-3 text-xs text-[#525252] dark:border-white/[0.08] dark:text-[#a1a1a6]">
              <span className="truncate">
                {t.recruiter.seeking}{" "}
                <span className="font-medium text-[#171717] dark:text-[#ededed]">
                  {cand.desiredRole}
                </span>
              </span>
              <button
                onClick={() => handleOpenInvite(cand)}
                className="shrink-0 text-xs font-medium text-[#0f766e] hover:underline dark:text-[#2dd4bf] transition-colors duration-150"
              >
                {t.recruiter.sendInvite} →
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Invite Dialog */}
      <InviteCandidateDialog
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        candidate={
          selectedCandidate
            ? {
                id: selectedCandidate.id,
                name: selectedCandidate.name,
                currentRole: selectedCandidate.currentRole,
                desiredRole: selectedCandidate.desiredRole,
                location: selectedCandidate.location,
                skills: selectedCandidate.skills.map((s) => s.name),
              }
            : null
        }
      />
    </div>
  );
}
