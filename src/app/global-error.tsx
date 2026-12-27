"use client";

import * as React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("HuntBoard Global Fatal Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] antialiased min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <svg
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="h-7 w-7 shrink-0"
              >
                <rect
                  width="28"
                  height="28"
                  rx="6"
                  className="fill-[#171717] dark:fill-[#232325]"
                />
                <rect
                  x="0.5"
                  y="0.5"
                  width="27"
                  height="27"
                  rx="5.5"
                  className="stroke-black/10 dark:stroke-white/12"
                />
                <path
                  d="M7 8.5h14v2H7zM7 13h14v2H7z"
                  className="fill-[#fafafa] dark:fill-[#ededed]"
                />
                <path d="M7 17.5h9v2H7z" className="fill-[#2dd4bf]" />
              </svg>
              <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                HuntBoard
              </span>
            </div>
            <span className="inline-flex items-center rounded-[6px] border border-[#dc2626]/25 bg-[#dc2626]/10 px-2 py-0.5 text-xs font-normal text-[#dc2626] dark:text-[#e5484d]">
              Fatal error
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[22px] leading-[1.2] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
              System error
            </h1>
            <p className="text-sm text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
              A critical layout error occurred. Reload the application to recover.
            </p>
            {error?.digest && (
              <p className="pt-1 font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
                Digest: {error.digest}
              </p>
            )}
          </div>

          <div>
            <button
              onClick={() => reset()}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#171717] px-4 text-sm font-medium text-[#fafafa] hover:bg-[#262626] dark:bg-[#ededed] dark:text-[#141415] dark:hover:bg-white transition-colors duration-150 cursor-pointer"
            >
              Reload application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
