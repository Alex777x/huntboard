"use client";

import * as React from "react";
import {
  MapPin,
  Globe,
  Linkedin,
  Github,
  Shield,
  Eye,
  EyeOff,
  Save,
  Check,
  Plus,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

interface SkillItem {
  name: string;
  level: "Junior" | "Mid" | "Senior" | "Lead / Expert";
}

export default function ProfilePage() {
  const { t } = useI18n();
  const [fullName, setFullName] = React.useState("");
  const [currentRole, setCurrentRole] = React.useState("");
  const [desiredRole, setDesiredRole] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [openToRelocation, setOpenToRelocation] = React.useState(false);
  const [visibleToRecruiters, setVisibleToRecruiters] = React.useState(false);
  const [linkedinUrl, setLinkedinUrl] = React.useState("");
  const [githubUrl, setGithubUrl] = React.useState("");
  const [portfolioUrl, setPortfolioUrl] = React.useState("");
  const [skills, setSkills] = React.useState<SkillItem[]>([]);

  const [newSkillName, setNewSkillName] = React.useState("");
  const [newSkillLevel, setNewSkillLevel] = React.useState<SkillItem["level"]>("Senior");
  const [saved, setSaved] = React.useState(false);
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
        if (data && !error) {
          setFullName(data.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "");
          setCurrentRole(data.current_role || "");
          setDesiredRole(data.desired_role || "");
          setLocation(data.location || "");
          setOpenToRelocation(Boolean(data.open_to_relocation));
          setVisibleToRecruiters(Boolean(data.visible_to_recruiters));
          setLinkedinUrl(data.linkedin_url || "");
          setGithubUrl(data.github_url || "");
          setPortfolioUrl(data.portfolio_url || "");
          if (Array.isArray(data.skills) && data.skills.length > 0) {
            setSkills(data.skills as SkillItem[]);
          }
        }
      } catch (e) {
        console.error("Error loading profile from DB:", e);
      }
    };
    loadProfile();
  }, [supabase]);

  const handleAddSkill = () => {
    if (!newSkillName.trim()) return;
    setSkills([...skills, { name: newSkillName.trim(), level: newSkillLevel }]);
    setNewSkillName("");
  };

  const handleRemoveSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const [saveError, setSaveError] = React.useState(false);

  const handleSave = async () => {
    setSaveError(false);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase.from("profiles").upsert({
          id: user.id,
          full_name: fullName,
          current_role: currentRole,
          desired_role: desiredRole,
          location,
          open_to_relocation: openToRelocation,
          visible_to_recruiters: visibleToRecruiters,
          linkedin_url: linkedinUrl,
          github_url: githubUrl,
          portfolio_url: portfolioUrl,
          skills,
          updated_at: new Date().toISOString(),
        });
        if (error) {
          console.error("Error saving profile to DB:", error);
          setSaveError(true);
          setTimeout(() => setSaveError(false), 3000);
          return;
        }
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error("Error saving profile to DB:", e);
      setSaveError(true);
      setTimeout(() => setSaveError(false), 3000);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              {t.profile.title}
            </h1>
            <Badge variant="secondary">
              {t.common.active}
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.profile.subtitle}
          </p>
        </div>

        <Button
          onClick={handleSave}
          size="sm"
          variant={saveError ? "destructive" : "default"}
        >
          {saved ? (
            <Check className="h-4 w-4 stroke-[1.5]" />
          ) : saveError ? (
            <AlertCircle className="h-4 w-4 stroke-[1.5]" />
          ) : (
            <Save className="h-4 w-4 stroke-[1.5]" />
          )}
          <span>
            {saved
              ? t.common.saveChanges
              : saveError
              ? t.common.error || "Error"
              : t.profile.saveProfile}
          </span>
        </Button>
      </div>

      {/* Recruiter Visibility Card (Opt-in) */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.profile.recruiterVisibilityTitle}
              </h2>
              <Badge variant={visibleToRecruiters ? "success" : "secondary"}>
                {visibleToRecruiters ? t.profile.visibleBadge : t.profile.hiddenBadge}
              </Badge>
            </div>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
              {t.profile.recruiterVisibilityDesc}
            </p>
          </div>

          <Button
            size="sm"
            variant={visibleToRecruiters ? "accent" : "outline"}
            onClick={() => setVisibleToRecruiters(!visibleToRecruiters)}
            className="shrink-0"
          >
            {visibleToRecruiters ? (
              <Eye className="h-3.5 w-3.5 stroke-[1.5]" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 stroke-[1.5]" />
            )}
            <span>{visibleToRecruiters ? t.settings.visibleOn : t.settings.visibleOff}</span>
          </Button>
        </div>
      </Card>

      {/* Main Info Card */}
      <Card className="p-6 space-y-6">
        {/* Avatar & Roles */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-black/[0.08] dark:border-white/[0.08]">
          <Avatar className="h-14 w-14 border border-black/[0.08] dark:border-white/[0.08]">
            <AvatarFallback className="bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] font-mono text-sm font-medium">
              {fullName
                ? fullName
                    .trim()
                    .split(/\s+/)
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()
                : "U"}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1 flex-1">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
              {fullName || "Candidate dossier"}
            </h2>
            {currentRole && (
              <p className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                {currentRole}
              </p>
            )}
            <p className="text-xs text-[#737373] dark:text-[#85858b] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>
                {location || "Location unspecified"} ·{" "}
                {openToRelocation ? "Open to relocation" : "No relocation"}
              </span>
            </p>
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Full name *
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Marek Kowalski"
              className="text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Current role / title *
            </label>
            <Input
              value={currentRole}
              onChange={(e) => setCurrentRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              className="text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Desired role
            </label>
            <Input
              value={desiredRole}
              onChange={(e) => setDesiredRole(e.target.value)}
              placeholder="e.g. Staff Product Engineer"
              className="text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Location (city, country)
            </label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Warsaw, Poland"
              className="text-xs"
            />
          </div>
        </div>

        {/* Relocation Checkbox */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="relocation"
            checked={openToRelocation}
            onChange={(e) => setOpenToRelocation(e.target.checked)}
            className="h-4 w-4 rounded-[4px] border-black/[0.15] dark:border-white/[0.15] bg-white dark:bg-[#232325] accent-[#0f766e] dark:accent-[#2dd4bf]"
          />
          <label
            htmlFor="relocation"
            className="text-xs text-[#525252] dark:text-[#a1a1a6] cursor-pointer font-medium"
          >
            Open to international relocation / visa sponsorship
          </label>
        </div>

        {/* Social Accounts */}
        <div className="pt-6 border-t border-black/[0.08] dark:border-white/[0.08] space-y-4">
          <h3 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
            Public profiles & links
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                <Linkedin className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>LinkedIn</span>
              </label>
              <Input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                <Github className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>GitHub</span>
              </label>
              <Input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Portfolio</span>
              </label>
              <Input
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://..."
                className="text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Skills Matrix Card */}
      <Card className="p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
            Skills & expertise matrix
          </h2>
          <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
            Add core technologies with your proficiency level
          </p>
        </div>

        {/* Add Skill Row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            placeholder="e.g. TypeScript, PostgreSQL, Next.js"
            className="text-xs flex-1"
          />
          <select
            value={newSkillLevel}
            onChange={(e) => setNewSkillLevel(e.target.value as SkillItem["level"])}
            className="h-9 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
          >
            <option value="Lead / Expert">Lead / Expert</option>
            <option value="Senior">Senior</option>
            <option value="Mid">Mid</option>
            <option value="Junior">Junior</option>
          </select>
          <Button
            onClick={handleAddSkill}
            size="sm"
          >
            <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>Add</span>
          </Button>
        </div>

        {/* Skills Tag Cloud */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {skills.map((skill, idx) => (
              <div
                key={`${skill.name}-${idx}`}
                className="flex items-center gap-2 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-3 py-1.5 text-xs text-[#171717] dark:text-[#ededed]"
              >
                <span className="font-medium">{skill.name}</span>
                <span className="rounded-[4px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-1.5 py-0.5 text-[11px] text-[#525252] dark:text-[#a1a1a6]">
                  {skill.level}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(idx)}
                  className="text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] transition-colors duration-150"
                  aria-label={`Remove ${skill.name}`}
                >
                  <X className="h-3.5 w-3.5 stroke-[1.5]" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
