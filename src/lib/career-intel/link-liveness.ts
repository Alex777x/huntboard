import { isSafePublicUrl } from "../security/ssrf";

export type LivenessVerdict = "active" | "expired" | "uncertain";

export interface LivenessCheckResult {
  url: string;
  verdict: LivenessVerdict;
  reason: string;
  httpStatus?: number;
  method: "ats-api" | "http-html";
  checkedAt: string;
}

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_BODY_BYTES = 512 * 1024; // 512 KB cap
const MAX_REDIRECTS = 3;
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,80}$/i;
const NUMERIC_ID_RE = /^\d{4,20}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Strips HTML markup/scripts and normalizes typographic quotes + diacritics
 * so multilingual closure banners match reliably.
 */
export function normalizeTextForLiveness(raw: string): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[‘’ʼ′´`]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const FUTURE_DEADLINE_GUARD_RE =
  /\b(?:applications?\s+close\s+(?:on|at)|apply\s+before|deadline\s*:?\s*\d|closes?\s+on\s+\w+\s+\d)\b/i;

const EXPIRED_BANNER_PATTERNS: { label: string; re: RegExp }[] = [
  // English
  { label: "no longer accepting applications", re: /no longer accepting applications/i },
  { label: "job is no longer available", re: /(?:this\s+)?(?:job|position|role|posting|opening)\s+is\s+no\s+longer\s+(?:available|open|active|accepting)/i },
  { label: "position has been filled", re: /(?:this\s+)?(?:position|role|job)\s+has\s+been\s+filled/i },
  { label: "job posting has expired", re: /(?:job|posting|listing|offer)\s+(?:has\s+)?expired/i },
  { label: "posting has been closed", re: /(?:this\s+)?(?:job|posting|role|position)\s+(?:has\s+been|is\s+now)\s+closed/i },
  { label: "sorry, we couldn't find anything here", re: /sorry,?\s+we\s+couldn't\s+find\s+anything\s+here/i },
  // Polish (NFD-normalized: no diacritics)
  { label: "oferta wygasla", re: /(?:ta\s+)?oferta(?:\s+pracy)?\s+(?:juz\s+)?(?:wygasla|zostala\s+zakonczona|nie\s+jest\s+juz\s+(?:aktualna|dostepna))/i },
  { label: "rekrutacja zakonczona", re: /rekrutacja\s+(?:na\s+to\s+stanowisko\s+)?zostala\s+zakonczona/i },
  // German (NFD-normalized)
  { label: "stelle ist nicht mehr verfugbar", re: /(?:diese\s+)?stelle\s+ist\s+(?:leider\s+)?nicht\s+mehr\s+(?:verfugbar|besetzbar|aktuell)/i },
  { label: "bewerbungsfrist abgelaufen", re: /bewerbungsfrist\s+(?:ist\s+)?abgelaufen/i },
  // French (NFD-normalized)
  { label: "offre n'est plus disponible", re: /(?:cette\s+)?offre\s+n'est\s+plus\s+(?:disponible|ouverte|en\s+ligne)/i },
  { label: "poste pourvu", re: /(?:ce\s+)?poste\s+(?:est\s+)?deja\s+pourvu/i },
  // Spanish (NFD-normalized)
  { label: "oferta ya no esta disponible", re: /(?:esta\s+)?(?:oferta|vacante)\s+ya\s+no\s+esta\s+(?:disponible|abierta|activa)/i },
];

/**
 * Checks normalized posting text for conservative multilingual closure banners.
 * Ignores forward-looking deadline notices ("applications close on ...").
 */
export function detectExpiredBanner(rawText: string): string | null {
  const normalized = normalizeTextForLiveness(rawText);
  if (!normalized) return null;

  for (const entry of EXPIRED_BANNER_PATTERNS) {
    const match = entry.re.exec(normalized);
    if (!match) continue;
    const context = normalized.slice(
      Math.max(0, match.index - 40),
      Math.min(normalized.length, match.index + match[0].length + 40)
    );
    if (FUTURE_DEADLINE_GUARD_RE.test(context)) continue;
    return entry.label;
  }

  return null;
}

/**
 * Maps a single-job Greenhouse or Lever posting URL to its fixed allowlisted JSON API URL.
 */
export function resolveDirectAtsJobApiUrl(rawUrl: string): string | null {
  if (!isSafePublicUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const parts = parsed.pathname.split("/").filter(Boolean);

    // Greenhouse: boards.greenhouse.io/<slug>/jobs/<id> or job-boards.greenhouse.io/<slug>/jobs/<id>
    if (host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io") {
      if (parts.length >= 3 && parts[1] === "jobs" && SLUG_RE.test(parts[0]) && NUMERIC_ID_RE.test(parts[2])) {
        return `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(parts[0])}/jobs/${encodeURIComponent(parts[2])}`;
      }
    }

    // Lever global: jobs.lever.co/<slug>/<uuid>
    if (host === "jobs.lever.co") {
      if (parts.length >= 2 && SLUG_RE.test(parts[0]) && UUID_RE.test(parts[1])) {
        return `https://api.lever.co/v0/postings/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}`;
      }
    }

    // Lever EU: jobs.eu.lever.co/<slug>/<uuid>
    if (host === "jobs.eu.lever.co") {
      if (parts.length >= 2 && SLUG_RE.test(parts[0]) && UUID_RE.test(parts[1])) {
        return `https://api.eu.lever.co/v0/postings/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}`;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function classifyHttpLiveness(input: {
  status: number;
  bodyText: string;
  isAtsJsonApi: boolean;
}): { verdict: LivenessVerdict; reason: string } {
  const { status, bodyText, isAtsJsonApi } = input;

  if (status === 404 || status === 410) {
    return {
      verdict: "expired",
      reason: `HTTP ${status} — listing not found or removed`,
    };
  }

  if (status === 401 || status === 403 || status === 429 || status >= 500) {
    return {
      verdict: "uncertain",
      reason: `HTTP ${status} — blocked or temporarily unavailable`,
    };
  }

  if (status >= 200 && status < 300) {
    if (isAtsJsonApi) {
      return {
        verdict: "active",
        reason: "Verified open via ATS public API",
      };
    }

    const banner = detectExpiredBanner(bodyText);
    if (banner) {
      return {
        verdict: "expired",
        reason: `Closure banner detected: "${banner}"`,
      };
    }

    const clean = normalizeTextForLiveness(bodyText);
    if (clean.length >= 200) {
      return {
        verdict: "active",
        reason: "Page responds with active listing content",
      };
    }

    return {
      verdict: "uncertain",
      reason: "Insufficient content (likely JS-rendered or gated)",
    };
  }

  return {
    verdict: "uncertain",
    reason: `Unexpected HTTP ${status}`,
  };
}

async function fetchWithSafeRedirects(
  startUrl: string,
  accept: string
): Promise<{ status: number; bodyText: string }> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!isSafePublicUrl(currentUrl)) {
      throw new Error("Blocked redirect to unsafe URL");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let res: Response;
    try {
      res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        headers: {
          Accept: accept,
          "User-Agent": "HuntBoard/1.0 (+https://github.com/Alex777x/huntboard)",
        },
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        return { status: res.status, bodyText: "" };
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    const text = await res.text();
    const capped =
      Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES ? text.slice(0, MAX_BODY_BYTES) : text;
    return { status: res.status, bodyText: capped };
  }

  throw new Error("Too many redirects");
}

/**
 * Checks whether a public job posting URL is still live, conservatively returning
 * "uncertain" on bot walls, JS shells, timeouts, or ambiguous responses.
 */
export async function checkJobUrlLiveness(rawUrl: string): Promise<LivenessCheckResult> {
  const checkedAt = new Date().toISOString();

  if (!isSafePublicUrl(rawUrl)) {
    return {
      url: rawUrl,
      verdict: "uncertain",
      reason: "Invalid or disallowed URL",
      method: "http-html",
      checkedAt,
    };
  }

  // Rung 1: Direct allowlisted ATS JSON API (fast, authoritative)
  const atsApiUrl = resolveDirectAtsJobApiUrl(rawUrl);
  if (atsApiUrl) {
    try {
      const { status, bodyText } = await fetchWithSafeRedirects(
        atsApiUrl,
        "application/json"
      );
      const classified = classifyHttpLiveness({
        status,
        bodyText,
        isAtsJsonApi: true,
      });
      return {
        url: rawUrl,
        verdict: classified.verdict,
        reason: classified.reason,
        httpStatus: status,
        method: "ats-api",
        checkedAt,
      };
    } catch {
      // Fall through cleanly to uncertain rather than falsely marking expired
      return {
        url: rawUrl,
        verdict: "uncertain",
        reason: "ATS endpoint unreachable or timed out",
        method: "ats-api",
        checkedAt,
      };
    }
  }

  // Rung 2: Conservative HTML fetch with SSRF-safe redirects
  try {
    const { status, bodyText } = await fetchWithSafeRedirects(
      rawUrl,
      "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8"
    );
    const classified = classifyHttpLiveness({
      status,
      bodyText,
      isAtsJsonApi: false,
    });
    return {
      url: rawUrl,
      verdict: classified.verdict,
      reason: classified.reason,
      httpStatus: status,
      method: "http-html",
      checkedAt,
    };
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      url: rawUrl,
      verdict: "uncertain",
      reason: isAbort ? "Request timed out" : "Network error or blocked redirect",
      method: "http-html",
      checkedAt,
    };
  }
}
