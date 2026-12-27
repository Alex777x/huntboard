"use client";

import * as React from "react";
import {
  ShieldCheck,
  Building,
  Mail,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function RecruiterVerificationPage() {
  const { t } = useI18n();
  const [step, setStep] = React.useState<"input" | "code" | "verified">("input");
  const [companyName, setCompanyName] = React.useState("");
  const [workEmail, setWorkEmail] = React.useState("");
  const [code, setCode] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    const loadProfile = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("is_verified_recruiter, company_name, company_email")
            .eq("id", user.id)
            .single();

          if (profile) {
            setCompanyName(profile.company_name || "");
            setWorkEmail(profile.company_email || "");
            if (profile.is_verified_recruiter) {
              setStep("verified");
            }
          }
        }
      } catch (err) {
        console.error("Error loading recruiter profile:", err);
      }
    };
    loadProfile();
  }, []);

  const handleSendCode = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!workEmail.includes("@")) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/recruiter/verify/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName: companyName.trim(), workEmail: workEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to send verification code");
        return;
      }
      setStep("code");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to send verification code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/recruiter/verify/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Invalid or expired verification code");
        return;
      }
      setStep("verified");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to verify code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const emailDomain = workEmail.includes("@") ? workEmail.split("@")[1] : "company.com";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.recruiter.verifyTitle}
          </h1>
          {step === "verified" ? (
            <Badge variant="success" className="gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.recruiter.verificationStatusActive}</span>
            </Badge>
          ) : (
            <Badge variant="warning">
              {t.recruiter.pendingStatus}
            </Badge>
          )}
        </div>
        <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.recruiter.verificationDesc}
        </p>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-4 text-xs font-medium text-[#dc2626] dark:text-[#e5484d]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 stroke-[1.5]" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-[#dc2626]/10 transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      )}

      {step === "verified" && (
        <Card className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]">
              <ShieldCheck className="h-5 w-5 stroke-[1.5]" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.recruiter.verifiedEmployer}: {companyName || "Employer"}
                </h3>
                <Badge variant="accent" className="font-mono">
                  @{emailDomain}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-[#525252] dark:text-[#a1a1a6]">
                {t.recruiter.domainVerified}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-black/[0.08] pt-4 text-xs dark:border-white/[0.08]">
            <div className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-3 dark:border-white/[0.08] dark:bg-[#0f0f10]">
              <span className="block text-xs text-[#737373] dark:text-[#85858b]">
                {t.recruiter.verifiedEmail}
              </span>
              <span className="mt-1 block font-mono font-medium text-[#171717] dark:text-[#ededed]">
                {workEmail}
              </span>
            </div>
            <div className="rounded-[8px] border border-black/[0.08] bg-[#f4f4f5] p-3 dark:border-white/[0.08] dark:bg-[#0f0f10]">
              <span className="block text-xs text-[#737373] dark:text-[#85858b]">
                {t.recruiter.communityBadge}
              </span>
              <span className="mt-1 flex items-center gap-1.5 font-medium text-[#15803d] dark:text-[#4cc38a]">
                <CheckCircle2 className="h-4 w-4 stroke-[1.5]" />
                <span>{t.recruiter.activeOnAllPosts}</span>
              </span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setStep("input")}
          >
            {t.recruiter.reverifyDomain}
          </Button>
        </Card>
      )}

      {step === "input" && (
        <Card className="p-6 space-y-5">
          <form onSubmit={handleSendCode} className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                <Building className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{t.recruiter.companyLegalName}</span>
              </label>
              <Input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Adyen"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                <Mail className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{t.recruiter.workEmailLabel}</span>
              </label>
              <Input
                type="email"
                required
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>

            <Button
              type="submit"
              variant="default"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin stroke-[1.5]" />
              ) : (
                <>
                  <span>{t.recruiter.sendVerificationCode}</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                </>
              )}
            </Button>
          </form>
        </Card>
      )}

      {step === "code" && (
        <Card className="p-6 space-y-5">
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.recruiter.enter6DigitCode}
              </h3>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                We sent a confirmation code to{" "}
                <span className="font-mono font-medium text-[#171717] dark:text-[#ededed]">
                  {workEmail}
                </span>
              </p>
            </div>

            <Input
              required
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="h-11 text-center font-mono text-lg tabular-nums tracking-[0.25em]"
            />

            <Button
              type="submit"
              variant="accent"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin stroke-[1.5]" />
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
                  <span>{t.recruiter.confirmGrantBadge}</span>
                </>
              )}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
