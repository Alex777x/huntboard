"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowBigUp,
  ArrowBigDown,
  ExternalLink,
  Plus,
  Search,
  ShieldCheck,
  Bookmark,
  Check,
  Flag,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { NewPostDialog, CommunityJobPost } from "@/components/community/NewPostDialog";
import { ReportDialog } from "@/components/community/ReportDialog";
import { useI18n } from "@/components/providers/I18nProvider";
import { safeHref, localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface CommunityBoardProps {
  isRecruiterMode?: boolean;
  defaultAuthorName?: string;
}

export function CommunityBoard({
  isRecruiterMode = false,
  defaultAuthorName,
}: CommunityBoardProps) {
  const { t, locale, fmt } = useI18n();
  const [posts, setPosts] = React.useState<CommunityJobPost[]>([]);
  const [search, setSearch] = React.useState("");
  const [filterVerifiedOnly, setFilterVerifiedOnly] = React.useState(false);
  const [savedPosts, setSavedPosts] = React.useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = React.useState("");
  const supabase = React.useMemo(() => createClient(), []);

  // Modals
  const [isNewPostOpen, setIsNewPostOpen] = React.useState(false);
  const [reportingPost, setReportingPost] = React.useState<CommunityJobPost | null>(null);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      const { data, error } = await supabase
        .from("community_posts")
        .select(`
          *,
          author:profiles!author_id (full_name, role)
        `)
        .order("created_at", { ascending: false })
        .limit(50);

      if (data && !error) {
        setPosts(data.map((d: any) => ({
          id: d.id,
          authorName: d.author?.full_name || "Unknown Author",
          companyName: d.company_name,
          jobTitle: d.title,
          jobUrl: d.job_url,
          workFormat: d.work_format,
          location: d.location,
          description: d.description,
          tags: d.tags || [],
          upvotes: d.upvotes || 0,
          downvotes: d.downvotes || 0,
          userVote: null,
          isVerifiedRecruiter: d.author?.role === "recruiter",
          postedDate: d.created_at,
        })));
      }
    }
    fetchData();
  }, [supabase]);

  const handleVote = async (postId: string, direction: "up" | "down") => {
    let finalUp = 0;
    let finalDown = 0;
    let finalUserVote: "up" | "down" | null = null;
    const previousPosts = posts;

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;

        let newUp = p.upvotes;
        let newDown = p.downvotes;
        let newUserVote: "up" | "down" | null = direction;

        if (p.userVote === direction) {
          newUserVote = null;
          if (direction === "up") newUp -= 1;
          if (direction === "down") newDown -= 1;
        } else {
          if (p.userVote === "up") newUp -= 1;
          if (p.userVote === "down") newDown -= 1;

          if (direction === "up") newUp += 1;
          if (direction === "down") newDown += 1;
        }

        finalUp = Math.max(0, newUp);
        finalDown = Math.max(0, newDown);
        finalUserVote = newUserVote;

        return {
          ...p,
          upvotes: finalUp,
          downvotes: finalDown,
          userVote: newUserVote,
        };
      })
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      if (finalUserVote === null) {
        // Remove vote
        const { error } = await supabase
          .from("community_votes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) {
          console.error("Failed to remove vote:", error);
          setPosts(previousPosts);
        }
      } else {
        // Upsert vote
        const { error } = await supabase
          .from("community_votes")
          .upsert({
            post_id: postId,
            user_id: user.id,
            is_upvote: finalUserVote === "up",
          }, { onConflict: "post_id,user_id" });
        if (error) {
          console.error("Failed to vote:", error);
          setPosts(previousPosts);
        }
      }
    }
  };

  const handleSaveToKanban = async (post: CommunityJobPost) => {
    setSavedPosts((prev) => ({ ...prev, [post.id]: true }));
    setToastMessage(`"${post.jobTitle}" at ${post.companyName} added to your Kanban board`);
    setTimeout(() => setToastMessage(""), 4000);

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("applications").insert({
        profile_id: user.id,
        job_title: post.jobTitle,
        job_url: post.jobUrl || null,
        job_description: post.description || null,
        source: "community",
        work_format: (post.workFormat as any) || "remote",
        job_location: post.location || null,
        status: "wishlist",
        notes: `Imported from Community Post by ${post.authorName}`,
      });
    }
  };

  const handleCreatePost = async (data: Omit<CommunityJobPost, "id" | "upvotes" | "downvotes" | "postedDate">) => {
    const { data: { user } } = await supabase.auth.getUser();

    const profileId = user?.id || "00000000-0000-0000-0000-000000000001";
    const payload = {
      author_id: profileId,
      company_name: data.companyName,
      title: data.jobTitle,
      job_url: data.jobUrl || null,
      work_format: data.workFormat || "remote",
      location: data.location || null,
      description: data.description,
      tags: data.tags || [],
      upvotes: 1,
      downvotes: 0,
      created_at: new Date().toISOString(),
    };

    if (user) {
      const { data: inserted, error } = await supabase
        .from("community_posts")
        .insert(payload)
        .select(`*, author:profiles!author_id (full_name, role)`)
        .single();

      if (!error && inserted) {
        const newPost: CommunityJobPost = {
          id: inserted.id,
          authorName: inserted.author?.full_name || data.authorName,
          companyName: inserted.company_name,
          jobTitle: inserted.title,
          jobUrl: inserted.job_url,
          workFormat: inserted.work_format,
          location: inserted.location,
          description: inserted.description,
          tags: inserted.tags || [],
          upvotes: inserted.upvotes || 1,
          downvotes: inserted.downvotes || 0,
          userVote: "up",
          isVerifiedRecruiter: inserted.author?.role === "recruiter",
          postedDate: inserted.created_at,
        };
        setPosts([newPost, ...posts]);
        return;
      }
    }

    const fallbackPost: CommunityJobPost = {
      id: crypto.randomUUID(),
      ...data,
      upvotes: 1,
      downvotes: 0,
      userVote: "up",
      isVerifiedRecruiter: isRecruiterMode ? true : data.isVerifiedRecruiter,
      postedDate: new Date().toISOString(),
    };
    setPosts([fallbackPost, ...posts]);
  };

  const handleReportSubmit = async (reason: string) => {
    if (!reportingPost) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("community_reports").insert({
        post_id: reportingPost.id,
        reporter_id: user.id,
        reason,
        status: "pending",
      });
    }
    setReportingPost(null);
    setToastMessage("Report submitted");
    setTimeout(() => setToastMessage(""), 3000);
  };

  const filteredPosts = React.useMemo(() => {
    return posts.filter((p) => {
      const matchesSearch =
        localeIncludes(p.jobTitle, search, locale) ||
        localeIncludes(p.companyName, search, locale) ||
        p.tags.some((tag) => localeIncludes(tag, search, locale));

      const matchesVerified = filterVerifiedOnly ? p.isVerifiedRecruiter : true;

      return matchesSearch && matchesVerified;
    });
  }, [posts, search, filterVerifiedOnly, locale]);

  return (
    <div className="w-full space-y-6">
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-[10px] border border-black/[0.08] dark:border-white/[0.10] bg-[#171717] dark:bg-[#232325] px-4 py-2.5 text-xs text-[#fafafa] dark:text-[#ededed] shadow-lg">
          <Check className="h-4 w-4 stroke-[1.5] text-[#4cc38a]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
              {t.community.title}
            </h1>
            <Badge variant="secondary">
              {isRecruiterMode ? t.community.employerCommunity : t.community.socialHub}
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.community.subtitle}
          </p>
        </div>

        <Button onClick={() => setIsNewPostOpen(true)}>
          <Plus className="h-4 w-4 stroke-[1.5]" />
          <span>{t.community.postJob}</span>
        </Button>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-[12px] border border-[#16a34a]/25 bg-[#16a34a]/10 p-4 text-xs font-medium text-[#15803d] dark:text-[#4cc38a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 stroke-[1.5]" />
            <span>{toastMessage}</span>
          </div>
          <Link href={isRecruiterMode ? "/recruiter/jobs" : "/applications"}>
            <Button size="sm" variant="secondary">
              <span>{isRecruiterMode ? t.nav.hiringPipeline : t.nav.applications}</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
            </Button>
          </Link>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#19191b] p-4 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08]">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.community.searchPlaceholder}
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterVerifiedOnly(!filterVerifiedOnly)}
            className={`inline-flex h-9 items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-colors duration-150 ${
              filterVerifiedOnly
                ? "border-[#0f766e]/35 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/35 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                : "border-black/[0.10] dark:border-white/[0.10] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
            }`}
          >
            <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
            <span>{t.community.verifiedOnly}</span>
          </button>
        </div>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {filteredPosts.map((post) => (
          <Card
            key={post.id}
            className="p-5 flex flex-col md:flex-row gap-5 transition-colors duration-150 hover:border-black/[0.14] dark:hover:border-white/[0.14]"
          >
            {/* Left: Upvote/Downvote Column */}
            <div className="flex md:flex-col items-center justify-center gap-1 bg-[#f4f4f5] dark:bg-[#232325] p-2 rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] shrink-0 h-fit md:min-w-[52px]">
              <button
                type="button"
                onClick={() => handleVote(post.id, "up")}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[6px] transition-colors duration-150 ${
                  post.userVote === "up"
                    ? "bg-[#16a34a]/15 text-[#15803d] dark:text-[#4cc38a]"
                    : "text-[#737373] dark:text-[#85858b] hover:bg-[#e4e4e7] dark:hover:bg-[#2c2c2f] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                <ArrowBigUp className="h-4 w-4 stroke-[1.5]" />
              </button>
              <span className="font-mono tabular-nums text-xs font-medium text-[#171717] dark:text-[#ededed] px-1">
                {post.upvotes - post.downvotes}
              </span>
              <button
                type="button"
                onClick={() => handleVote(post.id, "down")}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[6px] transition-colors duration-150 ${
                  post.userVote === "down"
                    ? "bg-[#dc2626]/15 text-[#dc2626] dark:text-[#e5484d]"
                    : "text-[#737373] dark:text-[#85858b] hover:bg-[#e4e4e7] dark:hover:bg-[#2c2c2f] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                <ArrowBigDown className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Right: Post Content */}
            <div className="flex-1 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                      {post.companyName}
                    </span>
                    {post.isVerifiedRecruiter && (
                      <Badge variant="accent" className="gap-1">
                        <ShieldCheck className="h-3 w-3 stroke-[1.5]" />
                        <span>{t.community.verifiedEmployer}</span>
                      </Badge>
                    )}
                    <span className="text-xs text-[#737373] dark:text-[#85858b]">
                      · <span className="font-mono tabular-nums">{fmt.formatRelativeTime(post.postedDate)}</span> {t.community.by} {post.authorName}
                    </span>
                  </div>

                  <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed] mt-1 flex items-center gap-2">
                    <span>{post.jobTitle}</span>
                    {post.jobUrl && (
                      <a
                        href={safeHref(post.jobUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#737373] dark:text-[#85858b] hover:text-[#0f766e] dark:hover:text-[#2dd4bf] transition-colors duration-150"
                      >
                        <ExternalLink className="h-3.5 w-3.5 stroke-[1.5]" />
                      </a>
                    )}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => handleSaveToKanban(post)}
                    size="sm"
                    variant={savedPosts[post.id] ? "secondary" : "default"}
                  >
                    {savedPosts[post.id] ? (
                      <Check className="h-3.5 w-3.5 stroke-[1.5] text-[#15803d] dark:text-[#4cc38a]" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5 stroke-[1.5]" />
                    )}
                    <span>{savedPosts[post.id] ? t.common.savedToKanban : t.common.saveToKanban}</span>
                  </Button>
                </div>
              </div>

              <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[8px] border border-black/[0.06] dark:border-white/[0.06]">
                {post.description}
              </p>

              {/* Tags & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#737373] dark:text-[#85858b] flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>
                      {post.location} ({post.workFormat})
                    </span>
                  </span>
                  {post.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setReportingPost(post)}
                  className="text-xs text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] flex items-center gap-1 transition-colors duration-150"
                >
                  <Flag className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>{t.community.report}</span>
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Modals */}
      <NewPostDialog
        isOpen={isNewPostOpen}
        onClose={() => setIsNewPostOpen(false)}
        onPostCreated={handleCreatePost}
        authorName={defaultAuthorName || (isRecruiterMode ? "Jessica Miller (Stripe Recruiter)" : t.common.anonymousUser)}
      />

      <ReportDialog
        isOpen={!!reportingPost}
        onClose={() => setReportingPost(null)}
        onReportSubmitted={handleReportSubmit}
        postTitle={reportingPost ? `${reportingPost.jobTitle} at ${reportingPost.companyName}` : ""}
      />
    </div>
  );
}
