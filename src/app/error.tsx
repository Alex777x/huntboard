"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Log the error to an error reporting service in production
    console.error("HuntBoard Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] p-6">
      <div className="max-w-md w-full rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DossierMark />
            <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
              HuntBoard
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#dc2626]/25 bg-[#dc2626]/10 px-2 py-0.5 text-xs font-normal text-[#dc2626] dark:text-[#e5484d]">
            <AlertTriangle className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>Runtime error</span>
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-[22px] leading-[1.2] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            Something went wrong
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
            An unexpected error occurred while rendering this page. You can try refreshing or returning to the dashboard.
          </p>
          {error?.digest && (
            <p className="pt-1 font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
              Digest: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <Button
            onClick={() => reset()}
            className="w-full sm:w-auto"
          >
            <RefreshCw className="h-4 w-4 stroke-[1.5]" />
            <span>Try again</span>
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto"
          >
            <Link href="/dashboard">
              <Home className="h-4 w-4 stroke-[1.5]" />
              <span>Back to dashboard</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
