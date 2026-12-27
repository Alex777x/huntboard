"use client";

import * as React from "react";
import {
  Key,
  Shield,
  Eye,
  EyeOff,
  Check,
  Lock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cpu,
  RefreshCw,
  Radio,
  ExternalLink,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/providers/I18nProvider";
import {
  LATEST_CURATED_MODELS,
  DEFAULT_AI_MODELS,
  CURATED_MODELS_VERSION,
  normalizeModelId,
  AIProviderName,
  AIModelOption,
  AIModelTier,
  isStrictTextLLM,
} from "@/lib/ai/types";
import { IntegrationsHubSection } from "@/components/settings/IntegrationsHubSection";

interface ProviderConfig {
  apiKey: string;
  selectedModel: string;
  customModel: string;
  availableModels: AIModelOption[];
  isFetchingModels: boolean;
  isTesting: boolean;
  testSuccessMessage: string | null;
  testError: string | null;
}

const TIER_LABELS: Record<AIModelTier, string> = {
  flagship: "Flagship",
  balanced: "Balanced",
  fast: "Fast",
  reasoning: "Reasoning",
};

const PROVIDERS: {
  id: AIProviderName;
  name: string;
  code: string;
  defaultModel: string;
  placeholder: string;
  docUrl: string;
}[] = [
  {
    id: "openai",
    name: "OpenAI",
    code: "OA",
    defaultModel: DEFAULT_AI_MODELS.openai,
    placeholder: "sk-proj-...",
    docUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    code: "GM",
    defaultModel: DEFAULT_AI_MODELS.gemini,
    placeholder: "AIzaSy...",
    docUrl: "https://aistudio.google.com/app/apikey",
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    code: "AN",
    defaultModel: DEFAULT_AI_MODELS.anthropic,
    placeholder: "sk-ant-...",
    docUrl: "https://console.anthropic.com/settings/keys",
  },
];

export default function SettingsPage() {
  const { t } = useI18n();

  // Active provider (only ONE active across the entire system)
  const [activeProvider, setActiveProvider] = React.useState<AIProviderName>("openai");
  const [isVisibleToRecruiters, setIsVisibleToRecruiters] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  // State per provider
  const [configs, setConfigs] = React.useState<Record<AIProviderName, ProviderConfig>>({
    openai: {
      apiKey: "",
      selectedModel: DEFAULT_AI_MODELS.openai,
      customModel: "",
      availableModels: LATEST_CURATED_MODELS.openai,
      isFetchingModels: false,
      isTesting: false,
      testSuccessMessage: null,
      testError: null,
    },
    gemini: {
      apiKey: "",
      selectedModel: DEFAULT_AI_MODELS.gemini,
      customModel: "",
      availableModels: LATEST_CURATED_MODELS.gemini,
      isFetchingModels: false,
      isTesting: false,
      testSuccessMessage: null,
      testError: null,
    },
    anthropic: {
      apiKey: "",
      selectedModel: DEFAULT_AI_MODELS.anthropic,
      customModel: "",
      availableModels: LATEST_CURATED_MODELS.anthropic,
      isFetchingModels: false,
      isTesting: false,
      testSuccessMessage: null,
      testError: null,
    },
  });

  // Telegram Integration State
  const [telegramBotToken, setTelegramBotToken] = React.useState("");
  const [telegramChatId, setTelegramChatId] = React.useState("");
  const [isTestingTelegram, setIsTestingTelegram] = React.useState(false);
  const [telegramSuccess, setTelegramSuccess] = React.useState<string | null>(null);
  const [telegramError, setTelegramError] = React.useState<string | null>(null);

  // Load non-sensitive preferences from localStorage & masked secret indicators from server
  React.useEffect(() => {
    try {
      // Purge any legacy plaintext secrets from localStorage
      localStorage.removeItem("huntboard_ai_keys");
      localStorage.removeItem("huntboard_api_key");
      localStorage.removeItem("huntboard_telegram_bot_token");

      const savedActive = (localStorage.getItem("huntboard_ai_provider") as AIProviderName) || "openai";
      setActiveProvider(savedActive);

      const savedVisibility = localStorage.getItem("huntboard_recruiter_visibility") === "true";
      setIsVisibleToRecruiters(savedVisibility);

      setTelegramChatId(localStorage.getItem("huntboard_telegram_chat_id") || "");

      // Check curated catalog version and migrate retired cached models cleanly
      const savedVersion = localStorage.getItem("huntboard_ai_models_version");
      const isCatalogStale = savedVersion !== CURATED_MODELS_VERSION;

      // Load multi-models
      const rawModels = localStorage.getItem("huntboard_ai_selected_models");
      const multiModels: Record<string, string> = rawModels ? JSON.parse(rawModels) : {};
      const legacyModel = localStorage.getItem("huntboard_ai_model") || "";

      // Load cached model lists from previous API fetches and filter out non-text models
      const rawCachedModels = isCatalogStale
        ? null
        : localStorage.getItem("huntboard_ai_cached_models");
      const cachedModelsMap: Record<string, AIModelOption[]> = rawCachedModels
        ? JSON.parse(rawCachedModels)
        : {};

      if (isCatalogStale) {
        localStorage.setItem("huntboard_ai_models_version", CURATED_MODELS_VERSION);
        localStorage.setItem(
          "huntboard_ai_cached_models",
          JSON.stringify(LATEST_CURATED_MODELS)
        );
      }

      const upgradedModelsMap: Record<string, string> = {};

      setConfigs((prev) => {
        const next = { ...prev };
        (Object.keys(next) as AIProviderName[]).forEach((p) => {
          const rawSelected =
            multiModels[p] ||
            (p === savedActive && legacyModel ? legacyModel : next[p].selectedModel);
          const model = normalizeModelId(p, rawSelected);
          upgradedModelsMap[p] = model;
          const rawCached = cachedModelsMap[p] || LATEST_CURATED_MODELS[p] || [];

          const sanitizedList = rawCached.filter((m) =>
            isStrictTextLLM(m.id, m.name, m.description)
          );

          next[p] = {
            ...next[p],
            selectedModel: model,
            availableModels: sanitizedList.length > 0 ? sanitizedList : LATEST_CURATED_MODELS[p],
          };
        });
        return next;
      });

      if (isCatalogStale) {
        localStorage.setItem("huntboard_ai_selected_models", JSON.stringify(upgradedModelsMap));
        localStorage.setItem(
          "huntboard_ai_model",
          upgradedModelsMap[savedActive] || DEFAULT_AI_MODELS[savedActive]
        );
      }

      // Fetch masked key status from server-side encrypted storage
      fetch("/api/settings/secrets")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!data) return;
          if (data.maskedKeys) {
            setConfigs((prev) => ({
              openai: { ...prev.openai, apiKey: data.maskedKeys.openai || prev.openai.apiKey },
              gemini: { ...prev.gemini, apiKey: data.maskedKeys.gemini || prev.gemini.apiKey },
              anthropic: { ...prev.anthropic, apiKey: data.maskedKeys.anthropic || prev.anthropic.apiKey },
            }));
          }
          if (data.maskedTelegramToken) {
            setTelegramBotToken(data.maskedTelegramToken);
          }
          if (data.telegramChatId) {
            setTelegramChatId(data.telegramChatId);
          }
        })
        .catch(() => {});
    } catch (e) {
      console.error("Error loading settings:", e);
    }
  }, []);

  const updateProviderConfig = (p: AIProviderName, updates: Partial<ProviderConfig>) => {
    setConfigs((prev) => ({
      ...prev,
      [p]: {
        ...prev[p],
        ...updates,
      },
    }));
  };

  // Internal helper to fetch models
  const fetchModelsForProvider = async (p: AIProviderName, keyToUse: string) => {
    if (!keyToUse) return;

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "fetch-models",
          apiKey: keyToUse,
          provider: p,
        }),
      });

      const data = await res.json();
      if (data.ok && Array.isArray(data.models) && data.models.length > 0) {
        const textOnlyModels = data.models.filter((m: AIModelOption) =>
          isStrictTextLLM(m.id, m.name, m.description)
        );

        updateProviderConfig(p, {
          availableModels: textOnlyModels,
          isFetchingModels: false,
          testError: null,
        });

        // Persist to cached models in localStorage
        try {
          const existingRaw = localStorage.getItem("huntboard_ai_cached_models");
          const map = existingRaw ? JSON.parse(existingRaw) : {};
          map[p] = textOnlyModels;
          localStorage.setItem("huntboard_ai_cached_models", JSON.stringify(map));
        } catch (e) {
          console.error("Failed to cache models:", e);
        }
      } else {
        updateProviderConfig(p, {
          isFetchingModels: false,
          testError: data.error || null,
        });
      }
    } catch (err: any) {
      console.error(`Fetch models error for ${p}:`, err);
      updateProviderConfig(p, { isFetchingModels: false });
    }
  };

  // Manual Trigger to Fetch Live Models via API
  const handleFetchLiveModels = async (p: AIProviderName) => {
    const config = configs[p];
    const key = config.apiKey.trim();
    if (!key) {
      updateProviderConfig(p, {
        testError: `Enter your ${p.toUpperCase()} API key first to fetch account models.`,
      });
      return;
    }

    updateProviderConfig(p, { isFetchingModels: true, testError: null, testSuccessMessage: null });
    await fetchModelsForProvider(p, key);
  };

  // Test Key & Live Connect
  const handleTestProviderKey = async (p: AIProviderName) => {
    const config = configs[p];
    const key = config.apiKey.trim();
    if (!key) {
      updateProviderConfig(p, {
        testError: `Enter your ${p.toUpperCase()} API key.`,
      });
      return;
    }

    updateProviderConfig(p, {
      isTesting: true,
      testSuccessMessage: null,
      testError: null,
    });

    const effectiveModel =
      config.selectedModel === "custom"
        ? config.customModel.trim() || configs[p].selectedModel
        : config.selectedModel;

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test-key",
          apiKey: key,
          provider: p,
          model: effectiveModel,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(
          data.error || `Failed to authenticate with ${p.toUpperCase()}. Check your API key.`
        );
      }

      updateProviderConfig(p, {
        isTesting: false,
        testSuccessMessage:
          data.message || `Connected to ${p.toUpperCase()}. Model '${effectiveModel}' is ready.`,
        testError: null,
      });

      // Fetch latest models on test success
      await handleFetchLiveModels(p);
      handleSaveAll();
    } catch (err: any) {
      updateProviderConfig(p, {
        isTesting: false,
        testError: err.message || "Connection failed. Check your API key.",
        testSuccessMessage: null,
      });
    }
  };

  // Save All Settings
  const handleSaveAll = (activeOverride?: AIProviderName) => {
    const active = activeOverride || activeProvider;
    const activeConfig = configs[active];
    const effectiveModel =
      activeConfig.selectedModel === "custom"
        ? activeConfig.customModel.trim()
        : activeConfig.selectedModel;

    // Keys dictionary
    const keysMap: Record<string, string> = {
      openai: configs.openai.apiKey.trim(),
      gemini: configs.gemini.apiKey.trim(),
      anthropic: configs.anthropic.apiKey.trim(),
    };

    // Models dictionary
    const modelsMap: Record<string, string> = {
      openai:
        configs.openai.selectedModel === "custom"
          ? configs.openai.customModel
          : configs.openai.selectedModel,
      gemini:
        configs.gemini.selectedModel === "custom"
          ? configs.gemini.customModel
          : configs.gemini.selectedModel,
      anthropic:
        configs.anthropic.selectedModel === "custom"
          ? configs.anthropic.customModel
          : configs.anthropic.selectedModel,
    };

    // Cached model lists
    const cachedModelsMap: Record<string, AIModelOption[]> = {
      openai: configs.openai.availableModels,
      gemini: configs.gemini.availableModels,
      anthropic: configs.anthropic.availableModels,
    };

    // Persist only non-sensitive model preferences in localStorage (never raw API keys)
    localStorage.removeItem("huntboard_ai_keys");
    localStorage.removeItem("huntboard_api_key");
    localStorage.setItem("huntboard_ai_models_version", CURATED_MODELS_VERSION);
    localStorage.setItem("huntboard_ai_selected_models", JSON.stringify(modelsMap));
    localStorage.setItem("huntboard_ai_cached_models", JSON.stringify(cachedModelsMap));
    localStorage.setItem("huntboard_ai_provider", active);
    localStorage.setItem("huntboard_ai_model", effectiveModel);
    localStorage.setItem("huntboard_recruiter_visibility", String(isVisibleToRecruiters));

    fetch("/api/settings/secrets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keys: keysMap,
        provider: active,
        model: effectiveModel,
        visibleToRecruiters: isVisibleToRecruiters,
      }),
    }).catch((e) => console.error("Error saving encrypted keys:", e));

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  // Telegram Integration Handlers
  const handleSaveTelegram = async () => {
    localStorage.removeItem("huntboard_telegram_bot_token");
    localStorage.setItem("huntboard_telegram_chat_id", telegramChatId.trim());

    try {
      await fetch("/api/settings/secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegramBotToken: telegramBotToken.trim(),
          telegramChatId: telegramChatId.trim(),
        }),
      });
    } catch (e) {
      console.error("Error saving encrypted Telegram credentials:", e);
    }

    setTelegramSuccess("Telegram settings saved");
    setTimeout(() => setTelegramSuccess(null), 3000);
  };

  const handleTestTelegram = async () => {
    if (!telegramBotToken.trim() || !telegramChatId.trim()) {
      setTelegramError("Provide both Bot Token and Chat ID to test.");
      return;
    }

    setIsTestingTelegram(true);
    setTelegramSuccess(null);
    setTelegramError(null);

    try {
      const res = await fetch("/api/integrations/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          botToken: telegramBotToken.trim(),
          chatId: telegramChatId.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setTelegramSuccess(t.integrations.testTelegramSuccess);
        handleSaveTelegram();
      } else {
        throw new Error(data.error || t.integrations.testTelegramError);
      }
    } catch (err: any) {
      setTelegramError(err.message || t.integrations.testTelegramError);
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleResetProviderModels = (p: AIProviderName) => {
    const defaults = LATEST_CURATED_MODELS[p];
    const defaultModel = DEFAULT_AI_MODELS[p];
    updateProviderConfig(p, {
      availableModels: defaults,
      selectedModel: defaultModel,
      customModel: "",
      testError: null,
      testSuccessMessage: null,
    });
    try {
      const existingRaw = localStorage.getItem("huntboard_ai_cached_models");
      const map = existingRaw ? JSON.parse(existingRaw) : {};
      map[p] = defaults;
      localStorage.setItem("huntboard_ai_cached_models", JSON.stringify(map));
      localStorage.setItem("huntboard_ai_models_version", CURATED_MODELS_VERSION);
    } catch (e) {
      console.error("Failed to reset cached models:", e);
    }
  };

  const handleSetActiveProvider = (p: AIProviderName) => {
    setActiveProvider(p);
    handleSaveAll(p);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
            {t.settings.title}
          </h1>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.settings.subtitle}
          </p>
        </div>

        <Button
          onClick={() => handleSaveAll()}
          size="sm"
        >
          {saved ? <Check className="h-4 w-4 stroke-[1.5]" /> : <Lock className="h-3.5 w-3.5 stroke-[1.5]" />}
          <span>{saved ? t.settings.savedBtn : t.settings.saveBtn}</span>
        </Button>
      </div>

      {/* Recruiter Visibility Privacy Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
              <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                {t.settings.visibilityCardTitle}
              </h2>
              <Badge variant={isVisibleToRecruiters ? "success" : "secondary"}>
                {isVisibleToRecruiters ? t.profile.visibleBadge : t.profile.hiddenBadge}
              </Badge>
            </div>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6] max-w-xl leading-relaxed">
              {t.settings.visibilityCardDesc}
            </p>
          </div>

          <Button
            size="sm"
            variant={isVisibleToRecruiters ? "accent" : "outline"}
            onClick={() => {
              const next = !isVisibleToRecruiters;
              setIsVisibleToRecruiters(next);
              localStorage.setItem("huntboard_recruiter_visibility", String(next));
            }}
            className="shrink-0"
          >
            {isVisibleToRecruiters ? (
              <Eye className="h-3.5 w-3.5 stroke-[1.5]" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 stroke-[1.5]" />
            )}
            <span>{isVisibleToRecruiters ? t.settings.visibleOn : t.settings.visibleOff}</span>
          </Button>
        </div>
      </Card>

      {/* Active Provider Overview Ledger Bar */}
      <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#0f766e] dark:text-[#2dd4bf]">
            <Cpu className="h-4 w-4 stroke-[1.5]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0f766e] dark:bg-[#2dd4bf]" />
              <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                Active language model routing
              </span>
              <Badge variant="accent">Primary</Badge>
            </div>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              Routing CV rewrites, ATS diagnostics, and drafting tools through{" "}
              <span className="font-medium text-[#171717] dark:text-[#ededed] capitalize">
                {activeProvider}
              </span>{" "}
              (<span className="font-mono tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
                {configs[activeProvider].selectedModel}
              </span>)
            </p>
          </div>
        </div>
      </Card>

      {/* Provider Cards with Live Model Fetching & Persistence */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
            Model providers & API credentials
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
            {t.settings.catalogVersion} · {CURATED_MODELS_VERSION}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {PROVIDERS.map((p) => {
            const config = configs[p.id];
            const isActive = activeProvider === p.id;

            return (
              <Card
                key={p.id}
                className={`p-6 space-y-5 transition-[border-color,background-color] duration-150 ${
                  isActive
                    ? "border-[#0f766e]/40 dark:border-[#2dd4bf]/35"
                    : "border-black/[0.08] dark:border-white/[0.08]"
                }`}
              >
                {/* Provider Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] font-mono text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                      {p.code}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
                          {p.name}
                        </h3>
                        {isActive && (
                          <Badge variant="accent">Active engine</Badge>
                        )}
                        {config.apiKey && (
                          <Badge variant="success">Key configured</Badge>
                        )}
                      </div>
                      <a
                        href={p.docUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#0f766e] dark:text-[#2dd4bf] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Manage {p.name} API keys</span>
                        <ExternalLink className="h-3.5 w-3.5 stroke-[1.5]" />
                      </a>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={isActive ? "accent" : "outline"}
                    onClick={() => handleSetActiveProvider(p.id)}
                  >
                    {isActive ? (
                      <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                    ) : (
                      <Radio className="h-3.5 w-3.5 stroke-[1.5]" />
                    )}
                    <span>{isActive ? "Active engine" : `Set ${p.name} active`}</span>
                  </Button>
                </div>

                {/* API Key Input */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                    <Key className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                    <span>{p.name} API key</span>
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="password"
                      value={config.apiKey}
                      onChange={(e) =>
                        updateProviderConfig(p.id, {
                          apiKey: e.target.value,
                          testSuccessMessage: null,
                          testError: null,
                        })
                      }
                      placeholder={p.placeholder}
                      className="text-xs font-mono tabular-nums"
                    />
                    {config.apiKey && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setConfigs((prev) => ({
                            ...prev,
                            [p.id]: {
                              ...prev[p.id],
                              apiKey: "",
                              testSuccessMessage: null,
                              testError: null,
                            },
                          }));
                          localStorage.removeItem("huntboard_ai_keys");
                          localStorage.removeItem("huntboard_api_key");
                          fetch("/api/settings/secrets", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ deleteProvider: p.id }),
                          }).catch(() => {});
                        }}
                        className="h-9 px-3 text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d]"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.5]" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Model Selection with Persistent Live List & Refresh Button */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                      <Cpu className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                      <span>Text generation models ({p.name})</span>
                    </label>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleResetProviderModels(p.id)}
                        className="h-8 px-2 text-xs text-[#737373] hover:text-[#171717] dark:text-[#85858b] dark:hover:text-[#ededed]"
                      >
                        <span>{t.settings.resetModels}</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={config.isFetchingModels}
                        onClick={() => handleFetchLiveModels(p.id)}
                        className="h-8 px-2 text-xs text-[#0f766e] dark:text-[#2dd4bf]"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 stroke-[1.5] ${
                            config.isFetchingModels ? "animate-spin" : ""
                          }`}
                        />
                        <span>
                          {config.isFetchingModels ? "Fetching models..." : "Refresh live models"}
                        </span>
                      </Button>
                    </div>
                  </div>

                  {/* Grid of Available Models */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {config.availableModels.slice(0, 12).map((m) => {
                      const isSelected = config.selectedModel === m.id;
                      const tierLabel = m.tier ? TIER_LABELS[m.tier] : null;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            updateProviderConfig(p.id, { selectedModel: m.id });
                          }}
                          className={`rounded-[8px] border p-3 text-left transition-colors duration-150 text-xs flex flex-col gap-1.5 ${
                            isSelected
                              ? "border-[#0f766e] bg-[#0f766e]/[0.08] text-[#171717] dark:border-[#2dd4bf] dark:bg-[#2dd4bf]/[0.08] dark:text-[#ededed]"
                              : "border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-[#171717] dark:text-[#ededed] truncate">
                              {m.name || m.id}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {tierLabel && (
                                <span
                                  className={`text-[11px] font-medium px-1.5 py-0.5 rounded-[4px] border ${
                                    m.tier === "flagship"
                                      ? "border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]"
                                      : "border-black/[0.08] bg-white dark:border-white/[0.08] dark:bg-[#19191b] text-[#525252] dark:text-[#a1a1a6]"
                                  }`}
                                >
                                  {tierLabel}
                                </span>
                              )}
                              {!tierLabel && m.isLatest && (
                                <span className="text-[11px] font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                                  Latest
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b] truncate">
                              {m.id}
                            </span>
                            {m.contextWindow && (
                              <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b] shrink-0">
                                {m.contextWindow}
                              </span>
                            )}
                          </div>
                          {m.description && (
                            <div className="text-[11px] text-[#525252] dark:text-[#a1a1a6] line-clamp-1">
                              {m.description}
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {/* Option for Custom Model ID */}
                    <button
                      type="button"
                      onClick={() => updateProviderConfig(p.id, { selectedModel: "custom" })}
                      className={`rounded-[8px] border p-3 text-left transition-colors duration-150 text-xs flex flex-col gap-1.5 ${
                        config.selectedModel === "custom"
                          ? "border-[#0f766e] bg-[#0f766e]/[0.08] text-[#171717] dark:border-[#2dd4bf] dark:bg-[#2dd4bf]/[0.08] dark:text-[#ededed]"
                          : "border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5]/60 dark:bg-[#232325]/60 text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                      }`}
                    >
                      <div className="font-medium text-[#171717] dark:text-[#ededed]">
                        Custom model ID
                      </div>
                      <div className="text-[11px] text-[#737373] dark:text-[#85858b]">
                        Specify any model identifier
                      </div>
                    </button>
                  </div>

                  {/* Custom Model Input */}
                  {config.selectedModel === "custom" && (
                    <div className="pt-1">
                      <Input
                        value={config.customModel}
                        onChange={(e) => updateProviderConfig(p.id, { customModel: e.target.value })}
                        placeholder="e.g. gpt-6.2-sol, gemini-3.8-flash, claude-sonnet-5-6"
                        className="text-xs font-mono tabular-nums h-9"
                      />
                    </div>
                  )}
                </div>

                {/* Feedback Alerts */}
                {config.testSuccessMessage && (
                  <div className="text-xs text-[#15803d] dark:text-[#4cc38a] bg-[#16a34a]/10 border border-[#16a34a]/25 p-3 rounded-[8px] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 stroke-[1.5] shrink-0" />
                    <span className="font-medium">{config.testSuccessMessage}</span>
                  </div>
                )}

                {config.testError && (
                  <div className="text-xs text-[#dc2626] dark:text-[#e5484d] bg-[#dc2626]/10 border border-[#dc2626]/25 p-3 rounded-[8px] flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 stroke-[1.5] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-medium">{config.testError}</div>
                      {p.id === "openai" && (
                        <p className="text-[11px] text-[#525252] dark:text-[#a1a1a6]">
                          OpenAI keys begin with{" "}
                          <code className="font-mono bg-black/[0.06] dark:bg-white/[0.08] px-1 py-0.5 rounded-[4px]">
                            sk-proj-...
                          </code>{" "}
                          or{" "}
                          <code className="font-mono bg-black/[0.06] dark:bg-white/[0.08] px-1 py-0.5 rounded-[4px]">
                            sk-...
                          </code>
                          . Verify that your project has active billing credits.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions per Provider */}
                <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={config.isTesting || !config.apiKey}
                    onClick={() => handleTestProviderKey(p.id)}
                  >
                    {config.isTesting ? (
                      <Loader2 className="h-3.5 w-3.5 stroke-[1.5] animate-spin" />
                    ) : (
                      <Radio className="h-3.5 w-3.5 stroke-[1.5]" />
                    )}
                    <span>{config.isTesting ? "Testing..." : `Test ${p.name} connection`}</span>
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => handleSaveAll()}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Save {p.name} settings</span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Integrations & Automation Hub */}
      <IntegrationsHubSection
        telegramBotToken={telegramBotToken}
        setTelegramBotToken={setTelegramBotToken}
        telegramChatId={telegramChatId}
        setTelegramChatId={setTelegramChatId}
        isTestingTelegram={isTestingTelegram}
        telegramSuccess={telegramSuccess}
        telegramError={telegramError}
        onTestTelegram={handleTestTelegram}
        onSaveTelegram={handleSaveTelegram}
      />
    </div>
  );
}
