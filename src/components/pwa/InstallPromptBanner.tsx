"use client";

import React, { useState, useEffect } from "react";
import { Download, X, Share, PlusSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DossierMark } from "@/components/layout/Sidebar";
import { usePwa } from "./PwaProvider";
import { useI18n } from "@/components/providers/I18nProvider";

export function InstallPromptBanner() {
  const { canInstall, isInstalled, isIOS, installApp } = usePwa();
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Check if user previously dismissed prompt
    const isDismissed = localStorage.getItem("huntboard_pwa_dismissed") === "true";
    if (!isDismissed) {
      setDismissed(false);
    }
  }, []);

  // Do not display if already installed, dismissed, or installation not supported
  if (isInstalled || dismissed || (!canInstall && !isIOS)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("huntboard_pwa_dismissed", "true");
  };

  const handleInstallClick = async () => {
    await installApp();
    handleDismiss();
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] animate-in fade-in-0 slide-in-from-bottom-4 duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <DossierMark className="h-9 w-9" />
          <div className="min-w-0">
            <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
              {t.pwa.installPromptTitle}
            </h4>
            <p className="mt-1 text-xs text-[#525252] dark:text-[#a1a1a6] line-clamp-2">
              {t.pwa.installPromptDesc}
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          aria-label={t.pwa.dismiss}
        >
          <X className="h-4 w-4 stroke-[1.5]" />
        </button>
      </div>

      {isIOS ? (
        // iOS Safari Instructions
        <div className="mt-3 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
          <div className="rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] p-3 space-y-2 text-xs text-[#525252] dark:text-[#a1a1a6]">
            <div className="flex items-center gap-2">
              <Share className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b] shrink-0" />
              <span>
                <span className="font-mono tabular-nums">1.</span> {t.pwa.iosShareHint}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <PlusSquare className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b] shrink-0" />
              <span>
                <span className="font-mono tabular-nums">2.</span> {t.pwa.iosAddHomeHint}
              </span>
            </div>
          </div>
        </div>
      ) : (
        // Standard Android / Desktop 1-Click Install Button
        <div className="mt-3 pt-3 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDismiss}
          >
            {t.pwa.dismiss}
          </Button>
          <Button
            size="sm"
            onClick={handleInstallClick}
          >
            <Download className="h-4 w-4 stroke-[1.5]" />
            <span>{t.pwa.installButton}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
