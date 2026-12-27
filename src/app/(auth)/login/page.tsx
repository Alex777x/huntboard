"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Lock,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DossierMark } from "@/components/layout/Sidebar";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const isDev =
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_DEV_PREVIEW === "true";

  const handleGoogleLogin = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) {
          setAuthError(error.message);
          setLoading(false);
          return;
        }
        return;
      }
      if (isDev) {
        window.location.href = "/dashboard";
        return;
      }
      setAuthError("Authentication service is not configured.");
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Failed to initiate login");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = (role: "seeker" | "recruiter" | "admin") => {
    setLoading(true);
    if (role === "admin") {
      window.location.href = "/admin/users";
    } else if (role === "recruiter") {
      window.location.href = "/recruiter/jobs";
    } else {
      window.location.href = "/dashboard";
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] px-4 py-12 text-[#171717] dark:text-[#ededed]">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DossierMark />
            <span className="text-xl font-medium tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              HuntBoard
            </span>
          </Link>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.auth.login}
          </p>
        </div>

        {/* Auth Card */}
        <Card className="p-6 space-y-5">
          {authError && (
            <div className="rounded-[8px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-3 text-xs text-[#dc2626] dark:text-[#e5484d] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-3">
            <Button
              onClick={handleGoogleLogin}
              disabled={loading}
              size="lg"
              className="w-full gap-3"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z"
                />
              </svg>
              <span>{t.auth.login}</span>
            </Button>
          </div>

          {/* Instant Role Preview buttons (dev only) */}
          {isDev && (
            <div className="space-y-2 pt-1">
              <div className="relative flex items-center gap-3 py-1">
                <span className="flex-1 border-t border-black/[0.08] dark:border-white/[0.08]" />
                <span className="text-xs text-[#737373] dark:text-[#85858b]">
                  Dev mode preview
                </span>
                <span className="flex-1 border-t border-black/[0.08] dark:border-white/[0.08]" />
              </div>

              <Button
                onClick={() => handleGuestLogin("seeker")}
                variant="outline"
                className="w-full justify-between font-normal"
              >
                <span>{t.auth.seekerRole}</span>
                <ArrowRight className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </Button>

              <Button
                onClick={() => handleGuestLogin("recruiter")}
                variant="outline"
                className="w-full justify-between font-normal"
              >
                <span>{t.auth.recruiterRole}</span>
                <ArrowRight className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </Button>

              <Button
                onClick={() => handleGuestLogin("admin")}
                variant="outline"
                className="w-full justify-between font-normal"
              >
                <span>{t.nav.adminMode}</span>
                <Lock className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              </Button>
            </div>
          )}

          {/* Footer note */}
          <p className="text-xs text-center text-[#737373] dark:text-[#85858b]">
            <Link
              href="/register"
              className="font-medium text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
            >
              {t.auth.register}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
