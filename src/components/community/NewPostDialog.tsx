"use client";

import * as React from "react";
import {
  X,
  Globe,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/providers/I18nProvider";

export interface CommunityJobPost {
  id: string;
  authorName: string;
  companyName: string;
  jobTitle: string;
  jobUrl: string;
  workFormat: "remote" | "hybrid" | "onsite";
  location: string;
  description: string;
  tags: string[];
  upvotes: number;
  downvotes: number;
  userVote?: "up" | "down" | null;
  isVerifiedRecruiter: boolean;
  postedDate: string;
}

interface NewPostDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated: (post: Omit<CommunityJobPost, "id" | "upvotes" | "downvotes" | "postedDate">) => void;
  authorName?: string;
}

export function NewPostDialog({ isOpen, onClose, onPostCreated, authorName = "Anonymous User" }: NewPostDialogProps) {
  const { t } = useI18n();
  const [companyName, setCompanyName] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [jobUrl, setJobUrl] = React.useState("");
  const [workFormat, setWorkFormat] = React.useState<"remote" | "hybrid" | "onsite">("remote");
  const [location, setLocation] = React.useState("Remote");
  const [description, setDescription] = React.useState("");
  const [tagInput, setTagInput] = React.useState("");
  const [tags, setTags] = React.useState<string[]>(["Next.js", "TypeScript"]);

  if (!isOpen) return null;

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    e.preventDefault();
    if (!tagInput.trim() || tags.some((t) => t.toLowerCase() === tagInput.trim().toLowerCase())) return;
    setTags([...tags, tagInput.trim()]);
    setTagInput("");
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!companyName || !jobTitle) return;

    onPostCreated({
      authorName,
      companyName,
      jobTitle,
      jobUrl,
      workFormat,
      location,
      description,
      tags,
      isVerifiedRecruiter: false,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <Globe className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <span>{t.community.postJob}</span>
            </h2>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.community.newPostSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.community.companyNameStar}
              </label>
              <Input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={t.community.companyPlaceholder}
                className="text-xs"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                {t.community.jobTitleStar}
              </label>
              <Input
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder={t.community.jobTitlePlaceholder}
                className="text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              {t.community.jobUrlStar}
            </label>
            <Input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder={t.community.jobUrlPlaceholder}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Format
              </label>
              <select
                value={workFormat}
                onChange={(e) => setWorkFormat(e.target.value as typeof workFormat)}
                className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Location
              </label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Warsaw / EU / Remote"
                className="text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Role summary & context
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlights on salary range, tech stack, team setup..."
              className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Tech tags
            </label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder="e.g. Next.js, Postgres (Enter)"
                className="text-xs flex-1"
              />
              <Button type="button" variant="secondary" onClick={handleAddTag}>
                {t.common.add}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags(tags.filter((x) => x !== tag))}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] px-2 py-1 text-xs text-[#525252] dark:text-[#a1a1a6] hover:text-[#dc2626] dark:hover:text-[#e5484d] transition-colors duration-150"
                >
                  <span>{tag}</span>
                  <span>×</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm">
              <Save className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.community.publishPost}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
