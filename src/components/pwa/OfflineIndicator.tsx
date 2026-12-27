"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { usePwa } from "./PwaProvider";
import { useI18n } from "@/components/providers/I18nProvider";

export function OfflineIndicator() {
  const { isOnline } = usePwa();
  const { t } = useI18n();
  const [showRestored, setShowRestored] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowRestored(false);
    } else if (wasOffline) {
      // Temporarily flash restored banner when network recovers
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
        setWasOffline(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !showRestored) {
    return null;
  }

  if (showRestored) {
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex h-8 items-center gap-2 rounded-[8px] border border-[#16a34a]/25 bg-white dark:bg-[#19191b] px-3 text-xs font-medium text-[#15803d] dark:text-[#4cc38a] shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)] animate-in fade-in-0 slide-in-from-top-2 duration-150">
        <Wifi className="h-4 w-4 stroke-[1.5] shrink-0" />
        <span>{t.pwa.onlineRestored}</span>
      </div>
    );
  }

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex h-8 items-center gap-2 rounded-[8px] border border-[#b45309]/25 bg-white dark:bg-[#19191b] px-3 text-xs font-medium text-[#b45309] dark:text-[#e5a00d] shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)] animate-in fade-in-0 slide-in-from-top-2 duration-150">
      <WifiOff className="h-4 w-4 stroke-[1.5] shrink-0" />
      <span>{t.pwa.offlineBadge}</span>
      <span className="hidden sm:inline font-normal text-[#525252] dark:text-[#a1a1a6]">
        — {t.pwa.offlineDesc}
      </span>
    </div>
  );
}
