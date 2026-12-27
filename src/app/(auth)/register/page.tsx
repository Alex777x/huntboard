"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Building,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DossierMark } from "@/components/layout/Sidebar";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [selectedRole, setSelectedRole] = React.useState<"seeker" | "recruiter">("seeker");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleContinue = async () => {
    setLoading(true);
    setErrorMsg(null);
    const nextPath = selectedRole === "recruiter" ? "/recruiter/jobs" : "/dashboard";

    try {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback?role=${selectedRole}&next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          setLoading(false);
          return;
        }
        return;
      }
      window.location.href = nextPath;
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to continue registration");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] px-4 py-12 text-[#171717] dark:text-[#ededed]">
      <div className="w-full max-w-xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DossierMark />
            <span className="text-xl font-medium tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              HuntBoard
            </span>
          </Link>
          <h1 className="text-[24px] leading-[1.2] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            {t.auth.register}
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            Select your workspace role to continue
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Seeker Option */}
          <div
            onClick={() => setSelectedRole("seeker")}
            className={`flex flex-col justify-between cursor-pointer rounded-[12px] border p-5 transition-[background-color,border-color] duration-150 space-y-4 ${
              selectedRole === "seeker"
                ? "border-[#0f766e] dark:border-[#2dd4bf] bg-white dark:bg-[#19191b] ring-1 ring-[#0f766e] dark:ring-[#2dd4bf]"
                : "border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] ${
                    selectedRole === "seeker"
                      ? "text-[#0f766e] dark:text-[#2dd4bf]"
                      : "text-[#525252] dark:text-[#a1a1a6]"
                  }`}
                >
                  <Briefcase className="h-4 w-4 stroke-[1.5]" />
                </div>
                {selectedRole === "seeker" && (
                  <CheckCircle2 className="h-4 w-4 stroke-[1.5] text-[#0f766e] dark:text-[#2dd4bf]" />
                )}
              </div>

              <div>
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.auth.seekerRole}
                </h3>
                <p className="mt-1 text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
                  Track job applications, benchmark your CV against ATS criteria, and receive private interview invites.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-xs text-[#737373] dark:text-[#85858b] flex items-center gap-2">
              <FileText className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>
                <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">50</span> free tokens included
              </span>
            </div>
          </div>

          {/* Recruiter Option */}
          <div
            onClick={() => setSelectedRole("recruiter")}
            className={`flex flex-col justify-between cursor-pointer rounded-[12px] border p-5 transition-[background-color,border-color] duration-150 space-y-4 ${
              selectedRole === "recruiter"
                ? "border-[#0f766e] dark:border-[#2dd4bf] bg-white dark:bg-[#19191b] ring-1 ring-[#0f766e] dark:ring-[#2dd4bf]"
                : "border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] ${
                    selectedRole === "recruiter"
                      ? "text-[#0f766e] dark:text-[#2dd4bf]"
                      : "text-[#525252] dark:text-[#a1a1a6]"
                  }`}
                >
                  <Building className="h-4 w-4 stroke-[1.5]" />
                </div>
                {selectedRole === "recruiter" && (
                  <CheckCircle2 className="h-4 w-4 stroke-[1.5] text-[#0f766e] dark:text-[#2dd4bf]" />
                )}
              </div>

              <div>
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.auth.recruiterRole}
                </h3>
                <p className="mt-1 text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
                  Publish vacancies on the community board, search opt-in talent, and manage candidate pipelines.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-xs text-[#737373] dark:text-[#85858b] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>Company domain verification</span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs font-medium text-[#dc2626] dark:text-[#e5484d]">
            {errorMsg}
          </div>
        )}

        {/* Action Button */}
        <Card className="p-5 space-y-3">
          <Button
            onClick={handleContinue}
            disabled={loading}
            size="lg"
            className="w-full"
          >
            <span>{loading ? "..." : t.auth.register}</span>
            <ArrowRight className="h-4 w-4 stroke-[1.5]" />
          </Button>

          <p className="text-xs text-center text-[#737373] dark:text-[#85858b]">
            <Link
              href="/login"
              className="font-medium text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
            >
              Log in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
