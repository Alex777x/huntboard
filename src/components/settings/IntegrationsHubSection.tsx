"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Puzzle,
  Bell,
  Download,
  Smartphone,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/providers/I18nProvider";
import { usePwa } from "@/components/pwa/PwaProvider";

interface IntegrationsHubSectionProps {
  telegramBotToken: string;
  setTelegramBotToken: (v: string) => void;
  telegramChatId: string;
  setTelegramChatId: (v: string) => void;
  isTestingTelegram: boolean;
  telegramSuccess: string | null;
  telegramError: string | null;
  onTestTelegram: () => void;
  onSaveTelegram: () => void;
}

export function IntegrationsHubSection({
  telegramBotToken,
  setTelegramBotToken,
  telegramChatId,
  setTelegramChatId,
  isTestingTelegram,
  telegramSuccess,
  telegramError,
  onTestTelegram,
  onSaveTelegram,
}: IntegrationsHubSectionProps) {
  const { t } = useI18n();
  const {
    isInstalled,
    canInstall,
    installApp,
    pushPermission,
    requestPushPermission,
    sendTestPush,
  } = usePwa();
  const [isTestingPush, setIsTestingPush] = React.useState(false);
  const [pushSuccess, setPushSuccess] = React.useState<string | null>(null);

  const handleTestPushNotification = async () => {
    setIsTestingPush(true);
    setPushSuccess(null);
    try {
      await sendTestPush();
      setPushSuccess(t.pwa.testPushSuccess);
      setTimeout(() => setPushSuccess(null), 3500);
    } finally {
      setIsTestingPush(false);
    }
  };

  return (
    <div className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08]">
      <div className="space-y-1">
        <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
          {t.integrations.title}
        </h2>
        <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
          {t.integrations.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Telegram Notifications */}
        <Card className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]">
                  <Send className="h-4 w-4 stroke-[1.5]" />
                </div>
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.integrations.telegramTitle}
                </h3>
              </div>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed pt-1">
                {t.integrations.telegramDesc}
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.integrations.botTokenLabel}
                </label>
                <Input
                  type="password"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder={t.integrations.botTokenPlaceholder}
                  className="text-xs font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.integrations.chatIdLabel}
                </label>
                <Input
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder={t.integrations.chatIdPlaceholder}
                  className="text-xs font-mono tabular-nums"
                />
              </div>

              {telegramSuccess && (
                <div className="text-xs text-[#15803d] dark:text-[#4cc38a] bg-[#16a34a]/10 border border-[#16a34a]/25 p-3 rounded-[8px] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 stroke-[1.5] shrink-0" />
                  <span>{telegramSuccess}</span>
                </div>
              )}

              {telegramError && (
                <div className="text-xs text-[#dc2626] dark:text-[#e5484d] bg-[#dc2626]/10 border border-[#dc2626]/25 p-3 rounded-[8px] flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 stroke-[1.5] shrink-0" />
                  <span>{telegramError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
            <Button
              size="sm"
              variant="outline"
              disabled={isTestingTelegram || !telegramBotToken || !telegramChatId}
              onClick={onTestTelegram}
            >
              {isTestingTelegram ? (
                <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5 stroke-[1.5]" />
              )}
              <span>{t.integrations.testTelegramBtn}</span>
            </Button>

            <Button
              size="sm"
              onClick={onSaveTelegram}
            >
              <Check className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.common.saveChanges}</span>
            </Button>
          </div>
        </Card>

        {/* Card 2: Chrome Extension (LinkedIn 1-Click Saver) */}
        <Card className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]">
                  <Puzzle className="h-4 w-4 stroke-[1.5]" />
                </div>
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.integrations.extensionTitle}
                </h3>
              </div>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed pt-1">
                {t.integrations.extensionDesc}
              </p>
            </div>

            <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 space-y-2 text-xs text-[#525252] dark:text-[#a1a1a6]">
              <div className="font-medium text-[#171717] dark:text-[#ededed]">
                Quick 3-step setup
              </div>
              <div className="space-y-1 text-xs leading-relaxed">
                <div>{t.integrations.extensionInstallStep1}</div>
                <div>{t.integrations.extensionInstallStep2}</div>
                <div>{t.integrations.extensionInstallStep3}</div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-2">
            <span className="text-xs text-[#737373] dark:text-[#85858b]">
              Manifest V3 unpacked
            </span>
            <Badge variant="success">
              Ready in /extension
            </Badge>
          </div>
        </Card>

        {/* Card 3: Progressive Web App & Web Push Notifications */}
        <Card className="p-6 space-y-4 md:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]">
                  <Smartphone className="h-4 w-4 stroke-[1.5]" />
                </div>
                <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                  {t.pwa.pushNotifications}
                </h3>
                {isInstalled ? (
                  <Badge variant="success">
                    PWA standalone
                  </Badge>
                ) : canInstall ? (
                  <Badge variant="accent">
                    Installable
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6] leading-relaxed pt-1">
                {t.pwa.pushDesc}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canInstall && !isInstalled && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={installApp}
                >
                  <Download className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>{t.pwa.installButton}</span>
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                <Bell className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>Browser push alert status</span>
              </div>
              <div className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                {pushPermission === "granted"
                  ? t.pwa.pushEnabled
                  : "Push notifications are disabled in this browser"}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {pushPermission === "granted" ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isTestingPush}
                  onClick={handleTestPushNotification}
                >
                  {isTestingPush ? (
                    <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5 stroke-[1.5]" />
                  )}
                  <span>{t.pwa.testPush}</span>
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={requestPushPermission}
                >
                  <Bell className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>{t.pwa.enablePush}</span>
                </Button>
              )}
            </div>
          </div>

          {pushSuccess && (
            <div className="text-xs text-[#15803d] dark:text-[#4cc38a] bg-[#16a34a]/10 border border-[#16a34a]/25 p-3 rounded-[8px] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 stroke-[1.5] shrink-0" />
              <span>{pushSuccess}</span>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
